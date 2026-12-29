const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

async function register(req, res){
  const { name, email, password, role, specialization } = req.body || {};
  if (!name || !email || !password || !['PATIENT', 'DOCTOR'].includes(role)) {
    return res.status(400).json({ error: 'name, email, password and a valid role are required' });
  }
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'email and password must be strings' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'email must be a valid email address' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }
  if (role === 'DOCTOR' && !specialization) {
    return res.status(400).json({ error: 'doctors must give a specialization' });
  }
  if (typeof name !== 'string' || name.length > 100) {
    return res.status(400).json({ error: 'name must be text of 100 characters or fewer' });
  }
  if (role === 'DOCTOR' && (typeof specialization !== 'string' || specialization.length > 100)) {
    return res.status(400).json({ error: 'specialization must be text of 100 characters or fewer' });
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, specialization) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, role, role === 'DOCTOR' ? specialization : null]
    );
    res.status(201).json({ id: result.insertId, name, email, role });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'email already registered' });
    throw err;
  }
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'email and password are required' });
  }
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'invalid email or password' });
  }
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
}

module.exports = { register, login };
