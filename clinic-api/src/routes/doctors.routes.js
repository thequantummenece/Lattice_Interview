const router = require('express').Router();
const auth = require('../middleware/auth');
const { searchDoctors } = require('../controllers/doctors.controller');

router.get('/', auth, searchDoctors);

module.exports = router;