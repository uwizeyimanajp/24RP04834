const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const {
  sequelize, Role, User, Department, Option, Student, Supervisor,
  Project, ProjectAssignment, Message, ProjectFile, ProjectReview, SimilarityCheck
} = require('../models');

exports.usersPage = async (req, res) => {
  const roleFilter = String(req.query.role || '').trim();
  const search = String(req.query.q || '').trim();

  const roles = await Role.findAll({ order: [['name', 'ASC']] });
  const departments = await Department.findAll({ order: [['name', 'ASC']] });
  const options = await Option.findAll({ order: [['name', 'ASC']] });

  const allUsers = await User.findAll({
    include: [
      { model: Role },
      { model: Student, include: [{ model: Department }, { model: Option }] },
      { model: Supervisor, include: [{ model: Department }] }
    ],
    order: [['createdAt', 'DESC']]
  });

  const counts = {
    total: allUsers.length,
    Admin: allUsers.filter(u => u.Role && u.Role.name === 'Admin').length,
    'Program Coordinator': allUsers.filter(u => u.Role && u.Role.name === 'Program Coordinator').length,
    Supervisor: allUsers.filter(u => u.Role && u.Role.name === 'Supervisor').length,
    Student: allUsers.filter(u => u.Role && u.Role.name === 'Student').length
  };

  const users = allUsers.filter(u => {
    if (roleFilter && (!u.Role || u.Role.name !== roleFilter)) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchName = u.fullName.toLowerCase().includes(q);
      const matchEmail = u.email.toLowerCase().includes(q);
      const matchReg = u.Student && u.Student.registrationNumber.toLowerCase().includes(q);
      const matchStaff = u.Supervisor && u.Supervisor.staffNumber.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchReg && !matchStaff) return false;
    }
    return true;
  });

  res.render('users/list', {
    users,
    roles,
    departments,
    options,
    counts,
    roleFilter,
    search
  });
};

