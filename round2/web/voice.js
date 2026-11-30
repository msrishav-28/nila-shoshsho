const copy = {
  en: {
    language: 'Language', title: 'Get ready for market',
    intro: 'Say what you’re selling. Get a short checklist before you dispatch.',
    prompt: 'What crop are you selling?', example: 'Try saying “I want to sell onions.”',
    help: 'Say one crop at a time: paddy, onions, or tomatoes.',
    start: 'Start recording', stop: 'Stop and get checklist', read: 'Read checklist aloud',
    waiting: 'Waiting for microphone permission…', recording: 'Listening. Speak now.',
    working: 'Preparing your checklist…', heard: 'Heard',
    retry: 'Say one supported crop clearly and try again.',
    unavailable: 'Use a browser with microphone support and open this page through HTTPS or localhost.',
    denied: 'Could not start the microphone. Check permissions and try again.',
    failed: 'Could not process this recording. Try again.',
  },
  hi: {
    language: 'भाषा', title: 'मंडी जाने की तैयारी',
    intro: 'बताएँ कि आप क्या बेच रहे हैं। माल भेजने से पहले छोटी सी सूची पाएँ।',
    prompt: 'आप कौन सी फसल बेच रहे हैं?', example: 'ऐसे बोलें “मुझे प्याज़ बेचना है।”',
    help: 'एक बार में एक फसल बोलें: धान, प्याज़ या टमाटर।',
    start: 'रिकॉर्डिंग शुरू करें', stop: 'रिकॉर्डिंग रोकें और सूची पाएँ', read: 'सूची सुनें',
    waiting: 'माइक्रोफ़ोन की अनुमति का इंतज़ार है…', recording: 'सुन रहे हैं। अब बोलें।',
    working: 'आपकी सूची तैयार हो रही है…', heard: 'सुनाई दिया',
    retry: 'दी गई फसलों में से एक का नाम साफ़ बोलकर फिर कोशिश करें।',
    unavailable: 'माइक्रोफ़ोन वाले ब्राउज़र में यह पेज HTTPS या localhost पर खोलें।',
    denied: 'माइक्रोफ़ोन चालू नहीं हुआ। अनुमति जाँचें और फिर कोशिश करें।',
    failed: 'रिकॉर्डिंग सुनी नहीं जा सकी। फिर कोशिश करें।',
  },
};

const element = id => document.getElementById(id);
const language = element('language');
const record = element('record');
const read = element('read');
const status = element('status');
const result = element('result');
const messages = () => copy[language.value];
let recorder;
let lastAnswer;

function showLanguage() {
  const labels = messages();
  document.documentElement.lang = language.value;
  for (const [id, key] of Object.entries({
    'language-label': 'language', title: 'title', intro: 'intro', prompt: 'prompt',
    example: 'example', help: 'help', record: 'start', read: 'read',
  })) element(id).textContent = labels[key];
  globalThis.speechSynthesis?.cancel();
  result.hidden = true;
  lastAnswer = null;
  status.textContent = '';
}

function showAnswer(answer) {
  if (!answer.crop || !answer.steps.length) {
    status.textContent = answer.transcript
      ? `${messages().heard} “${answer.transcript}”. ${messages().retry}`
      : messages().retry;
    return;
  }
  lastAnswer = answer;
  element('transcript').textContent = `${messages().heard} “${answer.transcript}”`;
  element('crop').textContent = answer.crop;
  element('steps').replaceChildren(...answer.steps.map(step => {
    const item = document.createElement('li');
    item.textContent = step;
    return item;
  }));
  status.textContent = '';
  result.hidden = false;
  read.hidden = !globalThis.speechSynthesis;
  element('crop').focus();
}

async function sendRecording(chunks, mimeType) {
  record.disabled = true;
  record.setAttribute('aria-pressed', 'false');
  record.textContent = messages().start;
  status.textContent = messages().working;
  try {
    const response = await fetch(`/ask?lang=${encodeURIComponent(language.value)}`, {
      method: 'POST', body: new Blob(chunks, {type: mimeType}),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error('Recording rejected');
    showAnswer(await response.json());
  } catch {
    status.textContent = messages().failed;
  } finally {
    record.disabled = false;
    language.disabled = false;
  }
}

record.addEventListener('click', async () => {
  if (recorder?.state === 'recording') {
    record.disabled = true;
    recorder.stop();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) {
    status.textContent = messages().unavailable;
    return;
  }
  result.hidden = true;
  globalThis.speechSynthesis?.cancel();
  record.disabled = true;
  language.disabled = true;
  status.textContent = messages().waiting;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio: true});
    recorder = new MediaRecorder(stream);
    const current = recorder;
    const chunks = [];
    const timer = setTimeout(() => {
      if (current.state === 'recording') {
        record.disabled = true;
        current.stop();
      }
    }, 10000);
    current.addEventListener('dataavailable', event => chunks.push(event.data));
    current.addEventListener('stop', () => {
      clearTimeout(timer);
      stream.getTracks().forEach(track => track.stop());
      void sendRecording(chunks, current.mimeType);
    }, {once: true});
    current.start();
    record.textContent = messages().stop;
    record.setAttribute('aria-pressed', 'true');
    status.textContent = messages().recording;
    record.disabled = false;
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    record.disabled = false;
    language.disabled = false;
    status.textContent = messages().denied;
  }
});

read.addEventListener('click', () => {
  if (!lastAnswer || !globalThis.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(lastAnswer.steps.join(' '));
  utterance.lang = language.value === 'hi' ? 'hi-IN' : 'en-IN';
  globalThis.speechSynthesis.cancel();
  globalThis.speechSynthesis.speak(utterance);
});

language.addEventListener('change', showLanguage);
