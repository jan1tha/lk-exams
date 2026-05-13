const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/attempts — student's own or admin all
router.get('/', auth, async (req, res) => {
  try {
    const { mine, exam_id } = req.query;
    let sql = `
      SELECT a.*, e.title AS exam_title, e.code AS exam_code,
             e.pass_mark, e.duration_minutes,
             u.name AS student_name
      FROM attempts a
      JOIN exams e ON a.exam_id = e.id
      JOIN users u ON a.student_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'student' || mine === 'true') {
      sql += ' AND a.student_id = ?';
      params.push(req.user.id);
    }
    if (exam_id) {
      sql += ' AND a.exam_id = ?';
      params.push(exam_id);
    }

    sql += ' ORDER BY a.started_at DESC';

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/attempts/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.*, e.title AS exam_title, e.code AS exam_code,
              e.pass_mark, e.duration_minutes, e.questions_per_session,
              e.negative_marks AS exam_negative_marks,
              e.show_result, e.shuffle_questions,
              u.name AS student_name
       FROM attempts a
       JOIN exams e ON a.exam_id = e.id
       JOIN users u ON a.student_id = u.id
       WHERE a.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Attempt not found' });

    const attempt = rows[0];
    if (req.user.role === 'student' && attempt.student_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Use the stored question IDs (fixed at attempt creation) so the set never changes
    const storedIds = typeof attempt.question_ids === 'string'
      ? JSON.parse(attempt.question_ids)
      : (Array.isArray(attempt.question_ids) ? attempt.question_ids : []);

    let parsedQuestions = [];
    if (storedIds.length > 0) {
      const placeholders = storedIds.map(() => '?').join(',');
      const [questions] = await db.query(
        `SELECT q.id, q.stem, q.stem_code, q.type, q.marks, q.difficulty, q.svg_key, q.language,
                GROUP_CONCAT(CONCAT(o.id,'|',o.option_key,'|',o.text,'|',o.is_correct) ORDER BY o.option_key SEPARATOR ';;') AS options_raw
         FROM questions q
         JOIN question_options o ON q.id = o.question_id
         WHERE q.id IN (${placeholders})
         GROUP BY q.id`,
        storedIds
      );
      const qMap = {};
      questions.forEach((q) => {
        const options = [];
        if (q.options_raw) {
          q.options_raw.split(';;').forEach((part) => {
            const [id, key, text, is_correct] = part.split('|');
            options.push({ id: parseInt(id), option_key: key, text, is_correct: is_correct === '1' });
          });
        }
        const { options_raw, ...rest } = q;
        qMap[q.id] = { ...rest, options };
      });
      // Return in the original stored order
      parsedQuestions = storedIds.map((id) => qMap[id]).filter(Boolean);
    }

    // Get existing answers — map stored option_key back to real option id
    const [rawAnswers] = await db.query(
      'SELECT * FROM attempt_answers WHERE attempt_id = ?',
      [attempt.id]
    );

    const qOptionsMap = {};
    parsedQuestions.forEach((q) => { qOptionsMap[q.id] = q.options; });

    const answers = rawAnswers.map((a) => {
      const selected = typeof a.selected_options === 'string'
        ? JSON.parse(a.selected_options)
        : (a.selected_options || []);
      const opts = qOptionsMap[a.question_id] || [];
      const option_ids = selected.map((key) => {
        const found = opts.find((o) => o.option_key === key);
        return found ? found.id : null;
      }).filter(Boolean);
      return { ...a, question_id: a.question_id, option_id: option_ids[0] || null, option_ids };
    });

    res.json({ attempt, questions: parsedQuestions, answers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/attempts — start an attempt
router.post('/', auth, async (req, res) => {
  try {
    const { exam_id } = req.body;
    if (!exam_id) return res.status(400).json({ error: 'exam_id required' });

    // Check exam exists and is published
    const [exams] = await db.query(
      'SELECT * FROM exams WHERE id = ? AND status = "published"',
      [exam_id]
    );
    if (!exams.length) return res.status(404).json({ error: 'Exam not found or not published' });
    const exam = exams[0];

    // Check attempt limit
    const [prevAttempts] = await db.query(
      'SELECT COUNT(*) AS cnt FROM attempts WHERE student_id = ? AND exam_id = ? AND completed_at IS NOT NULL',
      [req.user.id, exam_id]
    );
    if (prevAttempts[0].cnt >= exam.max_attempts) {
      return res.status(409).json({ error: 'Maximum attempts reached' });
    }

    // Check for in-progress attempt
    const [inProgress] = await db.query(
      'SELECT * FROM attempts WHERE student_id = ? AND exam_id = ? AND completed_at IS NULL',
      [req.user.id, exam_id]
    );
    if (inProgress.length) {
      return res.json({ attempt_id: inProgress[0].id, resumed: true });
    }

    const attempt_number = prevAttempts[0].cnt + 1;

    // Randomly select and lock question IDs for this attempt
    const [availableQs] = await db.query(
      'SELECT question_id FROM exam_questions WHERE exam_id = ? ORDER BY RAND()',
      [exam_id]
    );
    const total = Math.min(availableQs.length, exam.questions_per_session || 40);
    const questionIds = availableQs.slice(0, total).map((r) => r.question_id);

    const [result] = await db.query(
      'INSERT INTO attempts (student_id, exam_id, total_questions, attempt_number, question_ids) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, exam_id, total, attempt_number, JSON.stringify(questionIds)]
    );

    res.status(201).json({ attempt_id: result.insertId, resumed: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/attempts/:id/submit — submit with answers
router.put('/:id/submit', auth, async (req, res) => {
  try {
    const { answers, time_taken_seconds } = req.body;

    const [rows] = await db.query(
      `SELECT a.*, e.pass_mark, e.negative_marks AS exam_neg
       FROM attempts a
       JOIN exams e ON a.exam_id = e.id
       WHERE a.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Attempt not found' });

    const attempt = rows[0];
    if (req.user.role === 'student' && attempt.student_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (attempt.completed_at) {
      return res.status(409).json({ error: 'Attempt already submitted' });
    }

    // Get all questions with their options (including real option IDs) for this exam
    const [questions] = await db.query(
      `SELECT q.id, q.marks, q.negative_marks,
              GROUP_CONCAT(CONCAT(o.id,'|',o.option_key,'|',o.is_correct) ORDER BY o.option_key SEPARATOR ';;') AS options_data
       FROM exam_questions eq
       JOIN questions q ON eq.question_id = q.id
       JOIN question_options o ON q.id = o.question_id
       WHERE eq.exam_id = ?
       GROUP BY q.id`,
      [attempt.exam_id]
    );

    const qMap = {};
    questions.forEach((q) => {
      const idToKey = {};
      const correctKeys = [];
      if (q.options_data) {
        q.options_data.split(';;').forEach((part) => {
          const [id, key, is_correct] = part.split('|');
          idToKey[parseInt(id)] = key;
          if (is_correct === '1') correctKeys.push(key);
        });
      }
      qMap[q.id] = {
        marks: parseFloat(q.marks),
        negative_marks: parseFloat(q.negative_marks || attempt.exam_neg || 0.25),
        correct_keys: correctKeys.sort(),
        idToKey,
      };
    });

    // Score the attempt
    let score = 0;
    let correct_count = 0;
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Delete old answers if re-submitting
      await conn.query('DELETE FROM attempt_answers WHERE attempt_id = ?', [req.params.id]);

      for (const ans of (answers || [])) {
        const { question_id, option_ids, selected_options } = ans;
        const qInfo = qMap[question_id];
        if (!qInfo) continue;

        // Support both option_ids (real numeric DB IDs) and selected_options (option_key strings)
        let selectedKeys;
        if (option_ids && option_ids.length > 0) {
          selectedKeys = option_ids.map((id) => qInfo.idToKey[id]).filter(Boolean).sort();
        } else {
          selectedKeys = (selected_options || []).sort();
        }

        const isCorrect = selectedKeys.length > 0 &&
          JSON.stringify(selectedKeys) === JSON.stringify(qInfo.correct_keys);

        if (isCorrect) {
          score += qInfo.marks;
          correct_count++;
        } else if (selectedKeys.length > 0) {
          score -= qInfo.negative_marks;
        }

        await conn.query(
          'INSERT INTO attempt_answers (attempt_id, question_id, selected_options, is_correct) VALUES (?, ?, ?, ?)',
          [req.params.id, question_id, JSON.stringify(selectedKeys), isCorrect]
        );
      }

      // Calculate percentage
      const totalMarks = questions.reduce((s, q) => s + parseFloat(q.marks), 0);
      const scorePct = totalMarks > 0 ? Math.max(0, (score / totalMarks) * 100) : 0;
      const passed = scorePct >= attempt.pass_mark;

      await conn.query(
        `UPDATE attempts SET
          completed_at = NOW(),
          score = ?,
          correct_count = ?,
          passed = ?,
          time_taken_seconds = ?
         WHERE id = ?`,
        [scorePct.toFixed(2), correct_count, passed, time_taken_seconds || null, req.params.id]
      );

      await conn.commit();
      res.json({
        score: scorePct.toFixed(2),
        correct_count,
        total_questions: attempt.total_questions,
        passed,
        time_taken_seconds,
      });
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

module.exports = router;
