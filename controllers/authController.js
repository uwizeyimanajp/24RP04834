const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { sequelize, User, Role, Student, Supervisor, Department, Option } = require('../models');

exports.loginPage = (req, res) => res.render('auth/login', { error: req.flash('error')[0] });
exports.registerPage = async (req, res) => {
  const departments = await Department.findAll({ order: [['name', 'ASC']] });
  const options = await Option.findAll({ order: [['name', 'ASC']] });
  res.render('auth/register', { departments, options, error: req.flash('error')[0] });
};
exports.register = async (req, res) => {
  const { fullName, registrationNumber, email, departmentId, optionId, password, confirmPassword } = req.body;
  try {
    if (!fullName || !registrationNumber || !email || !departmentId || !optionId || !password) throw new Error('Please complete every field.');
    if (password.length < 8) throw new Error('Password must contain at least 8 characters.');
    if (password !== confirmPassword) throw new Error('Passwords do not match.');
    const department = await Department.findByPk(departmentId);
    const option = await Option.findOne({ where: { id: optionId, departmentId } });
    if (!department || !option) throw new Error('Choose a valid department and option.');
    const duplicateUser = await User.findOne({ where: { email: email.trim().toLowerCase() } });
    const duplicateStudent = await Student.findOne({ where: { registrationNumber: registrationNumber.trim() } });
    if (duplicateUser || duplicateStudent) throw new Error('That email or registration number is already registered.');
    const studentRole = await Role.findOne({ where: { name: 'Student' } });
    if (!studentRole) throw new Error('Student role is missing. Run the database seed script.');
    const user = await User.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password: await bcrypt.hash(password, 12),
      roleId: studentRole.id
    });
    await Student.create({
      registrationNumber: registrationNumber.trim(),
      userId: user.id,
      departmentId: department.id,
      optionId: option.id
    });
    req.flash('success', 'Account created. You can now sign in.');
    return res.redirect('/login');
  } catch (err) {
    req.flash('error', err.message || 'Registration failed.');
    return res.redirect('/register');
  }
};
exports.login = async (req, res) => {
  try {
    const { identity, password } = req.body;
    const user = await User.findOne({
      where: { email: String(identity || '').trim().toLowerCase() },
      include: [{ model: Role }]
    });
    let found = user;
    if (!found) {
      const student = await Student.findOne({ where: { registrationNumber: String(identity || '').trim() }, include: [{ model: User, include: [Role] }] });
      found = student && student.User;
    }
    if (!found || !(await bcrypt.compare(password || '', found.password))) {
      req.flash('error', 'Invalid email/registration number or password.');
      return res.redirect('/login');
    }
    req.session.user = { id: found.id, fullName: found.fullName, email: found.email, role: found.Role.name };
    const studentRecord = await Student.findOne({ where: { userId: found.id } });
    if (studentRecord) req.session.user.studentId = studentRecord.id;
    const supervisorRecord = await require('../models').Supervisor.findOne({ where: { userId: found.id } });
    if (supervisorRecord) req.session.user.supervisorId = supervisorRecord.id;
    req.flash('success', `Welcome, ${found.fullName}.`);
    res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Unable to sign in. Please try again.');
    res.redirect('/login');
  }
};
exports.logout = (req, res) => req.session.destroy(() => res.redirect('/login'));

exports.profilePage = async (req, res) => {
  const user = await User.findByPk(req.session.user.id, {
    include: [
      { model: Role },
      { model: Student, include: [{ model: Department }, { model: Option }] },
      { model: Supervisor, include: [{ model: Department }] }
    ]
  });
  if (!user) return res.redirect('/login');

  const departments = await Department.findAll({ order: [['name', 'ASC']] });
  const options = await Option.findAll({ order: [['name', 'ASC']] });

  res.render('auth/profile', {
    profileUser: user,
    departments,
    options
  });
};

exports.updateProfile = async (req, res) => {
  const {
    fullName,
    email,
    currentPassword,
    newPassword,
    confirmPassword,
    departmentId,
    optionId
  } = req.body;

  try {
    const user = await User.findByPk(req.session.user.id, {
      include: [Role, Student, Supervisor]
    });
    if (!user) return res.redirect('/login');

    if (!fullName || !email) {
      throw new Error('Full name and email address are required.');
    }

    const cleanName = String(fullName).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const duplicate = await User.findOne({
      where: { email: cleanEmail, id: { [Op.ne]: user.id } }
    });
    if (duplicate) {
      throw new Error('Another account is already using that email address.');
    }

    let hashedPassword = null;
    if (newPassword || confirmPassword || currentPassword) {
      if (!currentPassword) {
        throw new Error('Please enter your current password to change your password.');
      }
      const matches = await bcrypt.compare(String(currentPassword), user.password);
      if (!matches) {
        throw new Error('Current password is incorrect.');
      }
      if (!newPassword || String(newPassword).length < 8) {
        throw new Error('New password must contain at least 8 characters.');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('New password and confirmation do not match.');
      }
      hashedPassword = await bcrypt.hash(String(newPassword), 12);
    }

    if (user.Student && (departmentId || optionId)) {
      const opt = await Option.findOne({ where: { id: Number(optionId), departmentId: Number(departmentId) } });
      if (!opt) {
        throw new Error('Please choose a valid department and matching academic program.');
      }
    }

    if (user.Supervisor && departmentId) {
      const dept = await Department.findByPk(Number(departmentId));
      if (!dept) {
        throw new Error('Selected department was not found.');
      }
    }

    await sequelize.transaction(async t => {
      user.fullName = cleanName;
      user.email = cleanEmail;
      if (hashedPassword) user.password = hashedPassword;
      await user.save({ transaction: t });

      if (user.Student && departmentId && optionId) {
        user.Student.departmentId = Number(departmentId);
        user.Student.optionId = Number(optionId);
        await user.Student.save({ transaction: t });
      }

      if (user.Supervisor && departmentId) {
        user.Supervisor.departmentId = Number(departmentId);
        await user.Supervisor.save({ transaction: t });
      }
    });

    req.session.user.fullName = cleanName;
    req.session.user.email = cleanEmail;
    req.flash('success', 'Your profile has been updated.');
  } catch (err) {
    req.flash('error', err.message || 'Unable to update profile.');
  }

  res.redirect('/profile');
};
