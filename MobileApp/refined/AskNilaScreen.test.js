import React, {useState} from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {AskNilaScreen} from './AskNilaScreen';
import {playVoice, recordVoice} from './device';
import {request} from './data';

jest.mock('./device', () => ({
  appendFile: jest.fn(),
  playVoice: jest.fn(),
  recordVoice: jest.fn(),
}));
jest.mock('./data', () => ({
  message: error => error.message,
  request: jest.fn(),
}));
jest.mock('./accountPreferences', () => ({
  readVoicePreference: async () => '',
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key, {defaultValue} = {}) => defaultValue || _key,
    i18n: {language: 'en'},
  }),
}));
jest.mock('./ui', () =>
  Object.fromEntries(
    [
      'Button',
      'Card',
      'Columns',
      'Field',
      'Icon',
      'MarkdownText',
      'Notice',
      'Row',
      'Screen',
      'Select',
      'Stack',
      'Text',
    ].map(name => [name, name]),
  ),
);

function Draft({offline = false, farm, params}) {
  const [voiceDraft, setVoiceDraft] = useState('');
  return (
    <AskNilaScreen
      voiceDraft={voiceDraft}
      setVoiceDraft={setVoiceDraft}
      offline={offline}
      farm={farm}
      params={params}
    />
  );
}

function button(app, label) {
  return app.root
    .findAllByType('Button')
    .find(node => node.props.label === label);
}

async function press(app, label) {
  await act(async () => button(app, label).props.onPress());
}

test('transcribes into an editable review and sends only on the explicit action', async () => {
  const cleanup = jest.fn();
  recordVoice.mockResolvedValue({
    stop: async () => ({cleanup}),
    cancel: jest.fn().mockResolvedValue(null),
  });
  request.mockImplementation(async (_client, path) =>
    path === '/voice/stt'
      ? {transcript: 'What is the mandi price?'}
      : {answer: 'Choose a crop and market.'},
  );
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft />);
  });
  try {
    await press(app, 'Speak');
    await press(app, 'Stop recording');
    expect(cleanup).toHaveBeenCalledTimes(1);
    const upload = request.mock.calls[0][2].body;
    expect(upload.getAll('lang')).toEqual(['auto']);
    expect(upload.getAll('mode')).toEqual(['codemix']);
    expect(request.mock.calls.map(([, path]) => path)).toEqual(['/voice/stt']);
    expect(button(app, 'Send question')).toBeDefined();
    await press(app, 'Edit words');
    const field = app.root.findByType('Field');
    expect(field.props.value).toBe('What is the mandi price?');
    await act(async () =>
      field.props.onChangeText('What is the price of wheat?'),
    );
    await press(app, 'Send question');
    expect(request).toHaveBeenLastCalledWith(
      'advice',
      '/chatbot/ask',
      expect.objectContaining({
        body: {
          question: 'What is the price of wheat?',
          lang: 'en',
          has_image: false,
        },
      }),
    );
    expect(JSON.stringify(app.toJSON())).toContain('Choose a crop and market.');
  } finally {
    await act(async () => app?.unmount());
  }
});

test('retains the typed draft when Send is pressed offline', async () => {
  request.mockClear();
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft offline />);
  });
  try {
    await press(app, 'Type');
    await act(async () =>
      app.root
        .findByType('Field')
        .props.onChangeText('How should I store rice?'),
    );
    await press(app, 'Send question');
    expect(request).not.toHaveBeenCalled();
    expect(JSON.stringify(app.toJSON())).toContain('How should I store rice?');
    await press(app, 'Edit question');
    expect(app.root.findByType('Field').props.value).toBe(
      'How should I store rice?',
    );
  } finally {
    await act(async () => app?.unmount());
  }
});

test('identifies unavailable live feeds and preserves the question for editing', async () => {
  request.mockRejectedValueOnce(
    Object.assign(new Error('Live data for this question is unavailable'), {
      code: 'live_data_unavailable',
      body: {unavailable: ['weather', 'market_prices']},
    }),
  );
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft />);
  });
  try {
    await press(app, 'Type');
    const question = 'What is the weather and mandi price?';
    await act(async () =>
      app.root.findByType('Field').props.onChangeText(question),
    );
    await press(app, 'Send question');
    const display = JSON.stringify(app.toJSON());
    expect(display).toContain('Live data is unavailable');
    expect(display).toContain('mandi prices, weather');
    expect(display).toContain(question);
    await press(app, 'Edit question');
    expect(app.root.findByType('Field').props.value).toBe(question);
  } finally {
    await act(async () => app?.unmount());
  }
});

