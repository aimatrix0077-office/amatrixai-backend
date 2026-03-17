/**
 * AmatrixAI — User Routes
 * GET/PUT /api/users/*
 */

const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.use(protect); // All user routes are protected

router.get('/profile',              ctrl.getProfile);
router.put('/profile',              ctrl.updateProfile);
router.put('/change-password',      ctrl.changePassword);
router.get('/subscription-status',  ctrl.getSubscriptionStatus);

module.exports = router;
