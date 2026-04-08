const { fetchDeepgramBalance, fetchDeepgramModels, transcribeAudio } = require('../services/deepgramService');

async function getDeepgramModels(req, res) {
  try {
    const models = await fetchDeepgramModels();
    res.json({ models });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function transcribe(req, res) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Missing audio file. Upload it with field name "audio".' });
    }

    const { model, language } = req.body || {};
    const result = await transcribeAudio({
      audioBuffer: file.buffer,
      mimeType: file.mimetype,
      model,
      language
    });

    return res.json({
      transcript: result.transcript,
      model: model || 'nova-3-general',
      language: language || 'en-US'
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

async function getDeepgramBalance(req, res) {
  try {
    const result = await fetchDeepgramBalance();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      provider: 'deepgram',
      error: error.message
    });
  }
}

module.exports = {
  getDeepgramBalance,
  getDeepgramModels,
  transcribe
};
