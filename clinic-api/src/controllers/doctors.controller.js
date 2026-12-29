const pool = require('../db');

async function searchDoctors(req, res) {
  const { specialization } = req.query;
  let sql = "SELECT id, name, specialization FROM users WHERE role = 'DOCTOR'";
  const params = [];
  if (specialization) {
    sql += ' AND specialization LIKE ?';
    params.push(`%${specialization}%`);
  }
  const [rows] = await pool.query(sql, params);
  res.json(rows);
}

module.exports = { searchDoctors };