const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/questions
router.get('/', auth, async (req, res) => {
  try {
    const { category, search, language, limit, offset: off } = req.query;
    let sql = `
      SELECT q.*,
             cl.title AS cluster_title,
             GROUP_CONCAT(DISTINCT cat.name ORDER BY cat.name SEPARATOR ', ') AS category_names,
             GROUP_CONCAT(DISTINCT CONCAT(cat.id, ':', cat.name, ':', cat.color) ORDER BY cat.id SEPARATOR '|') AS categories_raw
      FROM questions q
      LEFT JOIN clusters cl ON q.cluster_id = cl.id
      LEFT JOIN question_categories qc ON q.id = qc.question_id
      LEFT JOIN categories cat ON qc.category_id = cat.id
      WHERE 1=1
    `;
    const params = [];

    if (language) { sql += ' AND q.language = ?'; params.push(language); }
    if (search) {
      sql += ' AND q.stem LIKE ?';
      params.push(`%${search}%`);
    }
    if (category) {
      sql += ' AND qc.category_id = ?';
      params.push(category);
    }

    sql += ' GROUP BY q.id ORDER BY q.created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (off) { sql += ' OFFSET ?'; params.push(parseInt(off)); }

    const [rows] = await db.query(sql, params);

    // Parse categories_raw
    const questions = rows.map((q) => {
      const categories = [];
      if (q.categories_raw) {
        q.categories_raw.split('|').forEach((part) => {
          const [id, name, color] = part.split(':');
          categories.push({ id: parseInt(id), name, color });
        });
      }
      const { categories_raw, ...rest } = q;
      return { ...rest, categories };
    });

    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/questions/:id — includes options
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT q.*, cl.title AS cluster_title
       FROM questions q
       LEFT JOIN clusters cl ON q.cluster_id = cl.id
       WHERE q.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Question not found' });

    const q = rows[0];
    const [options] = await db.query(
      'SELECT * FROM question_options WHERE question_id = ? ORDER BY option_key',
      [q.id]
    );
    const [cats] = await db.query(
      `SELECT c.* FROM categories c
       JOIN question_categories qc ON c.id = qc.category_id
       WHERE qc.question_id = ?`,
      [q.id]
    );

    res.json({ ...q, options, categories: cats });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/questions — admin only
router.post('/', auth.adminOnly, async (req, res) => {
  try {
    const {
      cluster_id, type, stem, stem_code, svg_key, explanation,
      marks, negative_marks, time_limit_seconds,
      difficulty, language, options, category_ids,
    } = req.body;

    if (!stem) return res.status(400).json({ error: 'Stem required' });

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [result] = await conn.query(
        `INSERT INTO questions (cluster_id, type, stem, stem_code, svg_key, explanation,
          marks, negative_marks, time_limit_seconds, difficulty, language)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cluster_id || null, type || 'single', stem, stem_code || null,
          svg_key || null, explanation || null, marks || 1, negative_marks || 0.25,
          time_limit_seconds || 60, difficulty || 'medium', language || 'si',
        ]
      );
      const qid = result.insertId;

      // Insert options — auto-assign A,B,C... if option_key not provided
      if (options && options.length > 0) {
        for (let i = 0; i < options.length; i++) {
          const opt = options[i];
          const key = opt.key || opt.option_key || String.fromCharCode(65 + i);
          await conn.query(
            'INSERT INTO question_options (question_id, option_key, text, is_correct) VALUES (?, ?, ?, ?)',
            [qid, key, opt.text, opt.is_correct ? 1 : 0]
          );
        }
      }

      // Insert categories
      if (category_ids && category_ids.length > 0) {
        for (const cid of category_ids) {
          await conn.query(
            'INSERT IGNORE INTO question_categories (question_id, category_id) VALUES (?, ?)',
            [qid, cid]
          );
        }
      }

      await conn.commit();

      const [qrows] = await conn.query('SELECT * FROM questions WHERE id = ?', [qid]);
      const [opts] = await conn.query('SELECT * FROM question_options WHERE question_id = ?', [qid]);
      res.status(201).json({ ...qrows[0], options: opts });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/questions/:id — admin only
router.put('/:id', auth.adminOnly, async (req, res) => {
  try {
    const {
      cluster_id, type, stem, stem_code, svg_key, explanation,
      marks, negative_marks, time_limit_seconds,
      difficulty, language, options, category_ids,
    } = req.body;

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE questions SET
          cluster_id = COALESCE(?, cluster_id),
          type = COALESCE(?, type),
          stem = COALESCE(?, stem),
          stem_code = ?,
          svg_key = ?,
          explanation = ?,
          marks = COALESCE(?, marks),
          negative_marks = COALESCE(?, negative_marks),
          time_limit_seconds = COALESCE(?, time_limit_seconds),
          difficulty = COALESCE(?, difficulty),
          language = COALESCE(?, language)
         WHERE id = ?`,
        [
          cluster_id, type, stem, stem_code || null, svg_key || null, explanation || null,
          marks, negative_marks, time_limit_seconds,
          difficulty, language, req.params.id,
        ]
      );

      if (options) {
        await conn.query('DELETE FROM question_options WHERE question_id = ?', [req.params.id]);
        for (let i = 0; i < options.length; i++) {
          const opt = options[i];
          const key = opt.key || opt.option_key || String.fromCharCode(65 + i);
          await conn.query(
            'INSERT INTO question_options (question_id, option_key, text, is_correct) VALUES (?, ?, ?, ?)',
            [req.params.id, key, opt.text, opt.is_correct ? 1 : 0]
          );
        }
      }

      if (category_ids) {
        await conn.query('DELETE FROM question_categories WHERE question_id = ?', [req.params.id]);
        for (const cid of category_ids) {
          await conn.query(
            'INSERT IGNORE INTO question_categories (question_id, category_id) VALUES (?, ?)',
            [req.params.id, cid]
          );
        }
      }

      await conn.commit();

      const [qrows] = await conn.query('SELECT * FROM questions WHERE id = ?', [req.params.id]);
      const [opts] = await conn.query('SELECT * FROM question_options WHERE question_id = ?', [req.params.id]);
      if (!qrows.length) return res.status(404).json({ error: 'Question not found' });
      res.json({ ...qrows[0], options: opts });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/questions/:id — admin only
router.delete('/:id', auth.adminOnly, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM questions WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Question not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
