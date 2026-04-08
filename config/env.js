const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const env = {
  port: Number(process.env.PORT || 8080),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  deepgramApiKey: process.env.DEEPGRAM_API_KEY || '',
  deepgramProjectId: process.env.DEEPGRAM_PROJECT_ID || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  xaiManagementApiKey: process.env.XAI_MANAGEMENT_API_KEY || '',
  xaiTeamId: process.env.XAI_TEAM_ID || ''
};

module.exports = env;
