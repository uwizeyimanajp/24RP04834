const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const {
  sequelize, Project, Student, Supervisor, User, Role, Department, Option,
  SimilarityCheck, ProjectReview, ProjectAssignment, Message, ProjectFile
} = require('../models');
const { compare } = require('../utils/similarity');
const { uploadDir } = require('../middleware/upload');

function formatProjectCode(project) {
  const year = project.createdAt ? new Date(project.createdAt).getFullYear() : new Date().getFullYear();
  return `FYP-${year}-${String(project.id).padStart(3, '0')}`;
}

function formatStatusLabel(status) {
  const map = {
    submitted: 'Pending Review',
    under_review: 'Under Review',
    changes_requested: 'Changes Requested',
    approved: 'Approved',
    rejected: 'Rejected',
    completed: 'Completed'
  };
  return map[status] || String(status || '').replace(/_/g, ' ');
}

async function refreshSimilarityChecks(project, includeAllNonRejected = false) {
  const statuses = includeAllNonRejected
    ? ['submitted', 'under_review', 'changes_requested', 'approved', 'completed']
    : ['approved', 'completed'];

  const existing = await Project.findAll({
    where: { status: statuses, id: { [Op.ne]: project.id } }
  });

  await SimilarityCheck.destroy({ where: { projectId: project.id } });

  const projectText = [
    project.title, project.abstract, project.problemStatement,
    project.proposedSolution, project.objectives
  ].join(' ');

  for (const old of existing) {
    const oldText = [
      old.title, old.abstract, old.problemStatement,
      old.proposedSolution, old.objectives
    ].join(' ');
    const result = compare(projectText, oldText);
    if (result.score >= 20) {
      await SimilarityCheck.create({
        projectId: project.id,
        comparedProjectId: old.id,
        score: result.score,
        matchingTerms: result.matches.join(', ')
      });
    }
  }
}

exports.dashboard = async (req, res) => {
  const user = req.session.user;
  const role = user.role;

  if (role === 'Student') {
    const myProjects = user.studentId
      ? await Project.findAll({
          where: { studentId: user.studentId },
          include: [{ model: ProjectAssignment, include: [{ model: Supervisor, include: [User] }] }],
          order: [['createdAt', 'DESC']]
        })
      : [];

    const totalMyProjects = myProjects.length;
    const pendingMyProjects = myProjects.filter(p => ['submitted', 'under_review', 'changes_requested'].includes(p.status)).length;
    const approvedMyProjects = myProjects.filter(p => ['approved', 'completed'].includes(p.status)).length;

    return res.render('dashboard', {
      projects: myProjects,
      dashboardMode: 'student',
      stats: { totalMyProjects, pendingMyProjects, approvedMyProjects },
      formatProjectCode,
      formatStatusLabel
    });
  }

  if (role === 'Supervisor') {
    const assignments = user.supervisorId
      ? await ProjectAssignment.findAll({
          where: { supervisorId: user.supervisorId },
          attributes: ['projectId']
        })
      : [];
    const assignedIds = assignments.map(a => a.projectId);

    const assignedProjects = assignedIds.length
      ? await Project.findAll({
          where: { id: assignedIds },
          include: [{ model: Student, include: [{ model: User }, { model: Department }, { model: Option }] }],
          order: [['createdAt', 'DESC']]
        })
      : [];

    const assignedCount = assignedProjects.length;
    const pendingAssigned = assignedProjects.filter(p => ['submitted', 'under_review', 'changes_requested'].includes(p.status)).length;
    const activeAssigned = assignedProjects.filter(p => ['approved', 'completed'].includes(p.status)).length;
    const messageCount = await Message.count({ where: { [Op.or]: [{ senderId: user.id }, { recipientId: user.id }] } });

    return res.render('dashboard', {
      projects: assignedProjects,
      dashboardMode: 'supervisor',
      stats: { assignedCount, pendingAssigned, activeAssigned, messageCount },
      formatProjectCode,
      formatStatusLabel
    });
  }

  const awaitingReview = await Project.findAll({
    where: { status: ['submitted', 'under_review', 'changes_requested'] },
    include: [
      { model: Student, include: [{ model: User }, { model: Department }, { model: Option }] },
      { model: ProjectAssignment, include: [{ model: Supervisor, include: [User] }] }
    ],
    order: [['createdAt', 'DESC']]
  });

  const pendingProposals = await Project.count({ where: { status: ['submitted', 'under_review'] } });
  const approvedProjects = await Project.count({ where: { status: ['approved', 'completed'] } });
  const students = await Student.count();
  const supervisors = await Supervisor.count();

  return res.render('dashboard', {
    projects: awaitingReview,
    dashboardMode: 'staff',
    stats: { pendingProposals, approvedProjects, students, supervisors },
    formatProjectCode,
    formatStatusLabel
  });
};

