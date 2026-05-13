const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/clusters
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT cl.id, cl.title AS name, cl.context AS description, cl.has_image, cl.created_at,
              COUNT(q.id) AS question_count
       FROM clusters cl
       LEFT JOIN questions q ON q.cluster_id = cl.id
       GROUP BY cl.id
       ORDER BY cl.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/clusters/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM clusters WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Cluster not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/clusters — admin only
router.post('/', auth.adminOnly, async (req, res) => {
  try {
    // Accept both title/context and name/description
    const title = req.body.title || req.body.name;
    const context = req.body.context || req.body.description;
    const { has_image } = req.body;
    if (!title) return res.status(400).json({ error: 'Name required' });
    const [result] = await db.query(
      'INSERT INTO clusters (title, context, has_image) VALUES (?, ?, ?)',
      [title, context || null, has_image || false]
    );
    const [rows] = await db.query(
      'SELECT id, title AS name, context AS description, has_image, created_at FROM clusters WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/clusters/:id — admin only
router.put('/:id', auth.adminOnly, async (req, res) => {
  try {
    const title = req.body.title || req.body.name;
    const context = req.body.context || req.body.description;
    const { has_image } = req.body;
    await db.query(
      'UPDATE clusters SET title = COALESCE(?, title), context = COALESCE(?, context), has_image = COALESCE(?, has_image) WHERE id = ?',
      [title, context, has_image, req.params.id]
    );
    const [rows] = await db.query(
      'SELECT id, title AS name, context AS description, has_image, created_at FROM clusters WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Cluster not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/clusters/:id — admin only
router.delete('/:id', auth.adminOnly, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM clusters WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Cluster not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
