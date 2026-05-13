const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/students — admin only
router.get('/', auth.adminOnly, async (req, res) => {
  try {
    const { tier, status, search } = req.query;
    let sql = `
      SELECT u.id, u.name, u.email, u.role, u.batch, u.tier, u.status, u.avatar,
             u.created_at, u.last_active_at,
             COUNT(DISTINCT a.id) AS attempt_count,
             ROUND(AVG(a.score), 1) AS avg_score
      FROM users u
      LEFT JOIN attempts a ON u.id = a.student_id AND a.completed_at IS NOT NULL
      WHERE u.role = 'student'
    `;
    const params = [];
    if (tier) { sql += ' AND u.tier = ?'; params.push(tier); }
    if (status) { sql += ' AND u.status = ?'; params.push(status); }
    if (search) {
      sql += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.batch LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    sql += ' GROUP BY u.id ORDER BY u.created_at DESC';

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/students/:id — admin only
router.get('/:id', auth.adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role, batch, tier, status, avatar, created_at, last_active_at FROM users WHERE id = ? AND role = "student"',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Student not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/students — admin only
router.post('/', auth.adminOnly, async (req, res) => {
  try {
    const { name, email, password, tier, batch, status } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password required' });
    }
    const hash = await bcrypt.hash(password, 12);
    const avatar = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash, role, tier, batch, status, avatar) VALUES (?, ?, ?, "student", ?, ?, ?, ?)',
      [name, email, hash, tier || 'free', batch || null, status || 'active', avatar]
    );
    const [rows] = await db.query(
      'SELECT id, name, email, role, tier, batch, status, avatar FROM users WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/students/:id — admin only
router.put('/:id', auth.adminOnly, async (req, res) => {
  try {
    const { name, email, tier, batch, status, password } = req.body;
    const fields = ['name = COALESCE(?, name)', 'email = COALESCE(?, email)', 'tier = COALESCE(?, tier)', 'batch = COALESCE(?, batch)', 'status = COALESCE(?, status)'];
    const params = [name, email, tier, batch, status];
    if (password) {
      const hash = await bcrypt.hash(password, 12);
      fields.push('password_hash = ?');
      params.push(hash);
    }
    params.push(req.params.id);
    await db.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ? AND role = 'student'`,
      params
    );
    const [rows] = await db.query(
      'SELECT id, name, email, role, tier, batch, status, avatar, created_at FROM users WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Student not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/students/:id — admin only
router.delete('/:id', auth.adminOnly, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM users WHERE id = ? AND role = 'student'",
      [req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Student not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
