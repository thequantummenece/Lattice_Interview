const fs = require('fs');
const pool = require('../db');

async function uploadReport(req, res) {
  if (!req.file) return res.status(400).json({ error: 'file is required' });

  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!title || title.length > 200) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'title is required (max 200 characters)' });
  }

  const [result] = await pool.query(
    `INSERT INTO medical_reports (patient_id, title, original_name, stored_name, mime_type, size_bytes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, title, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size]
  );

  res.status(201).json({
    id: result.insertId,
    title,
    original_name: req.file.originalname,
    mime_type: req.file.mimetype,
    size_bytes: req.file.size,
  });
}

module.exports = { uploadReport };