exports.createUser = async (req, res) => {
  const {
    fullName, email, password, roleId,
    staffNumber, registrationNumber, departmentId, optionId
  } = req.body;

  try {
    if (!fullName || !email || !password || !roleId) {
      throw new Error('Full name, email, password, and role are required.');
    }
    if (String(password).length < 8) {
      throw new Error('Password must contain at least 8 characters.');
    }

    const role = await Role.findByPk(roleId);
    if (!role) throw new Error('Selected role does not exist.');

    const cleanEmail = String(email).trim().toLowerCase();
    const existingEmail = await User.findOne({ where: { email: cleanEmail } });
    if (existingEmail) throw new Error('An account with that email already exists.');

    if (role.name === 'Supervisor') {
      if (!staffNumber || !departmentId) {
        throw new Error('Staff number and department are required for a Supervisor.');
      }
      const dupStaff = await Supervisor.findOne({ where: { staffNumber: String(staffNumber).trim() } });
      if (dupStaff) throw new Error('That staff number is already registered.');
      const dept = await Department.findByPk(departmentId);
      if (!dept) throw new Error('Selected department was not found.');
    }

    if (role.name === 'Student') {
      if (!registrationNumber || !departmentId || !optionId) {
        throw new Error('Registration number, department, and program/option are required for a Student.');
      }
      const dupReg = await Student.findOne({ where: { registrationNumber: String(registrationNumber).trim() } });
      if (dupReg) throw new Error('That registration number is already registered.');
      const opt = await Option.findOne({ where: { id: optionId, departmentId } });
      if (!opt) throw new Error('Selected program/option does not belong to the chosen department.');
    }

    const hashedPassword = await bcrypt.hash(String(password), 12);

    await sequelize.transaction(async t => {
      const user = await User.create({
        fullName: String(fullName).trim(),
        email: cleanEmail,
        password: hashedPassword,
        roleId: role.id
      }, { transaction: t });

      if (role.name === 'Supervisor') {
        await Supervisor.create({
          staffNumber: String(staffNumber).trim(),
          userId: user.id,
          departmentId: Number(departmentId)
        }, { transaction: t });
      } else if (role.name === 'Student') {
        await Student.create({
          registrationNumber: String(registrationNumber).trim(),
          userId: user.id,
          departmentId: Number(departmentId),
          optionId: Number(optionId)
        }, { transaction: t });
      }
    });

    req.flash('success', `Created ${role.name} account for ${String(fullName).trim()}.`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to create user.');
  }

  res.redirect('/users');
};

exports.updateUser = async (req, res) => {
  const userId = Number(req.params.id);
  const {
    fullName, email, password,
    staffNumber, registrationNumber, departmentId, optionId
  } = req.body;

  try {
    const user = await User.findByPk(userId, { include: [Role, Student, Supervisor] });
    if (!user) throw new Error('User not found.');
    if (!fullName || !email) throw new Error('Full name and email are required.');

    const cleanEmail = String(email).trim().toLowerCase();
    const dupEmail = await User.findOne({ where: { email: cleanEmail, id: { [Op.ne]: user.id } } });
    if (dupEmail) throw new Error('Another account already uses that email.');

    if (password && String(password).trim().length > 0 && String(password).trim().length < 8) {
      throw new Error('New password must contain at least 8 characters.');
    }

    const roleName = user.Role ? user.Role.name : '';

    if (roleName === 'Supervisor') {
      if (!staffNumber || !departmentId) throw new Error('Staff number and department are required.');
      const dupStaff = await Supervisor.findOne({
        where: { staffNumber: String(staffNumber).trim(), userId: { [Op.ne]: user.id } }
      });
      if (dupStaff) throw new Error('Another supervisor already uses that staff number.');
    }

    if (roleName === 'Student') {
      if (!registrationNumber || !departmentId || !optionId) {
        throw new Error('Registration number, department, and program/option are required.');
      }
      const dupReg = await Student.findOne({
        where: { registrationNumber: String(registrationNumber).trim(), userId: { [Op.ne]: user.id } }
      });
      if (dupReg) throw new Error('Another student already uses that registration number.');
      const opt = await Option.findOne({ where: { id: optionId, departmentId } });
      if (!opt) throw new Error('Selected program/option does not belong to the chosen department.');
    }

    await sequelize.transaction(async t => {
      user.fullName = String(fullName).trim();
      user.email = cleanEmail;
      if (password && String(password).trim().length >= 8) {
        user.password = await bcrypt.hash(String(password).trim(), 12);
      }
      await user.save({ transaction: t });

      if (roleName === 'Supervisor') {
        if (user.Supervisor) {
          user.Supervisor.staffNumber = String(staffNumber).trim();
          user.Supervisor.departmentId = Number(departmentId);
          await user.Supervisor.save({ transaction: t });
        } else {
          await Supervisor.create({
            staffNumber: String(staffNumber).trim(),
            userId: user.id,
            departmentId: Number(departmentId)
          }, { transaction: t });
        }
      } else if (roleName === 'Student') {
        if (user.Student) {
          user.Student.registrationNumber = String(registrationNumber).trim();
          user.Student.departmentId = Number(departmentId);
          user.Student.optionId = Number(optionId);
          await user.Student.save({ transaction: t });
        } else {
          await Student.create({
            registrationNumber: String(registrationNumber).trim(),
            userId: user.id,
            departmentId: Number(departmentId),
            optionId: Number(optionId)
          }, { transaction: t });
        }
      }
    });

    req.flash('success', `Updated account for ${user.fullName}.`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to update user.');
  }

  res.redirect('/users');
};

exports.deleteUser = async (req, res) => {
  const userId = Number(req.params.id);
  try {
    if (userId === req.session.user.id) {
      throw new Error('You cannot delete your own active administrator account.');
    }
    const user = await User.findByPk(userId, { include: [Student, Supervisor] });
    if (!user) throw new Error('User not found.');

    await sequelize.transaction(async t => {
      await Message.destroy({
        where: { [Op.or]: [{ senderId: user.id }, { recipientId: user.id }] },
        transaction: t
      });
      await ProjectReview.destroy({ where: { reviewerId: user.id }, transaction: t });
      await ProjectFile.destroy({ where: { uploadedBy: user.id }, transaction: t });
      await ProjectAssignment.update({ assignedBy: null }, { where: { assignedBy: user.id }, transaction: t });

      if (user.Supervisor) {
        await ProjectAssignment.destroy({ where: { supervisorId: user.Supervisor.id }, transaction: t });
        await user.Supervisor.destroy({ transaction: t });
      }

      if (user.Student) {
        const studentProjects = await Project.findAll({ where: { studentId: user.Student.id }, transaction: t });
        const projectIds = studentProjects.map(p => p.id);
        if (projectIds.length) {
          await SimilarityCheck.destroy({
            where: { [Op.or]: [{ projectId: projectIds }, { comparedProjectId: projectIds }] },
            transaction: t
          });
          await ProjectReview.destroy({ where: { projectId: projectIds }, transaction: t });
          await ProjectAssignment.destroy({ where: { projectId: projectIds }, transaction: t });
          await Message.destroy({ where: { projectId: projectIds }, transaction: t });
          await ProjectFile.destroy({ where: { projectId: projectIds }, transaction: t });
          await Project.destroy({ where: { id: projectIds }, transaction: t });
        }
        await user.Student.destroy({ transaction: t });
      }

      await user.destroy({ transaction: t });
    });

    req.flash('success', `Deleted user "${user.fullName}".`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to delete user.');
  }

  res.redirect('/users');
};

exports.departmentsPage = async (req, res) => {
  const departments = await Department.findAll({
    include: [
      { model: Option, order: [['name', 'ASC']] },
      { model: Student },
      { model: Supervisor }
    ],
    order: [['name', 'ASC'], [Option, 'name', 'ASC']]
  });

  const allOptions = await Option.findAll({
    include: [{ model: Department }, { model: Student }],
    order: [['name', 'ASC']]
  });

  res.render('admin/departments', { departments, allOptions });
};

exports.createDepartment = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) throw new Error('Department name is required.');
    const existing = await Department.findOne({ where: { name } });
    if (existing) throw new Error('That department already exists.');
    await Department.create({ name });
    req.flash('success', `Department "${name}" created.`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to create department.');
  }
  res.redirect('/departments');
};

exports.updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findByPk(req.params.id);
    if (!dept) throw new Error('Department not found.');
    const name = String(req.body.name || '').trim();
    if (!name) throw new Error('Department name is required.');
    const dup = await Department.findOne({ where: { name, id: { [Op.ne]: dept.id } } });
    if (dup) throw new Error('Another department already has that name.');
    dept.name = name;
    await dept.save();
    req.flash('success', `Department updated to "${name}".`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to update department.');
  }
  res.redirect('/departments');
};

