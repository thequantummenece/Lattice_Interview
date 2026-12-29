const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { getMyProfile, updateMyProfile, getPatientProfileForDoctor } = require('../controllers/patients.controller');

router.get('/me/profile', auth, requireRole('PATIENT'), getMyProfile);
router.put('/me/profile', auth, requireRole('PATIENT'), updateMyProfile);
router.get('/:id/profile', auth, requireRole('DOCTOR'), getPatientProfileForDoctor);

module.exports = router;