exports.list = async (req, res) => {
  const user = req.session.user;
  const statusFilter = String(req.query.status || '').trim();
  const mineOnly = req.query.mine === '1';
  const assignedOnly = req.query.assigned === '1';
  const search = String(req.query.q || '').trim();

  const where = {};
  if (mineOnly && user.studentId) {
    where.studentId = user.studentId;
  }

  if (assignedOnly && user.supervisorId) {
    const assignments = await ProjectAssignment.findAll({
      where: { supervisorId: user.supervisorId },
      attributes: ['projectId']
    });
    const ids = assignments.map(a => a.projectId);
    where.id = ids.length ? ids : [-1];
  }

  if (statusFilter === 'approved') {
    where.status = ['approved', 'completed'];
  } else if (statusFilter === 'pending') {
    where.status = ['submitted', 'under_review', 'changes_requested'];
  } else if (['submitted', 'under_review', 'changes_requested', 'rejected', 'completed'].includes(statusFilter)) {
    where.status = statusFilter;
  }

  if (search) {
    where[Op.or] = [
      { title: { [Op.like]: `%${search}%` } },
      { abstract: { [Op.like]: `%${search}%` } }
    ];
  }

  const projects = await Project.findAll({
    where,
    include: [
      { model: Student, include: [{ model: User }, { model: Department }, { model: Option }] },
      { model: ProjectAssignment, include: [{ model: Supervisor, include: [User] }] }
    ],
    order: [['createdAt', 'DESC']]
  });

  let pageTitle = 'Project Proposals';
  let pageSubtitle = 'Browse, filter, and review Final Year Project records.';
  let activeNav = 'proposals';

  if (user.role === 'Student') {
    if (mineOnly) {
      pageTitle = 'My Projects';
      pageSubtitle = 'Manage your proposals, track review feedback, communicate with your supervisor, and submit final work.';
      activeNav = 'my-projects';
    } else if (statusFilter === 'approved') {
      pageTitle = 'Published Projects';
      pageSubtitle = 'Search approved and completed Final Year Projects across RP Musanze College.';
      activeNav = 'published-projects';
    } else {
      pageTitle = 'Search Existing Projects';
      pageSubtitle = 'Search existing Final Year Projects before preparing or submitting a proposal.';
      activeNav = 'search-projects';
    }
  } else if (user.role === 'Supervisor') {
    if (assignedOnly) {
      pageTitle = 'Assigned Projects';
      pageSubtitle = 'Projects and students assigned to you for supervision and progress monitoring.';
      activeNav = 'assigned-projects';
    } else if (statusFilter === 'approved') {
      pageTitle = 'Approved Projects';
      activeNav = 'approved';
    }
  } else if (statusFilter === 'approved') {
    pageTitle = 'Approved Projects';
    activeNav = 'approved';
  }

  res.render('projects/list', {
    projects,
    pageTitle,
    pageSubtitle,
    activeNav,
    statusFilter,
    mineOnly,
    assignedOnly,
    search,
    formatProjectCode,
    formatStatusLabel
  });
};

