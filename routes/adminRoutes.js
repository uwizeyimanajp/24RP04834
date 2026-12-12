const router = require('express').Router();
const admin = require('../controllers/adminController');
const { requireAuth, allowRoles } = require('../middleware/auth');

router.get('/users', requireAuth, allowRoles('Admin'), admin.usersPage);
router.post('/users', requireAuth, allowRoles('Admin'), admin.createUser);
router.post('/users/:id/update', requireAuth, allowRoles('Admin'), admin.updateUser);
router.post('/users/:id/delete', requireAuth, allowRoles('Admin'), admin.deleteUser);

router.get('/departments', requireAuth, allowRoles('Admin'), admin.departmentsPage);
router.post('/departments', requireAuth, allowRoles('Admin'), admin.createDepartment);
router.post('/departments/:id/update', requireAuth, allowRoles('Admin'), admin.updateDepartment);
router.post('/departments/:id/delete', requireAuth, allowRoles('Admin'), admin.deleteDepartment);

router.post('/programs', requireAuth, allowRoles('Admin'), admin.createProgram);
router.post('/programs/:id/update', requireAuth, allowRoles('Admin'), admin.updateProgram);
router.post('/programs/:id/delete', requireAuth, allowRoles('Admin'), admin.deleteProgram);

module.exports = router;
