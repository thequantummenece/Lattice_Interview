const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { requestAppointment, listMyAppointments, updateStatus } = require('../controllers/appointments.controller');

router.post('/', auth, requireRole('PATIENT'), requestAppointment);
router.get('/', auth, listMyAppointments);
router.patch('/:id/status', auth, requireRole('DOCTOR'), updateStatus);

module.exports = router;