exports.show = async (req, res) => {
  const project = await Project.findByPk(req.params.id, {
    include: [
      { model: Student, include: [{ model: User }, { model: Department }, { model: Option }] },
      { model: ProjectAssignment, include: [{ model: Supervisor, include: [{ model: User }, { model: Department }] }] },
      { model: ProjectReview, include: [{ model: User, as: 'reviewer', include: [Role] }] },
      { model: Message, include: [{ model: User, as: 'sender', include: [Role] }, { model: User, as: 'recipient' }] },
      { model: ProjectFile, include: [{ model: User, as: 'uploader' }] }
    ],
    order: [
      [ProjectReview, 'createdAt', 'DESC'],
      [Message, 'createdAt', 'ASC'],
      [ProjectFile, 'createdAt', 'DESC']
    ]
  });
  if (!project) return res.status(404).send('Project not found');

  const user = req.session.user;
  const isOwner = Boolean(user.studentId && project.studentId === user.studentId);
  const assignment = project.ProjectAssignments && project.ProjectAssignments[0] ? project.ProjectAssignments[0] : null;
  const assignedSupervisor = assignment && assignment.Supervisor ? assignment.Supervisor : null;
  const isAssignedSupervisor = Boolean(user.supervisorId && assignedSupervisor && assignedSupervisor.id === user.supervisorId);
  const isCoordinator = user.role === 'Program Coordinator';
  const isAdmin = user.role === 'Admin';
  const isStaff = ['Admin', 'Program Coordinator', 'Supervisor'].includes(user.role);
  const isPublished = ['approved', 'completed'].includes(project.status);

  if (!isStaff && !isOwner && !isPublished) {
    return res.status(403).send('Access denied');
  }

  const storedChecks = await SimilarityCheck.findAll({
    where: { projectId: project.id },
    order: [['score', 'DESC']]
  });
  const comparedIds = storedChecks.map(c => c.comparedProjectId);
  const comparedProjects = comparedIds.length
    ? await Project.findAll({
        where: { id: comparedIds },
        include: [{ model: Student, include: [{ model: User }] }]
      })
    : [];
  const comparedMap = new Map(comparedProjects.map(p => [p.id, p]));
  const similarities = storedChecks.map(check => ({
    score: check.score,
    matchingTerms: check.matchingTerms,
    comparedProject: comparedMap.get(check.comparedProjectId) || null
  }));

  const supervisors = isCoordinator
    ? await Supervisor.findAll({ include: [User, Department], order: [['staffNumber', 'ASC']] })
    : [];

  const canEditOrDelete = isOwner && !['approved', 'completed'].includes(project.status);
  const canAdminDelete = isAdmin;
  const isApprovedOrCompleted = ['approved', 'completed'].includes(project.status);
  const canAssignSupervisor = isCoordinator && isApprovedOrCompleted;
  const showSupervisorCard = !isOwner && user.role !== 'Student' && (canAssignSupervisor || Boolean(assignedSupervisor));
  const canReviewDecision = isCoordinator || isAssignedSupervisor;
  const canCommunicate = (isOwner && Boolean(assignedSupervisor)) || isAssignedSupervisor || isCoordinator;
  const canUploadFinalWork = isOwner && isApprovedOrCompleted;
  const canViewPrivateSections = isOwner || isAssignedSupervisor || isCoordinator || isAdmin;

  res.render('projects/show', {
    project,
    assignment,
    assignedSupervisor,
    similarities,
    supervisors,
    isOwner,
    isAssignedSupervisor,
    isCoordinator,
    isAdmin,
    canEditOrDelete,
    canAdminDelete,
    canAssignSupervisor,
    showSupervisorCard,
    canReviewDecision,
    canCommunicate,
    canUploadFinalWork,
    canViewPrivateSections,
    formatProjectCode,
    formatStatusLabel
  });
};

exports.newPage = (req, res) => res.render('projects/new', { error: req.flash('error')[0] });

