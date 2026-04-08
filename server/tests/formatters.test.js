const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildGroqInstructionSteps,
  getDeepgramTranscript,
  groupDeepgramStreamingModels
} = require('../../services/formatters');

test('groupDeepgramStreamingModels keeps only streaming and adds multi for nova families', () => {
  const output = groupDeepgramStreamingModels([
    {
      canonical_name: 'nova-3-general',
      name: 'Nova 3',
      streaming: true,
      languages: ['en-US']
    },
    {
      canonical_name: 'whisper-large',
      name: 'Whisper',
      streaming: false,
      languages: ['en']
    }
  ]);

  assert.equal(output.length, 1);
  assert.equal(output[0].canonicalName, 'nova-3-general');
  assert.ok(output[0].languages.includes('multi'));
});

test('buildGroqInstructionSteps creates ordered steps', () => {
  const steps = buildGroqInstructionSteps({
    fixSpelling: true,
    fixGrammar: true,
    targetLanguage: 'French'
  });

  assert.equal(steps.length, 3);
  assert.match(steps[0], /^1\./);
  assert.match(steps[1], /^2\./);
  assert.match(steps[2], /^3\./);
});

test('getDeepgramTranscript handles websocket and prerecord response shapes', () => {
  const prerecord = {
    results: {
      channels: [
        {
          alternatives: [{ transcript: 'hello world' }]
        }
      ]
    }
  };

  const websocket = {
    channel: {
      alternatives: [{ transcript: 'live result' }]
    }
  };

  assert.equal(getDeepgramTranscript(prerecord), 'hello world');
  assert.equal(getDeepgramTranscript(websocket), 'live result');
});
