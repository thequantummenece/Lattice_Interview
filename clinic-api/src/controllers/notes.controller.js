const pool = require('../db');

async function findAppointment(id) {
  const [rows] = await pool.query(
    'SELECT id, patient_id, doctor_id, status FROM appointments WHERE id = ?', [id]
  );
  return rows[0];
}

async function addNote(req, res) {
  const id = Number(req.params.id);
  const { note } = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid appointment id' });
  if (typeof note !== 'string' || !note.trim()) {
    return res.status(400).json({ error: 'note is required' });
  }

  const appt = await findAppointment(id);
  if (!appt || appt.doctor_id !== req.user.id) {
    return res.status(404).json({ error: 'appointment not found' });
  }
  if (!['ACCEPTED', 'COMPLETED'].includes(appt.status)) {
    return res.status(409).json({ error: 'notes can only be added to accepted or completed appointments' });
  }

  const [result] = await pool.query(
    'INSERT INTO doctor_notes (appointment_id, doctor_id, note) VALUES (?, ?, ?)',
    [id, req.user.id, note.trim()]
  );
  res.status(201).json({ id: result.insertId, appointment_id: id, note: note.trim() });
}

async function listNotes(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid appointment id' });

  const appt = await findAppointment(id);
  const isPatient = appt && appt.patient_id === req.user.id;
  const isDoctor = appt && appt.doctor_id === req.user.id
    && ['ACCEPTED', 'COMPLETED'].includes(appt.status);
  if (!isPatient && !isDoctor) {
    return res.status(404).json({ error: 'appointment not found' });
  }

  const [rows] = await pool.query(
    `SELECT n.id, n.note, n.created_at, u.name AS doctor_name
     FROM doctor_notes n JOIN users u ON u.id = n.doctor_id
     WHERE n.appointment_id = ? ORDER BY n.created_at`,
    [id]
  );
  res.json(rows);
}

module.exports = { addNote, listNotes };