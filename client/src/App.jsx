import { useEffect, useMemo, useRef, useState } from 'react';
import { apiGet, apiPost, apiPostForm } from './api';

const codeMixOptions = [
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
];

const targetLanguages = [
  'English',
  'Hindi',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Japanese',
  'Korean',
  'Arabic',
  'Bengali',
  'Tamil',
  'Telugu',
  'Kannada',
  'Marathi',
  'Punjabi',
  'Russian',
  'Chinese (Simplified)',
  'Italian',
  'Dutch',
  'Swahili',
  ...codeMixOptions
];

export default function App() {
  const [models, setModels] = useState([]);
  const [groqModels, setGroqModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('nova-3-general');
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [selectedGroqModel, setSelectedGroqModel] = useState('');

  const [fixSpelling, setFixSpelling] = useState(false);
  const [fixGrammar, setFixGrammar] = useState(false);
  const [enableCodeMix, setEnableCodeMix] = useState(false);
  const [selectedCodeMix, setSelectedCodeMix] = useState('Hinglish');
  const [enableTargetLanguage, setEnableTargetLanguage] = useState(false);
  const [selectedTargetLanguage, setSelectedTargetLanguage] = useState('English');

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Ready');
  const [rawTranscript, setRawTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [dashboardText, setDashboardText] = useState('');

  const [deepgramBalance, setDeepgramBalance] = useState('...');
  const [grokBalance, setGrokBalance] = useState('...');
  const [grokBalanceNote, setGrokBalanceNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const outputRef = useRef(null);

  const availableLanguages = useMemo(() => {
    const selected = models.find((item) => item.canonicalName === selectedModel);
    return selected?.languages?.length ? selected.languages : ['en-US'];
  }, [models, selectedModel]);

  const options = useMemo(
    () => ({
      fixSpelling,
      fixGrammar,
      codeMix: enableCodeMix ? selectedCodeMix : null,
      targetLanguage: enableTargetLanguage ? selectedTargetLanguage : null
    }),
    [enableCodeMix, enableTargetLanguage, fixGrammar, fixSpelling, selectedCodeMix, selectedTargetLanguage]
  );

  useEffect(() => {
    initializeDashboard();
  }, []);

  useEffect(() => {
    if (!availableLanguages.includes(selectedLanguage)) {
      setSelectedLanguage(availableLanguages[0]);
    }
  }, [availableLanguages, selectedLanguage]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return;
      }

      if (event.code === 'Space' && !event.repeat) {
        event.preventDefault();
        startRecording();
      }
    };

    const handleKeyUp = (event) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        stopRecording();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isRecording]);

  async function initializeDashboard() {
    setErrorMessage('');
    await Promise.all([fetchDeepgramModels(), fetchGroqModels(), refreshBalances()]);
  }

  async function fetchDeepgramModels() {
    try {
      const payload = await apiGet('/deepgram/models');
      setModels(payload.models || []);

      if (payload.models?.length && !payload.models.some((item) => item.canonicalName === selectedModel)) {
        setSelectedModel(payload.models[0].canonicalName);
      }
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  async function fetchGroqModels() {
    try {
      const payload = await apiGet('/groq/models');
      setGroqModels(payload.models || []);
      if ((payload.models || []).length && !selectedGroqModel) {
        setSelectedGroqModel(payload.models[0].id);
      }
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  async function refreshBalances() {
    await Promise.all([refreshDeepgramBalance(), refreshGrokBalance()]);
  }

  async function refreshDeepgramBalance() {
    try {
      const payload = await apiGet('/deepgram-balance');
      const firstSummary = payload?.summary?.[0] || payload?.balances?.[0];
      if (firstSummary) {
        setDeepgramBalance(
          `${Number(firstSummary.amount).toLocaleString(undefined, { maximumFractionDigits: 4 })} ${String(
            firstSummary.units || ''
          ).toUpperCase()}`
        );
      } else {
        setDeepgramBalance('No balance rows returned');
      }
    } catch (error) {
      setDeepgramBalance('Unavailable');
      setErrorMessage(error.message);
    }
  }

  async function refreshGrokBalance() {
    try {
      const payload = await apiGet('/grok-balance');
      setGrokBalance(payload.balanceDisplay || '$0.00');
      setGrokBalanceNote(payload.message || '');
    } catch (error) {
      setGrokBalance('Unavailable');
      setErrorMessage(error.message);
    }
  }

  async function startRecording() {
    if (isRecording || isProcessing) {
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setErrorMessage('MediaRecorder is not available in this browser.');
      return;
    }

    try {
      setErrorMessage('');
      setStatusMessage('Requesting microphone access...');

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType: preferredType });

      chunksRef.current = [];
      streamRef.current = stream;
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = handleRecordingStop;
      recorder.start(200);

      setIsRecording(true);
      setStatusMessage('Recording... release button/space to transcribe');
    } catch (error) {
      setStatusMessage('Ready');
      setErrorMessage(`Microphone unavailable: ${error.message}`);
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (!isRecording || !recorder) {
      return;
    }

    setIsRecording(false);
    setStatusMessage('Transcribing...');
    recorder.stop();
    recorderRef.current = null;
  }

  async function handleRecordingStop() {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    const mimeType = chunksRef.current[0]?.type || 'audio/webm';
    const blob = new Blob(chunksRef.current, { type: mimeType });

    if (blob.size === 0) {
      setStatusMessage('Ready');
      setErrorMessage('No audio captured. Please try again.');
      return;
    }

    try {
      setIsProcessing(true);
      const formData = new FormData();
      const extension = mimeType.includes('wav') ? 'wav' : 'webm';
      formData.append('audio', blob, `clip.${extension}`);
      formData.append('model', selectedModel);
      formData.append('language', selectedLanguage);

      const transcribeResponse = await apiPostForm('/deepgram/transcribe', formData);
      const transcript = transcribeResponse.transcript || '';
      setRawTranscript(transcript);

      let output = transcript;
      const hasProcessing = Boolean(
        options.codeMix || options.fixSpelling || options.fixGrammar || options.targetLanguage
      );

      if (hasProcessing && selectedGroqModel && transcript.trim()) {
        const processResponse = await apiPost('/groq/process', {
          text: transcript,
          model: selectedGroqModel,
          options
        });
        output = processResponse.result || transcript;
      }

      setFinalTranscript(output);
      injectIntoOutput(output);
      setStatusMessage('Ready');
    } catch (error) {
      setErrorMessage(error.message);
      setStatusMessage('Ready');
    } finally {
      setIsProcessing(false);
    }
  }

  function injectIntoOutput(text) {
    if (!text) {
      return;
    }

    const element = outputRef.current;
    if (!element) {
      setDashboardText((current) => (current ? `${current} ${text}` : text));
      return;
    }

    const start = element.selectionStart ?? dashboardText.length;
    const end = element.selectionEnd ?? dashboardText.length;
    const nextValue = `${dashboardText.slice(0, start)}${text}${dashboardText.slice(end)}`;

    setDashboardText(nextValue);
    requestAnimationFrame(() => {
      element.focus();
      const cursor = start + text.length;
      element.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>VocalFlow (Windows Port)</h1>
          <p>
            Hold the record button or hold <strong>Space</strong>, speak, then release to transcribe.
          </p>
        </div>
        <button className="secondary" onClick={refreshBalances}>
          Refresh Balances
        </button>
      </header>

      <section className="grid">
        <article className="card">
          <h2>Account Balances</h2>
          <div className="balance-row">
            <span>Deepgram</span>
            <strong>{deepgramBalance}</strong>
          </div>
          <div className="balance-row">
            <span>Grok</span>
            <strong>{grokBalance}</strong>
          </div>
          {grokBalanceNote ? <p className="muted">{grokBalanceNote}</p> : null}
        </article>

        <article className="card">
          <h2>Dictation Config</h2>
          <label>
            Deepgram model
            <select value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)}>
              {models.map((item) => (
                <option key={item.canonicalName} value={item.canonicalName}>
                  {item.canonicalName}
                </option>
              ))}
            </select>
          </label>

          <label>
            Language
            <select value={selectedLanguage} onChange={(event) => setSelectedLanguage(event.target.value)}>
              {availableLanguages.map((language) => (
                <option key={language} value={language}>
                  {language === 'multi' ? 'multi (code-switch)' : language}
                </option>
              ))}
            </select>
          </label>

          <label>
            Groq model
            <select value={selectedGroqModel} onChange={(event) => setSelectedGroqModel(event.target.value)}>
              {!groqModels.length ? <option value="">No model available</option> : null}
              {groqModels.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.displayName}
                </option>
              ))}
            </select>
          </label>

          <div className="switches">
            <label>
              <input type="checkbox" checked={fixSpelling} onChange={(event) => setFixSpelling(event.target.checked)} />
              Spelling correction
            </label>
            <label>
              <input type="checkbox" checked={fixGrammar} onChange={(event) => setFixGrammar(event.target.checked)} />
              Grammar correction
            </label>
            <label>
              <input type="checkbox" checked={enableCodeMix} onChange={(event) => setEnableCodeMix(event.target.checked)} />
              Code-mix transliteration
            </label>
            {enableCodeMix ? (
              <select value={selectedCodeMix} onChange={(event) => setSelectedCodeMix(event.target.value)}>
                {codeMixOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            ) : null}
            <label>
              <input
                type="checkbox"
                checked={enableTargetLanguage}
                onChange={(event) => setEnableTargetLanguage(event.target.checked)}
              />
              Convert to language
            </label>
            {enableTargetLanguage ? (
              <select value={selectedTargetLanguage} onChange={(event) => setSelectedTargetLanguage(event.target.value)}>
                {targetLanguages.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </article>
      </section>

      <section className="card recorder">
        <h2>Hold-To-Record</h2>
        <button
          className={`record-btn ${isRecording ? 'active' : ''}`}
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onMouseLeave={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
        >
          {isRecording ? 'Recording...' : 'Hold to Record'}
        </button>
        <p className="muted">{statusMessage}</p>
        {errorMessage ? <p className="error">{errorMessage}</p> : null}

        <div className="transcripts">
          <label>
            Raw transcript
            <textarea value={rawTranscript} readOnly rows={3} />
          </label>
          <label>
            Final transcript
            <textarea value={finalTranscript} readOnly rows={3} />
          </label>
        </div>

        <label>
          Dashboard text target (in-app text injection)
          <textarea
            ref={outputRef}
            value={dashboardText}
            onChange={(event) => setDashboardText(event.target.value)}
            placeholder="Transcript output appears here at cursor position."
            rows={5}
          />
        </label>
      </section>
    </main>
  );
}
