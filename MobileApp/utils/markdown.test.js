import {cleanSpeechText} from './markdown';

test('strips markdown headings, emphasis, bullets, arrows, and repeated symbols for speech', () => {
  const raw = [
    '## Rice Care',
    '* **Step 1:** Sow seeds -> Water lightly -- do not flood.',
    '- Keep grain dry...',
    'Check [PM-KISAN](https://pmkisan.gov.in) for details.',
    '---',
  ].join('\n');

  expect(cleanSpeechText(raw)).toBe(
    'Rice Care. Step 1: Sow seeds, Water lightly, do not flood. Keep grain dry. Check PM-KISAN for details.',
  );
});

test('preserves decimal numbers, currency, normal commas, and Hindi punctuation', () => {
  const raw = 'धान की कीमत Rs. 2,450.50 है।\n* हल्की सिंचाई करें -> जलभराव न होने दें।';
  expect(cleanSpeechText(raw)).toBe(
    'धान की कीमत Rs. 2,450.50 है। हल्की सिंचाई करें, जलभराव न होने दें।',
  );
});

test('returns empty string for symbol-only input', () => {
  expect(cleanSpeechText('*** --- ### -> ...')).toBe('');
});
