const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { uploadSingle, checkFileContent } = require('../middleware/upload');
const { uploadReport, listMyReports, downloadReport, deleteReport } = require('../controllers/reports.controller');

router.post('/', auth, requireRole('PATIENT'), uploadSingle, checkFileContent, uploadReport);
router.get('/', auth, requireRole('PATIENT'), listMyReports);
router.get('/:id/download', auth, requireRole('PATIENT'), downloadReport);
router.delete('/:id', auth, requireRole('PATIENT'), deleteReport);

module.exports = router;