exports.create = async (req, res) => {
  try {
    if (!req.session.user.studentId) return res.status(403).send('Student profile not found.');
    const data = req.body;
    const project = await Project.create({
      title: String(data.title || '').trim(),
      abstract: String(data.abstract || '').trim(),
      problemStatement: String(data.problemStatement || '').trim(),
      proposedSolution: String(data.proposedSolution || '').trim(),
      objectives: String(data.objectives || '').trim(),
      studentId: req.session.user.studentId,
      status: 'submitted'
    });
    await refreshSimilarityChecks(project, false);
    req.flash('success', 'Project proposal submitted successfully.');
    res.redirect(`/projects/${project.id}`);
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/projects/new');
  }
};

exports.editPage = async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).send('Project not found');
  if (!req.session.user.studentId || project.studentId !== req.session.user.studentId) {
    return res.status(403).send('Access denied');
  }
  if (['approved', 'completed'].includes(project.status)) {
    req.flash('error', 'Approved or completed projects can no longer be edited.');
    return res.redirect(`/projects/${project.id}`);
  }
  res.render('projects/edit', { project, formatProjectCode });
};

exports.update = async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).send('Project not found');
  if (!req.session.user.studentId || project.studentId !== req.session.user.studentId) {
    return res.status(403).send('Access denied');
  }
  if (['approved', 'completed'].includes(project.status)) {
    req.flash('error', 'Approved or completed projects cannot be edited.');
    return res.redirect(`/projects/${project.id}`);
  }

  try {
    const data = req.body;
    if (!data.title || !data.abstract || !data.problemStatement || !data.proposedSolution || !data.objectives) {
      throw new Error('All proposal fields are required.');
    }
    project.title = String(data.title).trim();
    project.abstract = String(data.abstract).trim();
    project.problemStatement = String(data.problemStatement).trim();
    project.proposedSolution = String(data.proposedSolution).trim();
    project.objectives = String(data.objectives).trim();
    if (project.status === 'changes_requested' || project.status === 'rejected') {
      project.status = 'submitted';
    }
    await project.save();
    await refreshSimilarityChecks(project, false);
    req.flash('success', 'Proposal updated and re-checked for overlap.');
    res.redirect(`/projects/${project.id}`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to update proposal.');
    res.redirect(`/projects/${project.id}/edit`);
  }
};

exports.deleteProject = async (req, res) => {
  const project = await Project.findByPk(req.params.id, { include: [ProjectFile] });
  if (!project) return res.status(404).send('Project not found');

  const user = req.session.user;
  const isOwner = Boolean(user.studentId && project.studentId === user.studentId);
  const isAdmin = user.role === 'Admin';

  if (!isAdmin && !isOwner) {
    return res.status(403).send('Access denied');
  }
  if (!isAdmin && ['approved', 'completed'].includes(project.status)) {
    req.flash('error', 'Approved or completed proposals cannot be deleted.');
    return res.redirect(`/projects/${project.id}`);
  }

  await sequelize.transaction(async t => {
    await SimilarityCheck.destroy({
      where: { [Op.or]: [{ projectId: project.id }, { comparedProjectId: project.id }] },
      transaction: t
    });
    await ProjectReview.destroy({ where: { projectId: project.id }, transaction: t });
    await ProjectAssignment.destroy({ where: { projectId: project.id }, transaction: t });
    await Message.destroy({ where: { projectId: project.id }, transaction: t });
    await ProjectFile.destroy({ where: { projectId: project.id }, transaction: t });
    await project.destroy({ transaction: t });
  });

  if (project.ProjectFiles && project.ProjectFiles.length) {
    for (const f of project.ProjectFiles) {
      const target = path.join(uploadDir, path.basename(f.storedName));
      if (fs.existsSync(target)) {
        fs.unlink(target, () => {});
      }
    }
  }

  req.flash('success', 'Project proposal deleted.');
  res.redirect(user.role === 'Student' ? '/projects?mine=1' : '/projects');
};

exports.recheckSimilarity = async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).send('Project not found');
  await refreshSimilarityChecks(project, true);
  req.flash('success', 'Lexical similarity check refreshed against all existing projects.');
  res.redirect(`/projects/${project.id}`);
};

