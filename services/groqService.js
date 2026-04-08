const env = require('../config/env');
const { buildGroqInstructionSteps, centsToUsd, formatUsd } = require('./formatters');

const GROQ_BASE = 'https://api.groq.com/openai/v1';
const XAI_MANAGEMENT_BASE = 'https://management-api.x.ai';

function requireGroqKey() {
  if (!env.groqApiKey) {
    throw new Error('GROQ_API_KEY is not set. Add it to your .env file.');
  }

  return env.groqApiKey;
}

async function groqFetch(path, options = {}) {
  const apiKey = requireGroqKey();
  const response = await fetch(`${GROQ_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Groq request failed (${response.status}): ${message}`);
  }

  return response;
}

async function fetchGroqModels() {
  if (!env.groqApiKey) {
    return [];
  }

  const response = await groqFetch('/models', { method: 'GET' });
  const payload = await response.json();

  return (payload.data || [])
    .filter((model) => model.object === 'model')
    .map((model) => ({ id: model.id, displayName: model.id }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function hasAnyProcessingStep(options = {}) {
  return Boolean(options.codeMix || options.fixSpelling || options.fixGrammar || options.targetLanguage);
}

async function processText({ text, model, options = {} }) {
  if (!text || !text.trim()) {
    return text;
  }

  if (!hasAnyProcessingStep(options)) {
    return text;
  }

  if (!env.groqApiKey) {
    return text;
  }

  if (!model) {
    throw new Error('A Groq model must be selected before using post-processing.');
  }

  const steps = buildGroqInstructionSteps(options);
  const systemPrompt = [
    'Process the following text by applying these steps in order:',
    ...steps,
    'Return only the final processed text with no explanation.'
  ].join('\n');

  const response = await groqFetch('/chat/completions', {
    method: 'POST',
    body: JSON.stringify({
      model,
      temperature: 0,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text }
      ]
    })
  });

  const payload = await response.json();
  return payload?.choices?.[0]?.message?.content?.trim() || text;
}

function createMockGrokBalance(message) {
  return {
    provider: 'grok',
    mocked: true,
    amountUsd: 0,
    balanceDisplay: '$0.00',
    message,
    raw: { source: 'mock' }
  };
}

function extractUsdBalance(payload) {
  const total = payload?.total || payload?.balance || payload?.prepaid_balance || payload;

  if (typeof total === 'number') {
    return total;
  }

  if (typeof total?.amount === 'number') {
    return total.amount;
  }

  if (typeof total?.usd === 'number') {
    return total.usd;
  }

  if (typeof total?.usd_cents === 'number') {
    return centsToUsd(total.usd_cents);
  }

  if (typeof total?.cents === 'number') {
    return centsToUsd(total.cents);
  }

  return null;
}

async function fetchGrokBalance() {
  if (!env.xaiManagementApiKey || !env.xaiTeamId) {
    return createMockGrokBalance(
      'Using placeholder balance. Add XAI_MANAGEMENT_API_KEY and XAI_TEAM_ID for live balance lookup.'
    );
  }

  try {
    const response = await fetch(
      `${XAI_MANAGEMENT_BASE}/v1/billing/teams/${env.xaiTeamId}/prepaid/balance`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${env.xaiManagementApiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`xAI balance request failed (${response.status}): ${message}`);
    }

    const payload = await response.json();
    const amountUsd = extractUsdBalance(payload);

    return {
      provider: 'grok',
      mocked: false,
      amountUsd,
      balanceDisplay: amountUsd === null ? 'N/A' : formatUsd(amountUsd),
      message:
        amountUsd === null
          ? 'Received response but could not infer numeric balance.'
          : 'Live balance fetched from xAI Management API.',
      raw: payload
    };
  } catch (error) {
    return createMockGrokBalance(`Fallback mock used because live lookup failed: ${error.message}`);
  }
}

module.exports = {
  fetchGrokBalance,
  fetchGroqModels,
  processText
};
