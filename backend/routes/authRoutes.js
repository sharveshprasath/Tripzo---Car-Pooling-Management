const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/login', authController.login);
router.post('/verify_login_otp', authController.verifyLoginOtp);
router.post('/register', authController.register);
router.post('/verify_register_otp', authController.verifyRegisterOtp);
router.get('/logout', authController.logout);

module.exports = router;
