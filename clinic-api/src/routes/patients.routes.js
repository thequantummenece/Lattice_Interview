const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { getMyProfile, updateMyProfile } = require('../controllers/patients.controller');

router.get('/me/profile', auth, requireRole('PATIENT'), getMyProfile);
router.put('/me/profile', auth, requireRole('PATIENT'), updateMyProfile);

module.exports = router;