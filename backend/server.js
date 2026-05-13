require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: 'http://localhost:5174', credentials: true }));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth',       require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/exams',      require('./routes/exams'));
app.use('/api/questions',  require('./routes/questions'));
app.use('/api/clusters',   require('./routes/clusters'));
app.use('/api/students',   require('./routes/students'));
app.use('/api/attempts',   require('./routes/attempts'));
app.use('/api/results',    require('./routes/results'));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on :${PORT}`));
