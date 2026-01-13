const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// View reports page
router.get('/', reportController.viewReports);

// Get custom date range report
router.get('/custom', reportController.getCustomReport);

module.exports = router;
