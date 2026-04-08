const codeMixStyles = new Set([
  'Hinglish',
  'Tanglish',
  'Benglish',
  'Kanglish',
  'Tenglish',
  'Minglish',
  'Punglish',
  'Spanglish',
  'Franglais',
  'Portunol',
  'Chinglish',
  'Japlish',
  'Konglish',
  'Arabizi',
  'Sheng',
  'Camfranglais'
]);

function groupDeepgramStreamingModels(sttEntries = []) {
  const displayNames = new Map();
  const languageMap = new Map();
  const streamingSupport = new Map();

  for (const model of sttEntries) {
    const canonical = model.canonical_name;
    if (!canonical) {
      continue;
    }

    const isStreaming = Boolean(model.streaming);
    streamingSupport.set(canonical, (streamingSupport.get(canonical) || false) || isStreaming);

    if (!displayNames.has(canonical) && model.name) {
      displayNames.set(canonical, model.name);
    }

    const seenLanguages = languageMap.get(canonical) || new Set();
    for (const language of model.languages || []) {
      seenLanguages.add(language);
    }
    languageMap.set(canonical, seenLanguages);
  }

  return Array.from(streamingSupport.entries())
    .filter(([, supportsStreaming]) => supportsStreaming)
    .map(([canonicalName]) => {
      const languages = Array.from(languageMap.get(canonicalName) || []).sort();
      if (canonicalName.startsWith('nova-2') || canonicalName.startsWith('nova-3')) {
        languages.push('multi');
      }

      return {
        canonicalName,
        displayName: displayNames.get(canonicalName) || canonicalName,
        languages
      };
    })
    .sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));
}

function buildGroqInstructionSteps(options = {}) {
  const steps = [];
  let index = 1;

  if (options.codeMix) {
    steps.push(
      `${index}. The input is in ${options.codeMix}. Transliterate non-Roman script to Roman script, keep English words unchanged, and preserve meaning.`
    );
    index += 1;
  }

  if (options.fixSpelling) {
    steps.push(`${index}. Fix spelling mistakes only. Do not change meaning.`);
    index += 1;
  }

  if (options.fixGrammar) {
    steps.push(`${index}. Fix grammar mistakes only. Do not add new content.`);
    index += 1;
  }

  if (options.targetLanguage) {
    if (codeMixStyles.has(options.targetLanguage)) {
      steps.push(
        `${index}. Rewrite the text in ${options.targetLanguage} style while preserving mixed-language intent and wording.`
      );
    } else {
      steps.push(`${index}. Translate the entire text into ${options.targetLanguage}.`);
    }
  }

  return steps;
}

function getDeepgramTranscript(payload = {}) {
  return (
    payload?.results?.channels?.[0]?.alternatives?.[0]?.transcript ||
    payload?.channel?.alternatives?.[0]?.transcript ||
    ''
  );
}

function centsToUsd(cents) {
  if (typeof cents !== 'number' || Number.isNaN(cents)) {
    return null;
  }

  return Number((cents / 100).toFixed(2));
}

function formatUsd(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return 'N/A';
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

module.exports = {
  buildGroqInstructionSteps,
  centsToUsd,
  codeMixStyles,
  formatUsd,
  getDeepgramTranscript,
  groupDeepgramStreamingModels
};
