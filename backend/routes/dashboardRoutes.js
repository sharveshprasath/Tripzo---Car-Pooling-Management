const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

router.get('/user_dashboard', dashboardController.getUserDashboard);
router.get('/driver_dashboard', dashboardController.getDriverDashboard);
router.get('/admin_dashboard', dashboardController.getAdminDashboard);
router.post('/update_profile', dashboardController.updateProfile);
router.post('/geocode', dashboardController.geocode);
router.post('/search_location', dashboardController.searchLocation);

module.exports = router;
