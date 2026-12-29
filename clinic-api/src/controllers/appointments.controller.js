const pool = require('../db');
const { sendMail } = require('../services/mailer');
const { isRealDate } = require('../utils/date');

async function requestAppointment(req, res) {
  const { doctor_id, appointment_date, reason } = req.body || {};

  if (!Number.isInteger(doctor_id)) {
    return res.status(400).json({ error: 'doctor_id must be a number' });
  }
  if (typeof appointment_date !== 'string' || !/^.{10} ([01]\d|2[0-3]):[0-5]\d$/.test(appointment_date)
    || !isRealDate(appointment_date.slice(0, 10))) {
    return res.status(400).json({ error: 'appointment_date must be a real date and time as "YYYY-MM-DD HH:MM"' });
  }
  if (new Date(appointment_date.replace(' ', 'T')) <= new Date()) {
    return res.status(400).json({ error: 'appointment_date must be in the future' });
  }
  if (typeof reason !== 'string' || !reason.trim()) {
    return res.status(400).json({ error: 'reason is required' });
  }
  if (reason.trim().length > 500) {
    return res.status(400).json({ error: 'reason must be 500 characters or fewer' });
  }

  const [doctors] = await pool.query(
    "SELECT id, email FROM users WHERE id = ? AND role = 'DOCTOR'", [doctor_id]
  );
  if (!doctors.length) return res.status(404).json({ error: 'doctor not found' });

  const [result] = await pool.query(
    'INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason) VALUES (?, ?, ?, ?)',
    [req.user.id, doctor_id, appointment_date, reason.trim()]
  );

  sendMail(
    doctors[0].email,
    'New appointment request',
    `You have a new appointment request (#${result.insertId}) for ${appointment_date}.\nReason: ${reason.trim()}`
  );

  res.status(201).json({
    id: result.insertId, doctor_id, appointment_date, reason: reason.trim(), status: 'REQUESTED'
  });
}

async function listMyAppointments(req, res) {
  const column = req.user.role === 'DOCTOR' ? 'a.doctor_id' : 'a.patient_id';
  const [rows] = await pool.query(
    `SELECT a.id, a.appointment_date, a.reason, a.status, a.created_at,
            p.id AS patient_id, p.name AS patient_name,
            d.id AS doctor_id, d.name AS doctor_name, d.specialization
     FROM appointments a
     JOIN users p ON p.id = a.patient_id
     JOIN users d ON d.id = a.doctor_id
     WHERE ${column} = ?
     ORDER BY a.appointment_date`,
    [req.user.id]
  );
  res.json(rows);
}

const TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['COMPLETED'],
};

async function updateStatus(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid appointment id' });
  if (!['ACCEPTED', 'REJECTED', 'COMPLETED'].includes(status)) {
    return res.status(400).json({ error: 'status must be ACCEPTED, REJECTED or COMPLETED' });
  }

  const [rows] = await pool.query(
    `SELECT a.id, a.doctor_id, a.status, a.appointment_date, p.email AS patient_email
    FROM appointments a JOIN users p ON p.id = a.patient_id
    WHERE a.id = ?`,
    [id]
  );
  const appt = rows[0];
  if (!appt || appt.doctor_id !== req.user.id) {
    return res.status(404).json({ error: 'appointment not found' });
  }

  if (!(TRANSITIONS[appt.status] || []).includes(status)) {
    return res.status(409).json({ error: `cannot change ${appt.status} to ${status}` });
  }

  if (status === 'COMPLETED') {
    const [notes] = await pool.query('SELECT COUNT(*) AS n FROM doctor_notes WHERE appointment_id = ?', [id]);
    if (notes[0].n === 0) {
      return res.status(409).json({ error: 'add a doctor note before completing' });
    }
  }

  const [result] = await pool.query(
    'UPDATE appointments SET status = ? WHERE id = ? AND status = ?',
    [status, id, appt.status]
  );
  if (result.affectedRows === 0) {
    return res.status(409).json({ error: 'appointment changed meanwhile, try again' });
  }

  if (status === 'ACCEPTED' || status === 'REJECTED') {
    sendMail(
      appt.patient_email,
      `Appointment ${status.toLowerCase()}`,
      `Your appointment #${id} on ${appt.appointment_date} was ${status.toLowerCase()} by the doctor.`
    );
  }

  res.json({ id, status });
}

module.exports = { requestAppointment, listMyAppointments, updateStatus };