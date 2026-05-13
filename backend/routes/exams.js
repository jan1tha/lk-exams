const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/exams
router.get('/', auth, async (req, res) => {
  try {
    const { status, category, limit } = req.query;
    let sql = `
      SELECT e.*, c.name AS category_name, c.color AS category_color,
             u.name AS author_name,
             COUNT(DISTINCT eq.question_id) AS question_count,
             COUNT(DISTINCT a.id) AS attempt_count,
             ROUND(AVG(a.score), 1) AS avg_score
      FROM exams e
      LEFT JOIN categories c ON e.category_id = c.id
      LEFT JOIN users u ON e.author_id = u.id
      LEFT JOIN exam_questions eq ON e.id = eq.exam_id
      LEFT JOIN attempts a ON e.id = a.exam_id AND a.completed_at IS NOT NULL
      WHERE 1=1
    `;
    const params = [];

    if (status) { sql += ' AND e.status = ?'; params.push(status); }
    if (category) { sql += ' AND e.category_id = ?'; params.push(category); }

    // Students only see published exams
    if (req.user.role === 'student') {
      sql += ' AND e.status = "published"';
    }

    sql += ' GROUP BY e.id ORDER BY e.updated_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/exams/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT e.*, c.name AS category_name, c.color AS category_color,
              u.name AS author_name,
              COUNT(DISTINCT eq.question_id) AS question_count
       FROM exams e
       LEFT JOIN categories c ON e.category_id = c.id
       LEFT JOIN users u ON e.author_id = u.id
       LEFT JOIN exam_questions eq ON e.id = eq.exam_id
       WHERE e.id = ?
       GROUP BY e.id`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Exam not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/exams — admin only
router.post('/', auth.adminOnly, async (req, res) => {
  try {
    const {
      code, title, description, category_id, status,
      duration_minutes, pass_mark, questions_per_session,
      negative_marks, shuffle_questions, show_result, max_attempts,
    } = req.body;

    if (!code || !title) return res.status(400).json({ error: 'Code and title required' });

    const [result] = await db.query(
      `INSERT INTO exams (code, title, description, category_id, status,
        duration_minutes, pass_mark, questions_per_session,
        negative_marks, shuffle_questions, show_result, max_attempts, author_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code, title, description || null, category_id || null,
        status || 'draft', duration_minutes || 60, pass_mark || 60,
        questions_per_session || 40, negative_marks || 0.25,
        shuffle_questions !== false, show_result !== false,
        max_attempts || 3, req.user.id,
      ]
    );
    const [rows] = await db.query('SELECT * FROM exams WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Exam code already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/exams/:id — admin only
router.put('/:id', auth.adminOnly, async (req, res) => {
  try {
    const {
      code, title, description, category_id, status,
      duration_minutes, pass_mark, questions_per_session,
      negative_marks, shuffle_questions, show_result, max_attempts,
    } = req.body;

    await db.query(
      `UPDATE exams SET
        code = COALESCE(?, code),
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        category_id = COALESCE(?, category_id),
        status = COALESCE(?, status),
        duration_minutes = COALESCE(?, duration_minutes),
        pass_mark = COALESCE(?, pass_mark),
        questions_per_session = COALESCE(?, questions_per_session),
        negative_marks = COALESCE(?, negative_marks),
        shuffle_questions = COALESCE(?, shuffle_questions),
        show_result = COALESCE(?, show_result),
        max_attempts = COALESCE(?, max_attempts)
       WHERE id = ?`,
      [
        code, title, description, category_id, status,
        duration_minutes, pass_mark, questions_per_session,
        negative_marks, shuffle_questions, show_result, max_attempts,
        req.params.id,
      ]
    );
    const [rows] = await db.query('SELECT * FROM exams WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Exam not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/exams/:id — admin only
router.delete('/:id', auth.adminOnly, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM exams WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Exam not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/exams/:id/questions — get questions for exam
router.get('/:id/questions', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT q.*, eq.position,
              cl.title AS cluster_title,
              GROUP_CONCAT(DISTINCT cat.name ORDER BY cat.name SEPARATOR ', ') AS category_names,
              GROUP_CONCAT(DISTINCT cat.id ORDER BY cat.id SEPARATOR ',') AS category_ids
       FROM exam_questions eq
       JOIN questions q ON eq.question_id = q.id
       LEFT JOIN clusters cl ON q.cluster_id = cl.id
       LEFT JOIN question_categories qc ON q.id = qc.question_id
       LEFT JOIN categories cat ON qc.category_id = cat.id
       WHERE eq.exam_id = ?
       GROUP BY q.id, eq.position
       ORDER BY eq.position, q.id`,
      [req.params.id]
    );

    // Fetch options for each question
    const questionIds = rows.map((r) => r.id);
    let options = [];
    if (questionIds.length > 0) {
      [options] = await db.query(
        'SELECT * FROM question_options WHERE question_id IN (?) ORDER BY option_key',
        [questionIds]
      );
    }

    const optMap = {};
    options.forEach((o) => {
      if (!optMap[o.question_id]) optMap[o.question_id] = [];
      optMap[o.question_id].push(o);
    });

    const questions = rows.map((q) => ({
      ...q,
      options: optMap[q.id] || [],
      category_ids: q.category_ids ? q.category_ids.split(',').map(Number) : [],
    }));

    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/exams/:id/questions — add question to exam (admin)
router.post('/:id/questions', auth.adminOnly, async (req, res) => {
  try {
    const { question_id, position } = req.body;
    if (!question_id) return res.status(400).json({ error: 'question_id required' });

    await db.query(
      'INSERT IGNORE INTO exam_questions (exam_id, question_id, position) VALUES (?, ?, ?)',
      [req.params.id, question_id, position || null]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/exams/:id/questions/:qid — remove question from exam (admin)
router.delete('/:id/questions/:qid', auth.adminOnly, async (req, res) => {
  try {
    await db.query(
      'DELETE FROM exam_questions WHERE exam_id = ? AND question_id = ?',
      [req.params.id, req.params.qid]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
