const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { uploadSingle } = require('../middleware/upload');
const { uploadReport } = require('../controllers/reports.controller');

router.post('/', auth, requireRole('PATIENT'), uploadSingle, uploadReport);

module.exports = router;