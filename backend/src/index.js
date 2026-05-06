require('dotenv').config();
const express = require('express');
const cors = require('cors');
const materialsRouter = require('./routes/materials');
const quotesRouter = require('./routes/quotes');
const chatRouter = require('./routes/chat');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/materials', materialsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/chat', chatRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`橡塑报价系统后端已启动: http://localhost:${PORT}`);
});
