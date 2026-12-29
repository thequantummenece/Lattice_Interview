const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { requestAppointment, listMyAppointments, updateStatus } = require('../controllers/appointments.controller');
const { addNote, listNotes } = require('../controllers/notes.controller');

router.post('/', auth, requireRole('PATIENT'), requestAppointment);
router.get('/', auth, listMyAppointments);
router.patch('/:id/status', auth, requireRole('DOCTOR'), updateStatus);
router.post('/:id/notes', auth, requireRole('DOCTOR'), addNote);
router.get('/:id/notes', auth, listNotes);

module.exports = router;