exports.assignSupervisor = async (req, res) => {
  if (req.session.user.role !== 'Program Coordinator') {
    return res.status(403).send('Access denied');
  }

  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).send('Project not found');

  if (!['approved', 'completed'].includes(project.status)) {
    req.flash('error', 'A supervisor can only be assigned after the project proposal is approved.');
    return res.redirect(`/projects/${project.id}`);
  }

  const supervisorId = Number(req.body.supervisorId);
  const supervisor = await Supervisor.findByPk(supervisorId, { include: [User] });
  if (!supervisor) {
    req.flash('error', 'Please select a valid supervisor.');
    return res.redirect(`/projects/${project.id}`);
  }

  const existing = await ProjectAssignment.findOne({ where: { projectId: project.id } });
  if (existing) {
    existing.supervisorId = supervisor.id;
    existing.assignedBy = req.session.user.id;
    await existing.save();
  } else {
    await ProjectAssignment.create({
      projectId: project.id,
      supervisorId: supervisor.id,
      assignedBy: req.session.user.id
    });
  }

  req.flash('success', `Assigned supervisor ${supervisor.User ? supervisor.User.fullName : supervisor.staffNumber}.`);
  res.redirect(`/projects/${project.id}`);
};

exports.review = async (req, res) => {
  const project = await Project.findByPk(req.params.id, {
    include: [{ model: ProjectAssignment }]
  });
  if (!project) return res.status(404).send('Project not found');

  const user = req.session.user;
  const isCoordinator = user.role === 'Program Coordinator';
  const isAssignedSupervisor = Boolean(
    user.supervisorId &&
    project.ProjectAssignments &&
    project.ProjectAssignments.some(a => a.supervisorId === user.supervisorId)
  );

  if (!isCoordinator && !isAssignedSupervisor) {
    return res.status(403).send('Access denied');
  }

  const allowedForCoordinator = ['submitted', 'under_review', 'changes_requested', 'approved', 'rejected', 'completed'];
  const allowedForSupervisor = ['under_review', 'changes_requested', 'completed'];
  const requestedStatus = req.body.status;

  if (isCoordinator) {
    if (!allowedForCoordinator.includes(requestedStatus)) {
      req.flash('error', 'Invalid project status.');
      return res.redirect(`/projects/${project.id}`);
    }
    project.status = requestedStatus;
    await project.save();
  } else if (isAssignedSupervisor) {
    if (requestedStatus && allowedForSupervisor.includes(requestedStatus)) {
      project.status = requestedStatus;
      await project.save();
    } else if (['approved', 'rejected'].includes(requestedStatus)) {
      req.flash('error', 'Only the Program Coordinator or Admin can approve or reject proposals.');
      return res.redirect(`/projects/${project.id}`);
    }
  }

  const comments = req.body.comments ? req.body.comments.trim() : '';
  const decision = ['approved', 'changes_requested', 'rejected'].includes(project.status) ? project.status : 'pending';
  await ProjectReview.create({
    projectId: project.id,
    reviewerId: user.id,
    decision,
    comments: comments || null
  });

  req.flash('success', `Saved review update (${formatStatusLabel(project.status)}).`);
  const redirectTo = req.body.redirectTo === 'list' ? '/projects' : `/projects/${project.id}`;
  res.redirect(redirectTo);
};

