const env = require('../config/env');
const { getDeepgramTranscript, groupDeepgramStreamingModels } = require('./formatters');

const DEEPGRAM_BASE = 'https://api.deepgram.com/v1';

function requireDeepgramKey() {
  if (!env.deepgramApiKey) {
    throw new Error('DEEPGRAM_API_KEY is not set. Add it to your .env file.');
  }

  return env.deepgramApiKey;
}

async function deepgramFetch(path, options = {}) {
  const apiKey = requireDeepgramKey();
  const response = await fetch(`${DEEPGRAM_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Token ${apiKey}`,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Deepgram request failed (${response.status}): ${message}`);
  }

  return response;
}

async function fetchDeepgramModels() {
  const response = await deepgramFetch('/models');
  const payload = await response.json();
  return groupDeepgramStreamingModels(payload.stt || []);
}

async function transcribeAudio({ audioBuffer, mimeType, model, language }) {
  const query = new URLSearchParams({
    model: model || 'nova-3-general',
    language: language || 'en-US',
    punctuate: 'true',
    smart_format: 'true'
  });

  const response = await deepgramFetch(`/listen?${query.toString()}`, {
    method: 'POST',
    headers: {
      'Content-Type': mimeType || 'audio/webm'
    },
    body: audioBuffer
  });

  const payload = await response.json();
  return {
    transcript: getDeepgramTranscript(payload),
    raw: payload
  };
}

async function findDefaultProjectId() {
  const response = await deepgramFetch('/projects');
  const payload = await response.json();
  const firstProject = payload?.projects?.[0];

  if (!firstProject?.project_id) {
    throw new Error('No Deepgram project found for this API key.');
  }

  return firstProject.project_id;
}

function normalizeDeepgramBalanceEntries(entries = []) {
  return entries.map((entry) => ({
    amount: Number(entry.amount || entry.balance || 0),
    units: entry.units || entry.currency || 'usd',
    type: entry.type || 'credit'
  }));
}

function summarizeBalances(entries = []) {
  const totals = new Map();

  for (const entry of entries) {
    const unit = String(entry.units || 'usd').toLowerCase();
    const current = totals.get(unit) || 0;
    totals.set(unit, Number((current + entry.amount).toFixed(6)));
  }

  return Array.from(totals.entries()).map(([units, amount]) => ({ units, amount }));
}

async function fetchDeepgramBalance() {
  const projectId = env.deepgramProjectId || (await findDefaultProjectId());
  const response = await deepgramFetch(`/projects/${projectId}/balances`);
  const payload = await response.json();
  const balances = normalizeDeepgramBalanceEntries(payload.balances || payload.data || []);

  return {
    provider: 'deepgram',
    projectId,
    balances,
    summary: summarizeBalances(balances),
    raw: payload
  };
}

module.exports = {
  fetchDeepgramBalance,
  fetchDeepgramModels,
  transcribeAudio
};
