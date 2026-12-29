const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { requestAppointment, listMyAppointments } = require('../controllers/appointments.controller');

router.post('/', auth, requireRole('PATIENT'), requestAppointment);
router.get('/', auth, listMyAppointments);

module.exports = router;