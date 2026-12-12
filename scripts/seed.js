require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, Role, User, Department, Option, Student, Supervisor, Project } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    const roles = {};
    for (const name of ['Admin', 'Student', 'Supervisor', 'Program Coordinator']) {
      const [role] = await Role.findOrCreate({ where: { name } });
      roles[name] = role;
    }
    const [department] = await Department.findOrCreate({ where: { name: 'Information Technology' } });
    const [option] = await Option.findOrCreate({ where: { name: 'Software Development', departmentId: department.id } });
    const password = await bcrypt.hash('Password123!', 12);

    async function ensureUser(email, fullName, roleName) {
      let user = await User.findOne({ where: { email } });
      if (!user) user = await User.create({ email, fullName, password, roleId: roles[roleName].id });
      return user;
    }
    const admin = await ensureUser('admin@rpmusanze.rp', 'Portal Administrator', 'Admin');
    const coordinator = await ensureUser('coordinator@rpmusanze.rp', 'Program Coordinator', 'Program Coordinator');
    const supervisorUser = await ensureUser('peter@rpmusanze.rp', 'Peter Supervisor', 'Supervisor');
    const studentUser = await ensureUser('student@rpmusanze.rp', 'Demo Student', 'Student');

    const [supervisor] = await Supervisor.findOrCreate({ where: { userId: supervisorUser.id }, defaults: { staffNumber: 'STAFF001', userId: supervisorUser.id, departmentId: department.id } });
    const [student] = await Student.findOrCreate({ where: { userId: studentUser.id }, defaults: { registrationNumber: '24RP00001', userId: studentUser.id, departmentId: department.id, optionId: option.id } });

    await Project.findOrCreate({
      where: { title: 'College Library Management System', studentId: student.id },
      defaults: {
        title: 'College Library Management System',
        abstract: 'A web based system to manage library books, borrowing and returns.',
        problemStatement: 'Manual library records make it difficult to track books and borrowing history.',
        proposedSolution: 'Develop a centralized library management application.',
        objectives: 'Manage books, record borrowing, track returns and generate reports.',
        status: 'approved', studentId: student.id
      }
    });

    console.log('Seed completed. Demo password for all seeded accounts: Password123!');
    console.log('Admin:', admin.email);
    console.log('Coordinator:', coordinator.email);
    console.log('Supervisor:', supervisorUser.email);
    console.log('Student:', '24RP00001 or ' + studentUser.email);
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
})();
