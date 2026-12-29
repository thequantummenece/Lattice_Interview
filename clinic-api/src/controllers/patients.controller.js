const pool = require('../db');
const { isRealDate } = require('../utils/date');

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

async function fetchProfile(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, p.date_of_birth, p.blood_group, p.allergies
     FROM users u LEFT JOIN patient_profiles p ON p.user_id = u.id
     WHERE u.id = ? AND u.role = 'PATIENT'`,
    [userId]
  );
  return rows[0];
}

async function getMyProfile(req, res) {
  res.json(await fetchProfile(req.user.id));
}

async function updateMyProfile(req, res) {
  const { date_of_birth, blood_group, allergies } = req.body || {};

  if (date_of_birth !== undefined && !isRealDate(date_of_birth)) {
    return res.status(400).json({ error: 'date_of_birth must be a real date as YYYY-MM-DD' });
  }
  if (date_of_birth !== undefined && new Date(`${date_of_birth}T00:00`) > new Date()) {
    return res.status(400).json({ error: 'date_of_birth cannot be in the future' });
  }
  if (blood_group !== undefined && !BLOOD_GROUPS.includes(blood_group)) {
    return res.status(400).json({ error: `blood_group must be one of ${BLOOD_GROUPS.join(', ')}` });
  }
  if (allergies !== undefined && typeof allergies !== 'string') {
    return res.status(400).json({ error: 'allergies must be text' });
  }

  await pool.query(
    `INSERT INTO patient_profiles (user_id, date_of_birth, blood_group, allergies)
     VALUES (?, ?, ?, ?) AS new
     ON DUPLICATE KEY UPDATE
       date_of_birth = COALESCE(new.date_of_birth, patient_profiles.date_of_birth),
       blood_group   = COALESCE(new.blood_group,   patient_profiles.blood_group),
       allergies     = COALESCE(new.allergies,     patient_profiles.allergies)`,
    [req.user.id, date_of_birth ?? null, blood_group ?? null, allergies ?? null]
  );

  res.json(await fetchProfile(req.user.id));
}

async function getPatientProfileForDoctor(req, res) {
  const patientId = Number(req.params.id);
  if (!Number.isInteger(patientId)) {
    return res.status(400).json({ error: 'invalid patient id' });
  }

  const [appts] = await pool.query(
    `SELECT 1 FROM appointments
     WHERE patient_id = ? AND doctor_id = ? AND status IN ('ACCEPTED', 'COMPLETED')
     LIMIT 1`,
    [patientId, req.user.id]
  );
  if (!appts.length) {
    return res.status(403).json({ error: 'you need an accepted or completed appointment with this patient' });
  }

  const profile = await fetchProfile(patientId);
  if (!profile) return res.status(404).json({ error: 'patient not found' });
  res.json(profile);
}

module.exports = { getMyProfile, updateMyProfile, fetchProfile, getPatientProfileForDoctor };