exports.deleteDepartment = async (req, res) => {
  try {
    const dept = await Department.findByPk(req.params.id);
    if (!dept) throw new Error('Department not found.');
    const [optionCount, studentCount, supervisorCount] = await Promise.all([
      Option.count({ where: { departmentId: dept.id } }),
      Student.count({ where: { departmentId: dept.id } }),
      Supervisor.count({ where: { departmentId: dept.id } })
    ]);
    if (optionCount || studentCount || supervisorCount) {
      throw new Error('Cannot delete department while programs, students, or supervisors are assigned to it.');
    }
    await dept.destroy();
    req.flash('success', `Deleted department "${dept.name}".`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to delete department.');
  }
  res.redirect('/departments');
};

exports.createProgram = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const departmentId = Number(req.body.departmentId);
    if (!name || !departmentId) throw new Error('Program name and department are required.');
    const dept = await Department.findByPk(departmentId);
    if (!dept) throw new Error('Selected department was not found.');
    const dup = await Option.findOne({ where: { name, departmentId } });
    if (dup) throw new Error('That program already exists in the selected department.');
    await Option.create({ name, departmentId });
    req.flash('success', `Program "${name}" added under ${dept.name}.`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to create program.');
  }
  res.redirect('/departments');
};

exports.updateProgram = async (req, res) => {
  try {
    const option = await Option.findByPk(req.params.id);
    if (!option) throw new Error('Program not found.');
    const name = String(req.body.name || '').trim();
    const departmentId = Number(req.body.departmentId);
    if (!name || !departmentId) throw new Error('Program name and department are required.');
    const dept = await Department.findByPk(departmentId);
    if (!dept) throw new Error('Selected department was not found.');
    option.name = name;
    option.departmentId = departmentId;
    await option.save();
    req.flash('success', `Updated program "${name}".`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to update program.');
  }
  res.redirect('/departments');
};

exports.deleteProgram = async (req, res) => {
  try {
    const option = await Option.findByPk(req.params.id);
    if (!option) throw new Error('Program not found.');
    const studentCount = await Student.count({ where: { optionId: option.id } });
    if (studentCount) {
      throw new Error('Cannot delete program while students are enrolled in it.');
    }
    await option.destroy();
    req.flash('success', `Deleted program "${option.name}".`);
  } catch (err) {
    req.flash('error', err.message || 'Unable to delete program.');
  }
  res.redirect('/departments');
};
