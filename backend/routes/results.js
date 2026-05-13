const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/results/stats — admin dashboard stats
router.get('/stats', auth.adminOnly, async (req, res) => {
  try {
    const [[examCount]] = await db.query('SELECT COUNT(*) AS total FROM exams WHERE status = "published"');
    const [[qCount]]    = await db.query('SELECT COUNT(*) AS total FROM questions');
    const [[todayAttempts]] = await db.query(
      'SELECT COUNT(*) AS total FROM attempts WHERE DATE(started_at) = CURDATE()'
    );
    const [[passRate]] = await db.query(
      'SELECT ROUND(AVG(passed) * 100, 1) AS rate FROM attempts WHERE completed_at IS NOT NULL'
    );

    res.json({
      total_exams:     examCount.total,
      question_count:  qCount.total,
      attempts_today:  todayAttempts.total,
      avg_pass_rate:   passRate.rate || 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/results/leaderboard
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id AS student_id, u.name AS student_name, u.avatar,
              COUNT(a.id) AS attempt_count,
              ROUND(MAX(a.score), 1) AS best_score,
              ROUND(AVG(a.score), 1) AS avg_score,
              SUM(a.passed) AS pass_count
       FROM users u
       JOIN attempts a ON u.id = a.student_id AND a.completed_at IS NOT NULL
       WHERE u.role = 'student'
       GROUP BY u.id
       ORDER BY best_score DESC, avg_score DESC
       LIMIT 20`
    );

    const leaderboard = rows.map((r, i) => ({
      ...r,
      rank: i + 1,
    }));

    res.json(leaderboard);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/results — admin: all; student: own
router.get('/', auth, async (req, res) => {
  try {
    const { limit, exam_id } = req.query;
    let sql = `
      SELECT a.id, a.student_id, a.exam_id, a.score, a.correct_count,
             a.total_questions, a.passed, a.time_taken_seconds,
             a.started_at, a.completed_at, a.attempt_number,
             e.title AS exam_title, e.code AS exam_code, e.pass_mark,
             u.name AS student_name, u.avatar AS student_avatar
      FROM attempts a
      JOIN exams e ON a.exam_id = e.id
      JOIN users u ON a.student_id = u.id
      WHERE a.completed_at IS NOT NULL
    `;
    const params = [];

    if (req.user.role === 'student') {
      sql += ' AND a.student_id = ?';
      params.push(req.user.id);
    }
    if (exam_id) {
      sql += ' AND a.exam_id = ?';
      params.push(exam_id);
    }

    sql += ' ORDER BY a.completed_at DESC';
    if (limit) {
      sql += ' LIMIT ?';
      params.push(parseInt(limit));
    }

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/results/:id — single result with answers
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.*, e.title AS exam_title, e.code AS exam_code, e.pass_mark,
              u.name AS student_name
       FROM attempts a
       JOIN exams e ON a.exam_id = e.id
       JOIN users u ON a.student_id = u.id
       WHERE a.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Result not found' });

    const result = rows[0];
    if (req.user.role === 'student' && result.student_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get answers with question details
    const [answers] = await db.query(
      `SELECT aa.*, q.stem, q.type, q.marks, q.svg_key,
              GROUP_CONCAT(CONCAT(o.option_key,'|',o.text,'|',o.is_correct) ORDER BY o.option_key SEPARATOR ';;') AS options_raw
       FROM attempt_answers aa
       JOIN questions q ON aa.question_id = q.id
       JOIN question_options o ON q.id = o.question_id
       WHERE aa.attempt_id = ?
       GROUP BY aa.id`,
      [req.params.id]
    );

    const parsedAnswers = answers.map((a) => {
      const options = [];
      if (a.options_raw) {
        a.options_raw.split(';;').forEach((part) => {
          const [key, text, is_correct] = part.split('|');
          options.push({ option_key: key, text, is_correct: is_correct === '1' });
        });
      }
      const { options_raw, ...rest } = a;
      return {
        ...rest,
        selected_options: typeof a.selected_options === 'string'
          ? JSON.parse(a.selected_options)
          : a.selected_options,
        options,
      };
    });

    // Fetch only the questions that were in this specific attempt (locked at start)
    const storedIds = typeof result.question_ids === 'string'
      ? JSON.parse(result.question_ids)
      : (Array.isArray(result.question_ids) ? result.question_ids : []);

    let allQuestions = [];
    if (storedIds.length > 0) {
      const placeholders = storedIds.map(() => '?').join(',');
      const [qs] = await db.query(
        `SELECT q.id, q.stem, q.type, q.marks, q.difficulty, q.svg_key, q.explanation,
                GROUP_CONCAT(CONCAT(o.id,'|',o.option_key,'|',o.text,'|',o.is_correct) ORDER BY o.option_key SEPARATOR ';;') AS options_raw
         FROM questions q
         JOIN question_options o ON q.id = o.question_id
         WHERE q.id IN (${placeholders})
         GROUP BY q.id`,
        storedIds
      );
      allQuestions = qs;
    }

    const questions = allQuestions.map((q) => {
      const options = [];
      if (q.options_raw) {
        q.options_raw.split(';;').forEach((part) => {
          const [id, key, text, is_correct] = part.split('|');
          options.push({ id: parseInt(id), option_key: key, text, is_correct: is_correct === '1' });
        });
      }
      const { options_raw, ...rest } = q;
      return { ...rest, options };
    });

    // Keep questions in the original attempt order
    const qById = {};
    questions.forEach((q) => { qById[q.id] = q; });
    const orderedQuestions = storedIds.length > 0
      ? storedIds.map((id) => qById[id]).filter(Boolean)
      : questions;

    // Build answers array with option_id references for review
    const enrichedAnswers = parsedAnswers.map((a) => {
      const qOpts = questions.find((q) => q.id === a.question_id)?.options || [];
      const selected = a.selected_options || [];
      const option_ids = selected.map((key) => {
        const found = qOpts.find((o) => o.option_key === key);
        return found ? found.id : null;
      }).filter(Boolean);
      return { ...a, option_ids };
    });

    const correct_count = result.correct_count ?? parsedAnswers.filter((a) => a.is_correct).length;
    const incorrect_count = parsedAnswers.filter((a) => !a.is_correct && (a.selected_options?.length > 0)).length;
    const unanswered_count = (result.total_questions || 0) - parsedAnswers.length;

    res.json({
      attempt: result,
      answers: enrichedAnswers,
      questions: orderedQuestions,
      correct_count,
      incorrect_count,
      unanswered_count,
      total_questions: result.total_questions,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
