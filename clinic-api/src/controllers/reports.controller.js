const fs = require('fs');
const pool = require('../db');
const path = require('path');
const { UPLOAD_DIR } = require('../middleware/upload');

async function uploadReport(req, res) {
  if (!req.file) return res.status(400).json({ error: 'file is required' });

  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!title || title.length > 200) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'title is required (max 200 characters)' });
  }

  let result;
  try {
    [result] = await pool.query(
      `INSERT INTO medical_reports (patient_id, title, original_name, stored_name, mime_type, size_bytes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size]
    );
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    throw err;
  }

  res.status(201).json({
    id: result.insertId,
    title,
    original_name: req.file.originalname,
    mime_type: req.file.mimetype,
    size_bytes: req.file.size,
  });
}

async function listMyReports(req, res) {
  const [rows] = await pool.query(
    `SELECT id, title, original_name, mime_type, size_bytes, uploaded_at
     FROM medical_reports WHERE patient_id = ? ORDER BY uploaded_at DESC`,
    [req.user.id]
  );
  res.json(rows);
}

async function findMyReport(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return null;
  const [rows] = await pool.query(
    'SELECT * FROM medical_reports WHERE id = ? AND patient_id = ?',
    [id, req.user.id]
  );
  return rows[0];
}

async function downloadReport(req, res) {
  const report = await findMyReport(req);
  if (!report) return res.status(404).json({ error: 'report not found' });

  const filePath = path.join(UPLOAD_DIR, report.stored_name);
  res.download(filePath, report.original_name, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: 'file missing on server' });
    }
  });
}

async function deleteReport(req, res) {
  const report = await findMyReport(req);
  if (!report) return res.status(404).json({ error: 'report not found' });

  await pool.query('DELETE FROM medical_reports WHERE id = ?', [report.id]);
  try {
    await fs.promises.unlink(path.join(UPLOAD_DIR, report.stored_name));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('File delete failed:', err.message);
  }
  res.status(204).end();
}

module.exports = { uploadReport, listMyReports, findMyReport, downloadReport, deleteReport};