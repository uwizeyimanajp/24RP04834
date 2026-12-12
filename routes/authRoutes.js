const router = require('express').Router();
const auth = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

router.get('/login', auth.loginPage);
router.post('/login', auth.login);
router.get('/register', auth.registerPage);
router.post('/register', auth.register);
router.post('/logout', auth.logout);
router.get('/profile', requireAuth, auth.profilePage);
router.post('/profile', requireAuth, auth.updateProfile);

module.exports = router;
