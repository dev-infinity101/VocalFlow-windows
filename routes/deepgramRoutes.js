const express = require('express');
const multer = require('multer');
const { getDeepgramBalance, getDeepgramModels, transcribe } = require('../controllers/deepgramController');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024
  }
});

router.get('/models', getDeepgramModels);
router.post('/transcribe', upload.single('audio'), transcribe);
router.get('/balance', getDeepgramBalance);

module.exports = router;
