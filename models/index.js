const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Role = sequelize.define('Role', {
  name: { type: DataTypes.STRING(40), allowNull: false, unique: true }
});

const User = sequelize.define('User', {
  fullName: { type: DataTypes.STRING(150), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true, validate: { isEmail: true } },
  password: { type: DataTypes.STRING(255), allowNull: false },
  roleId: { type: DataTypes.INTEGER, allowNull: false }
});

const Department = sequelize.define('Department', {
  name: { type: DataTypes.STRING(120), allowNull: false, unique: true }
});

const Option = sequelize.define('Option', {
  name: { type: DataTypes.STRING(120), allowNull: false },
  departmentId: { type: DataTypes.INTEGER, allowNull: false }
});

const Student = sequelize.define('Student', {
  registrationNumber: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  departmentId: { type: DataTypes.INTEGER, allowNull: false },
  optionId: { type: DataTypes.INTEGER, allowNull: false }
});

const Supervisor = sequelize.define('Supervisor', {
  staffNumber: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  departmentId: { type: DataTypes.INTEGER, allowNull: false }
});

const Project = sequelize.define('Project', {
  title: { type: DataTypes.STRING(255), allowNull: false },
  abstract: { type: DataTypes.TEXT, allowNull: false },
  problemStatement: { type: DataTypes.TEXT, allowNull: false },
  proposedSolution: { type: DataTypes.TEXT, allowNull: false },
  objectives: { type: DataTypes.TEXT, allowNull: false },
  status: {
    type: DataTypes.ENUM('submitted', 'under_review', 'changes_requested', 'approved', 'rejected', 'completed'),
    defaultValue: 'submitted'
  },
  studentId: { type: DataTypes.INTEGER, allowNull: false }
});

const ProjectAssignment = sequelize.define('ProjectAssignment', {
  projectId: { type: DataTypes.INTEGER, allowNull: false },
  supervisorId: { type: DataTypes.INTEGER, allowNull: false },
  assignedBy: { type: DataTypes.INTEGER, allowNull: true }
});

const Message = sequelize.define('Message', {
  projectId: { type: DataTypes.INTEGER, allowNull: false },
  senderId: { type: DataTypes.INTEGER, allowNull: false },
  recipientId: { type: DataTypes.INTEGER, allowNull: false },
  body: { type: DataTypes.TEXT, allowNull: false }
});

const ProjectFile = sequelize.define('ProjectFile', {
  projectId: { type: DataTypes.INTEGER, allowNull: false },
  uploadedBy: { type: DataTypes.INTEGER, allowNull: false },
  originalName: { type: DataTypes.STRING(255), allowNull: false },
  storedName: { type: DataTypes.STRING(255), allowNull: false },
  fileType: { type: DataTypes.STRING(40), allowNull: false }
});

const ProjectReview = sequelize.define('ProjectReview', {
  projectId: { type: DataTypes.INTEGER, allowNull: false },
  reviewerId: { type: DataTypes.INTEGER, allowNull: false },
  decision: { type: DataTypes.ENUM('pending', 'approved', 'changes_requested', 'rejected'), defaultValue: 'pending' },
  comments: { type: DataTypes.TEXT, allowNull: true }
});

const SimilarityCheck = sequelize.define('SimilarityCheck', {
  projectId: { type: DataTypes.INTEGER, allowNull: false },
  comparedProjectId: { type: DataTypes.INTEGER, allowNull: false },
  score: { type: DataTypes.FLOAT, allowNull: false },
  matchingTerms: { type: DataTypes.TEXT, allowNull: true }
});

Role.hasMany(User, { foreignKey: 'roleId' }); User.belongsTo(Role, { foreignKey: 'roleId' });
User.hasOne(Student, { foreignKey: 'userId' }); Student.belongsTo(User, { foreignKey: 'userId' });
User.hasOne(Supervisor, { foreignKey: 'userId' }); Supervisor.belongsTo(User, { foreignKey: 'userId' });
Department.hasMany(Student, { foreignKey: 'departmentId' }); Student.belongsTo(Department, { foreignKey: 'departmentId' });
Option.hasMany(Student, { foreignKey: 'optionId' }); Student.belongsTo(Option, { foreignKey: 'optionId' });
Department.hasMany(Option, { foreignKey: 'departmentId' }); Option.belongsTo(Department, { foreignKey: 'departmentId' });
Department.hasMany(Supervisor, { foreignKey: 'departmentId' }); Supervisor.belongsTo(Department, { foreignKey: 'departmentId' });
Student.hasMany(Project, { foreignKey: 'studentId' }); Project.belongsTo(Student, { foreignKey: 'studentId' });
Project.hasMany(ProjectAssignment, { foreignKey: 'projectId' }); ProjectAssignment.belongsTo(Project, { foreignKey: 'projectId' });
Supervisor.hasMany(ProjectAssignment, { foreignKey: 'supervisorId' }); ProjectAssignment.belongsTo(Supervisor, { foreignKey: 'supervisorId' });
ProjectAssignment.belongsTo(User, { foreignKey: 'assignedBy', as: 'assigner' });
Project.hasMany(Message, { foreignKey: 'projectId' }); Message.belongsTo(Project, { foreignKey: 'projectId' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'recipientId', as: 'recipient' });
Project.hasMany(ProjectFile, { foreignKey: 'projectId' }); ProjectFile.belongsTo(Project, { foreignKey: 'projectId' });
ProjectFile.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });
Project.hasMany(ProjectReview, { foreignKey: 'projectId' }); ProjectReview.belongsTo(Project, { foreignKey: 'projectId' });
ProjectReview.belongsTo(User, { foreignKey: 'reviewerId', as: 'reviewer' });
Project.hasMany(SimilarityCheck, { foreignKey: 'projectId' }); SimilarityCheck.belongsTo(Project, { foreignKey: 'projectId' });

module.exports = { sequelize, Role, User, Department, Option, Student, Supervisor, Project, ProjectAssignment, Message, ProjectFile, ProjectReview, SimilarityCheck };
