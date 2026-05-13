require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DMT_HTML_PATH = '/Users/janitha/driving-test/index.html';

// Sinhala category name → English DB category name
const CATEGORY_MAP = {
  'මාර්ග සංඥා':          'DMT: Traffic Signs',
  'ආරක්ෂිත ධාවනය':       'DMT: Safe Driving',
  'රිය නඩත්තු':           'DMT: Vehicle Maintenance',
  'රථ ගමනාගමන ආලෝකය':    'DMT: Traffic Lights',
  'මාර්ග ලකුණු':          'DMT: Road Markings',
  'රථ වාහන රෙගුලාසි':    'DMT: Traffic Regulations',
  'රිය නතර කිරීම':       'DMT: Parking',
  'හදිසි & ප්‍රථමාධාර': 'DMT: Emergency & First Aid',
  'ද්‍රුතගාමී මාර්ග':    'DMT: Motorway',
  'පාද ගමනාකරු':          'DMT: Pedestrians',
  'වේග සීමා':             'DMT: Speed Limits',
};

const OPTION_KEYS = ['a', 'b', 'c', 'd', 'e'];

async function parseDMTQuestions() {
  console.log('Parsing DMT questions from', DMT_HTML_PATH);
  const html = fs.readFileSync(DMT_HTML_PATH, 'utf8');

  // Find QUESTIONS_SI block
  const startMarker = 'const QUESTIONS_SI = [';
  const start = html.indexOf(startMarker);
  if (start === -1) throw new Error('Could not find QUESTIONS_SI in index.html');

  // Find the closing ]; — need to find the one that closes the array
  // The array starts after 'const QUESTIONS_SI = '
  const arrStart = start + 'const QUESTIONS_SI = '.length;
  // Find matching ]; (careful: nested arrays in opts)
  let depth = 0;
  let end = arrStart;
  for (let i = arrStart; i < html.length; i++) {
    if (html[i] === '[') depth++;
    else if (html[i] === ']') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }

  let arrBlock = html.slice(arrStart, end);

  // Replace S.key references with quoted strings
  arrBlock = arrBlock.replace(/\bimg\s*:\s*S\.(\w+)/g, '"img_key":"$1"');

  // Quote all unquoted property keys
  arrBlock = arrBlock.replace(/\bcategory\s*:/g, '"category":');
  arrBlock = arrBlock.replace(/\bq\s*:/g, '"q":');
  arrBlock = arrBlock.replace(/\bimg\s*:/g, '"img":');
  arrBlock = arrBlock.replace(/\bopts\s*:/g, '"opts":');
  arrBlock = arrBlock.replace(/\bans\s*:/g, '"ans":');

  // Remove trailing commas before } or ]
  arrBlock = arrBlock.replace(/,(\s*[}\]])/g, '$1');

  let questions;
  try {
    questions = JSON.parse(arrBlock);
  } catch (e) {
    console.error('JSON parse error:', e.message);
    // Try eval as fallback
    try {
      questions = eval(arrBlock); // eslint-disable-line no-eval
    } catch (e2) {
      console.error('Eval also failed:', e2.message);
      // Try line-by-line manual parsing
      questions = manualParseDMT(html);
    }
  }

  console.log(`Parsed ${questions.length} DMT questions`);
  return questions;
}