exports.sendMessage = async (req, res) => {
  const project = await Project.findByPk(req.params.id, {
    include: [
      { model: Student },
      { model: ProjectAssignment, include: [{ model: Supervisor }] }
    ]
  });
  if (!project) return res.status(404).send('Project not found');

  const user = req.session.user;
  const isOwner = Boolean(user.studentId && project.studentId === user.studentId);
  const assignment = project.ProjectAssignments && project.ProjectAssignments[0] ? project.ProjectAssignments[0] : null;
  const supervisor = assignment && assignment.Supervisor ? assignment.Supervisor : null;
  const isAssignedSupervisor = Boolean(user.supervisorId && supervisor && supervisor.id === user.supervisorId);
  const isCoordinatorOrAdmin = ['Admin', 'Program Coordinator'].includes(user.role);

  if (!isOwner && !isAssignedSupervisor && !isCoordinatorOrAdmin) {
    return res.status(403).send('Access denied');
  }

  const body = String(req.body.body || '').trim();
  if (!body) {
    req.flash('error', 'Message cannot be empty.');
    return res.redirect(`/projects/${project.id}#messages`);
  }

  let recipientId = null;
  if (isOwner) {
    if (!supervisor) {
      req.flash('error', 'A supervisor has not been assigned to this project yet.');
      return res.redirect(`/projects/${project.id}#messages`);
    }
    recipientId = supervisor.userId;
  } else {
    recipientId = project.Student ? project.Student.userId : null;
  }

  if (!recipientId) {
    req.flash('error', 'Recipient account could not be resolved.');
    return res.redirect(`/projects/${project.id}#messages`);
  }

  await Message.create({
    projectId: project.id,
    senderId: user.id,
    recipientId,
    body
  });

  req.flash('success', 'Message sent.');
  res.redirect(`/projects/${project.id}#messages`);
};

exports.uploadFile = async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).send('Project not found');

  const user = req.session.user;
  const isOwner = Boolean(user.studentId && project.studentId === user.studentId);
  if (!isOwner) return res.status(403).send('Access denied');

  if (!['approved', 'completed'].includes(project.status)) {
    if (req.file && req.file.filename) {
      fs.unlink(path.join(uploadDir, path.basename(req.file.filename)), () => {});
    }
    req.flash('error', 'Final work can only be uploaded after the proposal is approved.');
    return res.redirect(`/projects/${project.id}`);
  }

  if (!req.file) {
    req.flash('error', 'Please choose a file to upload.');
    return res.redirect(`/projects/${project.id}#final-work`);
  }

  const fileType = String(req.body.fileType || 'Final Report').trim().slice(0, 40);
  await ProjectFile.create({
    projectId: project.id,
    uploadedBy: user.id,
    originalName: req.file.originalname,
    storedName: req.file.filename,
    fileType
  });

  req.flash('success', `Uploaded "${req.file.originalname}".`);
  res.redirect(`/projects/${project.id}#final-work`);
};

exports.downloadFile = async (req, res) => {
  const file = await ProjectFile.findOne({
    where: { id: req.params.fileId, projectId: req.params.id }
  });
  if (!file) return res.status(404).send('File not found');

  const project = await Project.findByPk(req.params.id, { include: [ProjectAssignment] });
  const user = req.session.user;
  const isOwner = Boolean(user.studentId && project.studentId === user.studentId);
  const isAssignedSupervisor = Boolean(
    user.supervisorId &&
    project.ProjectAssignments &&
    project.ProjectAssignments.some(a => a.supervisorId === user.supervisorId)
  );
  const isCoordinatorOrAdmin = ['Admin', 'Program Coordinator'].includes(user.role);

  if (!isOwner && !isAssignedSupervisor && !isCoordinatorOrAdmin) {
    return res.status(403).send('Access denied');
  }

  const target = path.join(uploadDir, path.basename(file.storedName));
  if (!fs.existsSync(target)) {
    req.flash('error', 'Stored file is missing on disk.');
    return res.redirect(`/projects/${req.params.id}`);
  }
  res.download(target, file.originalName);
};

exports.deleteFile = async (req, res) => {
  const file = await ProjectFile.findOne({
    where: { id: req.params.fileId, projectId: req.params.id }
  });
  if (!file) return res.status(404).send('File not found');

  const user = req.session.user;
  if (user.role !== 'Admin' && file.uploadedBy !== user.id) {
    return res.status(403).send('Access denied');
  }

  const target = path.join(uploadDir, path.basename(file.storedName));
  await file.destroy();
  if (fs.existsSync(target)) {
    fs.unlink(target, () => {});
  }

  req.flash('success', `Removed file "${file.originalName}".`);
  res.redirect(`/projects/${req.params.id}#final-work`);
};
