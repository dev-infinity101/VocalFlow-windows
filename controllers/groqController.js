const { fetchGrokBalance, fetchGroqModels, processText } = require('../services/groqService');

async function getGroqModels(req, res) {
  try {
    const models = await fetchGroqModels();
    res.json({ models });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function processGroqText(req, res) {
  try {
    const { text, model, options } = req.body || {};

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Body must include non-empty "text".' });
    }

    const result = await processText({ text, model, options: options || {} });
    return res.json({ result });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

async function getGrokBalance(req, res) {
  const result = await fetchGrokBalance();
  res.json(result);
}

module.exports = {
  getGrokBalance,
  getGroqModels,
  processGroqText
};