function manualParseDMT(html) {
  // Fallback: extract each question object with a regex approach
  const questions = [];
  // Match each {...} block that has the question shape
  const blockRe = /\{\s*category\s*:\s*"([^"]+)"\s*,\s*q\s*:\s*"((?:[^"\\]|\\.)*)"\s*(?:,\s*img\s*:\s*S\.(\w+))?\s*,\s*opts\s*:\s*\[((?:[^\[\]]|\[(?:[^\[\]])*\])*)\]\s*,\s*ans\s*:\s*(\d+)\s*\}/g;
  let m;
  while ((m = blockRe.exec(html)) !== null) {
    const opts = m[4].match(/"((?:[^"\\]|\\.)*)"/g);
    if (!opts) continue;
    questions.push({
      category: m[1],
      q: m[2],
      img_key: m[3] || null,
      opts: opts.map((s) => s.slice(1, -1).replace(/\\"/g, '"')),
      ans: parseInt(m[5]),
    });
  }
  return questions;
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  console.log('Connected to MySQL');

  // Run schema
  console.log('Creating schema...');
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await conn.query(schema);
  console.log('Schema created');

  // Select database
  await conn.query('USE exam_portal');

  // ── 1. Admin user ──
  console.log('Seeding admin user...');
  const adminHash = await bcrypt.hash('admin123', 12);
  await conn.query(
    'INSERT INTO users (name, email, password_hash, role, status, avatar) VALUES (?, ?, ?, "admin", "active", "NP")',
    ['Nimal P.', 'admin@exam.portal', adminHash]
  );

  // ── 2. Student users ──
  console.log('Seeding student users...');
  const students = [
    { name: 'Priyantha Madushanka', email: 'priyantha@school.lk',   batch: '2026A', tier: 'standard' },
    { name: 'Hashini Dissanayake',  email: 'hashini.d@stu.lk',      batch: '2026A', tier: 'premium'  },
    { name: 'Ravindu Fernando',     email: 'ravindu@example.lk',    batch: '2026B', tier: 'free'     },
    { name: 'Sanduni Perera',       email: 'sanduni.p@stu.lk',      batch: '2026B', tier: 'standard' },
    { name: 'Dilshan Rathnayake',   email: 'dilshan.r@school.lk',   batch: '2026A', tier: 'premium'  },
    { name: 'Chamari Silva',        email: 'chamari.s@stu.lk',      batch: '2026C', tier: 'institutional' },
    { name: 'Kasun Jayawardena',    email: 'kasun.j@example.lk',    batch: '2026B', tier: 'free'     },
    { name: 'Nimasha Bandara',      email: 'nimasha.b@school.lk',   batch: '2026C', tier: 'standard' },
    { name: 'Thilina Wickramasinghe', email: 'thilina.w@stu.lk',   batch: '2026A', tier: 'premium'  },
    { name: 'Malsha Gunawardena',   email: 'malsha.g@example.lk',   batch: '2026C', tier: 'institutional' },
  ];

  const studentPass = await bcrypt.hash('student123', 12);
  for (const s of students) {
    const avatar = s.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    await conn.query(
      'INSERT INTO users (name, email, password_hash, role, batch, tier, status, avatar) VALUES (?, ?, ?, "student", ?, ?, "active", ?)',
      [s.name, s.email, studentPass, s.batch, s.tier, avatar]
    );
  }

  // ── 3. Categories ──
  console.log('Seeding categories...');
  const baseCategories = [
    { name: 'General Knowledge', color: '#22d3ee' },
    { name: 'Science',           color: '#34d399' },
    { name: 'Mathematics',       color: '#a78bfa' },
    { name: 'History',           color: '#fb923c' },
    { name: 'Geography',         color: '#60a5fa' },
    { name: 'Current Affairs',   color: '#f87171' },
    { name: 'English',           color: '#fbbf24' },
    { name: 'ICT',               color: '#818cf8' },
    { name: 'Sri Lanka DMT Driving Test', color: '#f97316' },
  ];

  const dmtCategories = Object.values(CATEGORY_MAP).map((name) => ({
    name,
    color: '#f97316',
  }));

  const allCategories = [...baseCategories, ...dmtCategories];
  const catIdMap = {}; // name → id

  for (const cat of allCategories) {
    const [result] = await conn.query(
      'INSERT INTO categories (name, color) VALUES (?, ?)',
      [cat.name, cat.color]
    );
    catIdMap[cat.name] = result.insertId;
  }
  console.log(`Inserted ${Object.keys(catIdMap).length} categories`);

  // ── 4. Parse DMT questions ──
  console.log('Parsing driving test questions...');
  let dmtQuestions = [];
  try {
    dmtQuestions = await parseDMTQuestions();
  } catch (e) {
    console.error('Failed to parse DMT questions:', e.message);
    process.exit(1);
  }

  // ── 5. Insert DMT questions ──
  console.log(`Inserting ${dmtQuestions.length} DMT questions...`);
  const insertedQIds = [];

  for (const q of dmtQuestions) {
    const stem = q.q || q.stem || '';
    if (!stem) continue;

    // Determine svg_key
    const svgKey = q.img_key || q.img || null;
    const hasSvg = !!svgKey;

    // Insert question
    const [qResult] = await conn.query(
      `INSERT INTO questions (type, stem, svg_key, marks, negative_marks, time_limit_seconds, difficulty, language)
       VALUES ("single", ?, ?, 1.00, 0.25, 60, "medium", "si")`,
      [stem, svgKey]
    );
    const qid = qResult.insertId;
    insertedQIds.push(qid);

    // Insert options
    const opts = q.opts || [];
    for (let i = 0; i < opts.length; i++) {
      const optKey = OPTION_KEYS[i] || String.fromCharCode(97 + i);
      const isCorrect = i === q.ans;
      await conn.query(
        'INSERT INTO question_options (question_id, option_key, text, is_correct) VALUES (?, ?, ?, ?)',
        [qid, optKey, opts[i], isCorrect]
      );
    }

    // Link to DMT category
    const siCatName = q.category;
    const enCatName = CATEGORY_MAP[siCatName];
    if (enCatName && catIdMap[enCatName]) {
      await conn.query(
        'INSERT IGNORE INTO question_categories (question_id, category_id) VALUES (?, ?)',
        [qid, catIdMap[enCatName]]
      );
    }
    // Also link to parent DMT category
    if (catIdMap['Sri Lanka DMT Driving Test']) {
      await conn.query(
        'INSERT IGNORE INTO question_categories (question_id, category_id) VALUES (?, ?)',
        [qid, catIdMap['Sri Lanka DMT Driving Test']]
      );
    }
  }

  console.log(`Inserted ${insertedQIds.length} questions with options`);

  // ── 6. Create DMT exam ──
  console.log('Creating DMT exam...');
  const [adminRow] = await conn.query('SELECT id FROM users WHERE email = "admin@exam.portal"');
  const adminId = adminRow[0].id;

  const dmtCatId = catIdMap['Sri Lanka DMT Driving Test'];
  const [examResult] = await conn.query(
    `INSERT INTO exams (code, title, description, category_id, status,
      duration_minutes, pass_mark, questions_per_session,
      negative_marks, shuffle_questions, show_result, max_attempts, author_id)
     VALUES (?, ?, ?, ?, "published", 45, 80, 40, 0.25, 1, 1, 3, ?)`,
    [
      'DMT-SL-2026',
      'Sri Lanka Driving Licence Test — Sinhala Medium',
      'Official Sri Lanka DMT written driving licence test in Sinhala medium. 40 questions from the official question bank covering traffic signs, road markings, traffic lights, safe driving, vehicle maintenance, and regulations.',
      dmtCatId,
      adminId,
    ]
  );
  const examId = examResult.insertId;

  // ── 7. Link questions to exam ──
  console.log(`Linking ${insertedQIds.length} questions to DMT exam...`);
  for (let i = 0; i < insertedQIds.length; i++) {
    await conn.query(
      'INSERT INTO exam_questions (exam_id, question_id, position) VALUES (?, ?, ?)',
      [examId, insertedQIds[i], i + 1]
    );
  }

  // ── 8. Sample attempts for dashboard stats ──
  console.log('Creating sample attempts...');
  const [studentRows] = await conn.query('SELECT id FROM users WHERE role = "student" LIMIT 5');
  const sampleScores = [82, 75, 90, 68, 55, 88, 72, 95, 64, 78];

  for (let i = 0; i < studentRows.length; i++) {
    const sid = studentRows[i].id;
    const score = sampleScores[i % sampleScores.length];
    const passed = score >= 80;
    const [aResult] = await conn.query(
      `INSERT INTO attempts (student_id, exam_id, total_questions, correct_count, score, passed, time_taken_seconds, attempt_number, started_at, completed_at)
       VALUES (?, ?, 40, ?, ?, ?, ?, 1, DATE_SUB(NOW(), INTERVAL ? DAY), DATE_SUB(NOW(), INTERVAL ? DAY))`,
      [sid, examId, Math.round(score * 0.4), score.toFixed(2), passed, score * 27, i + 1, i + 1]
    );
  }

  await conn.end();
  console.log('Seed complete!');
  console.log('');
  console.log('Admin login:   admin@exam.portal / admin123');
  console.log('Student login: priyantha@school.lk / student123');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
