const express = require('express');
const { getGrokBalance, getGroqModels, processGroqText } = require('../controllers/groqController');

const router = express.Router();

router.get('/models', getGroqModels);
router.post('/process', processGroqText);
router.get('/balance', getGrokBalance);

module.exports = router;