test('sends the answer and chosen language to speech playback', async () => {
  request
    .mockResolvedValueOnce({answer: 'Keep harvested grain dry.'})
    .mockResolvedValueOnce({audio_base64: 'fixture-audio'});
  const stop = jest.fn();
  playVoice.mockResolvedValueOnce(stop);
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft />);
  });
  try {
    await press(app, 'Type');
    await act(async () => app.root.findByType('Select').props.onChange('hi'));
    await act(async () =>
      app.root
        .findByType('Field')
        .props.onChangeText('How should I store rice?'),
    );
    await press(app, 'Send question');
    await act(async () => app.root.findByType('Select').props.onChange('ta'));
    await press(app, 'Read aloud');
    expect(request).toHaveBeenLastCalledWith('advice', '/voice/tts', {
      method: 'POST',
      body: {text: 'Keep harvested grain dry.', lang: 'hi'},
    });
    expect(playVoice).toHaveBeenCalledWith(
      'fixture-audio',
      expect.any(Function),
    );
    await press(app, 'Stop reading');
    expect(stop).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => app?.unmount());
  }
});

test('opens a tool follow-up ready to review without submitting it automatically', async () => {
  request.mockClear();
  request.mockResolvedValueOnce({answer: 'Keep the rice dry.'});
  const context = {topic: 'storage', crop: 'Rice'};
  const question = 'How should I store this crop?';
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft params={{question, context}} />);
  });
  try {
    expect(app.root.findByType('Field').props.value).toBe(question);
    expect(request).not.toHaveBeenCalled();
    await press(app, 'Send question');
    expect(request).toHaveBeenCalledWith(
      'advice',
      '/chatbot/ask',
      expect.objectContaining({
        body: expect.objectContaining({question, context}),
      }),
    );
  } finally {
    await act(async () => app?.unmount());
  }
});

test('renders markdown answers and strips symbols before voice read-aloud', async () => {
  request
    .mockResolvedValueOnce({
      answer:
        '## Wheat Tips\n* **Irrigate** -> Keep soil moist -- avoid flooding...',
    })
    .mockResolvedValueOnce({audio_base64: 'fixture-audio'});
  playVoice.mockResolvedValueOnce(jest.fn());
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft />);
  });
  try {
    await press(app, 'Type');
    await act(async () =>
      app.root.findByType('Field').props.onChangeText('How do I water wheat?'),
    );
    await press(app, 'Send question');
    expect(app.root.findByType('MarkdownText').props.children).toContain(
      '## Wheat Tips',
    );
    await press(app, 'Read aloud');
    expect(request).toHaveBeenLastCalledWith('advice', '/voice/tts', {
      method: 'POST',
      body: {
        text: 'Wheat Tips. Irrigate, Keep soil moist, avoid flooding.',
        lang: 'en',
      },
    });
  } finally {
    await act(async () => app?.unmount());
  }
});

test('sends active plot context and recent conversation turns on follow-up questions', async () => {
  request
    .mockResolvedValueOnce({answer: 'Irrigate lightly in the morning.'})
    .mockResolvedValueOnce({answer: 'Apply urea after light irrigation.'});
  const farm = {
    crop: 'Paddy',
    areaAcres: 2.5,
    sowingDate: '2026-07-10',
    location: {lat: 22.57, lon: 88.36},
  };
  let app;
  await act(async () => {
    app = ReactTestRenderer.create(<Draft farm={farm} />);
  });
  try {
    await press(app, 'Type');
    await act(async () =>
      app.root
        .findByType('Field')
        .props.onChangeText('Should I water my crop?'),
    );
    await press(app, 'Send question');
    expect(request).toHaveBeenLastCalledWith(
      'advice',
      '/chatbot/ask',
      expect.objectContaining({
        body: {
          question: 'Should I water my crop?',
          lang: 'en',
          has_image: false,
          plot: {
            crop: 'Paddy',
            area_acres: 2.5,
            sowing_date: '2026-07-10',
            lat: 22.57,
            lon: 88.36,
          },
        },
      }),
    );

    await act(async () =>
      app.root
        .findByType('Field')
        .props.onChangeText('What fertilizer after that?'),
    );
    await press(app, 'Send question');
    expect(request).toHaveBeenLastCalledWith(
      'advice',
      '/chatbot/ask',
      expect.objectContaining({
        body: {
          question: 'What fertilizer after that?',
          lang: 'en',
          has_image: false,
          plot: {
            crop: 'Paddy',
            area_acres: 2.5,
            sowing_date: '2026-07-10',
            lat: 22.57,
            lon: 88.36,
          },
          history: [
            {
              question: 'Should I water my crop?',
              answer: 'Irrigate lightly in the morning.',
            },
          ],
        },
      }),
    );
  } finally {
    await act(async () => app?.unmount());
  }
});
