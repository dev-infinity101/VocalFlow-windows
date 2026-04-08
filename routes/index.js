const express = require('express');
const deepgramRoutes = require('./deepgramRoutes');
const groqRoutes = require('./groqRoutes');
const { getDeepgramBalance } = require('../controllers/deepgramController');
const { getGrokBalance } = require('../controllers/groqController');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

router.use('/deepgram', deepgramRoutes);
router.use('/groq', groqRoutes);

// Required explicit endpoints
router.get('/deepgram-balance', getDeepgramBalance);
router.get('/grok-balance', getGrokBalance);

module.exports = router;
