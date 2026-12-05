import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  StyleSheet,
  View,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {theme} from '../theme.config';
import {adviceLang} from '../utils/lang';
import {speechParts} from '../utils/markdown';
import {readVoicePreference} from './accountPreferences';
import {appendFile, playVoice, recordVoice} from './device';
import {farmFromPlot} from './plots';
import {message, request} from './data';
import {callbackPilot} from './OperatorScreens';
import {
  Button,
  Card,
  Columns,
  Field,
  Icon,
  MarkdownText,
  Notice,
  Row,
  Screen,
  Select,
  Stack,
  Text,
} from './ui';

const languages = [
  {label: 'English', value: 'en'},
  {label: 'हिन्दी', value: 'hi'},
  {label: 'मराठी', value: 'mr'},
  {label: 'தமிழ்', value: 'ta'},
  {label: 'বাংলা', value: 'bn'},
  {label: 'ಕನ್ನಡ', value: 'kn'},
  {label: 'తెలుగు', value: 'te'},
  {label: 'മലയാളം', value: 'ml'},
];
const prompts = [
  [
    'promptCropTitle',
    'How do I care for this crop?',
    'promptCropDesc',
    'Start with your crop and what you see',
    'feather',
  ],
  [
    'promptPriceTitle',
    'What is the mandi price?',
    'promptPriceDesc',
    'Choose a crop and market',
    'trending-up',
  ],
  [
    'promptSchemeTitle',
    'Which schemes can I apply for?',
    'promptSchemeDesc',
    'Use your state and farm details',
    'layers',
  ],
];
const liveFeedLabels = {market_prices: 'mandi prices', weather: 'weather'};

function Answer({entry, lang}) {
  const {t} = useTranslation();
  const stopPlayback = useRef(null);
  const playback = useRef(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  useEffect(
    () => () => {
      playback.current?.abort();
      stopPlayback.current?.();
    },
    [],
  );
  async function toggle() {
    if (playback.current) {
      playback.current.abort();
      stopPlayback.current?.();
      stopPlayback.current = null;
      playback.current = null;
      setPlaying(false);
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    const {signal} = controller;
    playback.current = controller;
    const interrupted = new Promise(resolve =>
      signal.addEventListener('abort', resolve, {once: true}),
    );
    setBusy(true);
    setError('');
    try {
      const parts = speechParts(entry.answer);
      if (!parts.length) {
        throw new Error('Read-aloud is unavailable for this answer.');
      }
      for (const text of parts) {
        const data = await request('advice', '/voice/tts', {
          method: 'POST',
          signal,
          body: {text, lang},
        });
        if (signal.aborted) {
          return;
        }
        if (!data?.audio_base64) {
          throw new Error('Read-aloud is unavailable for this answer.');
        }
        let endPart;
        const finished = new Promise(resolve => {
          endPart = resolve;
        });
        const stop = await playVoice(data.audio_base64, endPart);
        if (signal.aborted) {
          stop();
          return;
        }
        stopPlayback.current = stop;
        setPlaying(true);
        setBusy(false);
        await Promise.race([finished, interrupted]);
        if (signal.aborted) {
          return;
        }
        stopPlayback.current = null;
      }
    } catch (failure) {
      if (!signal.aborted) {
        setError(message(failure));
      }
    } finally {
      if (playback.current === controller) {
        playback.current = null;
        if (!signal.aborted) {
          setPlaying(false);
          setBusy(false);
        }
      }
    }
  }
  return (
    <Card>
      <Text variant="section">
        {t('refined.askNila.yourQuestion', {defaultValue: 'Your question'})}
      </Text>
      <Text>{entry.question}</Text>
      <Text variant="section">
        {t('refined.askNila.nilaAnswer', {defaultValue: 'Nila’s answer'})}
      </Text>
      <MarkdownText>{entry.answer}</MarkdownText>
      {entry.sources.map((source, index) => {
        const title =
          typeof source === 'string' ? source : source?.source || source?.title;
        const link =
          typeof source?.url === 'string' && /^https?:\/\//i.test(source.url)
            ? source.url
            : null;
        return title ? (
          <Row
            key={`${title}-${index}`}
            title={title}
            description={source?.asOf}
            icon="external-link"
            onPress={
              link
                ? () =>
                    Linking.openURL(link).catch(() =>
                      setError('Could not open the source.'),
                    )
                : undefined
            }
          />
        ) : null;
      })}
      <Button
        label={
          playing
            ? t('refined.askNila.stopReading', {defaultValue: 'Stop reading'})
            : busy
            ? t('refined.askNila.preparingAudio', {
                defaultValue: 'Preparing audio…',
              })
            : t('refined.askNila.readAloud', {defaultValue: 'Read aloud'})
        }
        icon={playing ? 'square' : 'volume-2'}
        variant="ghost"
        disabled={busy}
        onPress={() => {
          toggle();
        }}
      />
      {error ? <Text tone="error">{error}</Text> : null}
    </Card>
  );
}

export function AskNilaScreen({
  params,
  back,
  go,
  user,
  farm,
  plotState,
  voiceDraft = '',
  setVoiceDraft,
  offline,
}) {
  const {t, i18n} = useTranslation();
  const [stage, setStage] = useState(
    voiceDraft || params?.question ? 'compose' : 'start',
  );
  const [lang, setLang] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [history, setHistory] = useState([]);
  const recorder = useRef(null);
  const work = useRef(0);
  const sending = useRef(null);
  const retryAt = useRef(0);
  const [toolDraft, setToolDraft] = useState(params?.question || '');
  const fromTool = Boolean(params?.question);
  const draft = fromTool ? toolDraft : voiceDraft;
  function editDraft(value) {
    if (fromTool) {
      setToolDraft(value);
    } else {
      setVoiceDraft(value);
    }
  }
  const speechLanguage = adviceLang(lang, i18n.resolvedLanguage, i18n.language);

  useEffect(() => {
    let active = true;
    readVoicePreference(user)
      .then(value => {
        if (active) {
          setLang(selected => selected ?? value);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const handle = AppState.addEventListener('change', state => {
      if (state === 'background' && recorder.current) {
        const current = recorder.current;
        recorder.current = null;
        work.current += 1;
        current.cancel().catch(() => {});
        setStage('compose');
        setBusy('');
        setError(
          'Recording stopped while the app was in the background. You can try again or type.',
        );
      }
    });
    return () => {
      handle.remove();
      work.current += 1;
      recorder.current?.cancel().catch(() => {});
      recorder.current = null;
      sending.current?.abort();
    };
  }, []);

  async function startRecording() {
    if (busy || recorder.current) {
      return;
    }
    if (offline) {
      setError(
        t('refined.askNila.connectionNeeded', {
          defaultValue:
            'Voice needs a connection. Type your question now and send it later.',
        }),
      );
      setStage('compose');
      return;
    }
    const attempt = ++work.current;
    setError('');
    setBusy(
      t('refined.askNila.startingMic', {defaultValue: 'Starting microphone…'}),
    );
    try {
      const current = await recordVoice();
      if (attempt !== work.current) {
        await current.cancel().catch(() => {});
        return;
      }
      recorder.current = current;
      setStage('listening');
    } catch (failure) {
      if (attempt === work.current) {
        setError(message(failure));
        setStage('compose');
      }
    } finally {
      if (attempt === work.current) {
        setBusy('');
      }
    }
  }

  async function stopRecording() {
    const current = recorder.current;
    if (!current || busy) {
      return;
    }
    recorder.current = null;
    const attempt = work.current;
    setBusy(t('refined.askNila.transcribing', {defaultValue: 'Transcribing…'}));
    let file;
    try {
      file = await current.stop();
      if (!file || attempt !== work.current) {
        return;
      }
      const transcribe = language => {
        const body = new FormData();
        appendFile(body, 'audio', file);
        body.append('lang', language);
        body.append('mode', 'codemix');
        return request('advice', '/voice/stt', {method: 'POST', body});
      };
      let data;
      try {
        data = await transcribe('auto');
      } catch (failure) {
        if (
          failure?.status !== 400 ||
          failure?.body?.error !== 'Unsupported voice language'
        ) {
          throw failure;
        }
        data = await transcribe(speechLanguage);
      }
      if (attempt !== work.current) {
        return;
      }
      if (!data?.transcript?.trim()) {
        throw new Error(
          t('refined.askNila.noSpeech', {
            defaultValue:
              'Could not hear speech. Try again or type your question.',
          }),
        );
      }
      editDraft(data.transcript);
      setStage('review');
    } catch (failure) {
      if (attempt === work.current) {
        setError(message(failure));
        setStage('compose');
      }
    } finally {
      try {
        await file?.cleanup?.();
      } catch {
        /* Temporary files can expire from the OS cache. */
      }
      if (attempt === work.current) {
        setBusy('');
      }
    }
  }

  function cancelRecording(next = 'start') {
    work.current += 1;
    recorder.current?.cancel().catch(() => {});
    recorder.current = null;
    setStage(next);
    setBusy('');
  }

  async function send() {
    const question = draft.trim();
    if (!question || busy || sending.current) {
      return;
    }
    if (retryAt.current > Date.now()) {
      const seconds = Math.ceil((retryAt.current - Date.now()) / 1000);
      setError(
        t('refined.askNila.retrySeconds', {
          defaultValue: `Try again in ${seconds} seconds.`,
          seconds,
        }),
      );
      return;
    }
    editDraft(question);
    if (offline) {
      setStage('connection');
      return;
    }
    const chosenPlot = params?.plotId
      ? plotState?.plots?.find(item => item.plotId === params.plotId)
      : null;
    if (params?.plotId && !chosenPlot) {
      setStage('compose');
      setError(
        t('refined.copy.goBackAndRefreshYourPlots', {
          defaultValue: 'Go back and refresh your plots.',
        }),
      );
      return;
    }
    const questionFarm = chosenPlot ? farmFromPlot(chosenPlot) : farm;
    const controller = new AbortController();
    sending.current = controller;
    setBusy(t('refined.askNila.sending', {defaultValue: 'Sending question…'}));
    setError('');
    try {
      const area = Number(questionFarm?.areaAcres ?? questionFarm?.acres);
      const lat = Number(questionFarm?.location?.lat ?? questionFarm?.lat);
      const lon = Number(questionFarm?.location?.lon ?? questionFarm?.lon);
      const plot = {
        ...(questionFarm?.crop ? {crop: questionFarm.crop} : {}),
        ...(Number.isFinite(area) && area > 0 ? {area_acres: area} : {}),
        ...(questionFarm?.sowingDate
          ? {sowing_date: questionFarm.sowingDate}
          : {}),
        ...(Number.isFinite(lat) && Number.isFinite(lon) && (lat || lon)
          ? {lat, lon}
          : {}),
      };
      const recentHistory = history
        .slice(-4)
        .map(item => ({question: item.question, answer: item.answer}));
      const data = await request('advice', '/chatbot/ask', {
        method: 'POST',
        signal: controller.signal,
        body: {
          question,
          lang: speechLanguage,
          answer_style: lang ? 'selected' : 'mirror',
          has_image: false,
          ...(params?.context ? {context: params.context} : {}),
          ...(Object.keys(plot).length ? {plot} : {}),
          ...(recentHistory.length ? {history: recentHistory} : {}),
        },
      });
      if (controller.signal.aborted) {
        return;
      }
      if (!data?.answer) {
        throw new Error(
          t('refined.askNila.emptyAnswer', {
            defaultValue: 'Nila did not receive an answer. You can try again.',
          }),
        );
      }
      setHistory(values => [
        ...values,
        {
          question,
          answer: data.answer,
          lang: lang
            ? speechLanguage
            : adviceLang(data.voice_lang, speechLanguage),
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
      editDraft('');
      setStage('compose');
    } catch (failure) {
      if (!controller.signal.aborted) {
        if (failure?.status === 429 && Number.isFinite(failure.retryAt)) {
          retryAt.current = failure.retryAt;
        }
        if (failure?.code === 'live_data_unavailable') {
          const unavailable = failure.body?.unavailable;
          const labels = Array.isArray(unavailable)
            ? Object.keys(liveFeedLabels)
                .filter(feed => unavailable.includes(feed))
                .map(feed =>
                  t(
                    feed === 'weather'
                      ? 'refined.askNila.feedWeather'
                      : 'refined.askNila.feedMarket',
                    {defaultValue: liveFeedLabels[feed]},
                  ),
                )
            : [];
          setError(
            labels.length
              ? t('refined.askNila.unavailableFeeds', {
                  defaultValue: `Unavailable feeds: ${labels.join(', ')}.`,
                  feeds: labels.join(', '),
                })
              : message(failure),
          );
          setStage('unavailable');
          return;
        }
        setError(message(failure));
        setStage('connection');
      }
    } finally {
      if (!controller.signal.aborted) {
        sending.current = null;
        setBusy('');
      }
    }
  }

  const language = (
    <Select
      label={t('refined.askNila.answerLanguage', {
        defaultValue: 'Answer language',
      })}
      value={lang || ''}
      options={[
        {
          label: t('refined.askNila.matchQuestion', {
            defaultValue: 'Match my question',
          }),
          value: '',
        },
        ...languages,
      ]}
      onChange={setLang}
    />
  );
  const loading = busy ? (
    <Stack gap={5} style={styles.loading}>
      <ActivityIndicator color={theme.paddy} />
      <Text variant="small" accessibilityLiveRegion="polite">
        {busy}
      </Text>
    </Stack>
  ) : null;

  if (stage === 'listening') {
    return (
      <Screen
        title={t('refined.askNila.title', {defaultValue: 'Ask Nila'})}
        back={() => cancelRecording(draft ? 'compose' : 'start')}>
        <Stack style={styles.center} gap={12}>
          <View style={styles.mic}>
            <Icon name="mic" size={34} />
          </View>
          <Text variant="title">
            {t('refined.askNila.listening', {defaultValue: 'Listening to you'})}
          </Text>
          <Text tone="muted">
            {t('refined.askNila.listeningHint', {
              defaultValue:
                'Speak naturally. Stop when you are ready to review.',
            })}
          </Text>
        </Stack>
        {language}
        <Notice
          title={t('refined.askNila.micOn', {
            defaultValue: 'Microphone is on',
          })}
          tone="green">
          {t('refined.askNila.notSentYet', {
            defaultValue: 'Your question is not sent yet',
          })}
        </Notice>
        <Button
          label={t('refined.askNila.stopRecording', {
            defaultValue: 'Stop recording',
          })}
          icon="square"
          onPress={stopRecording}
          disabled={Boolean(busy)}
        />
        <Button
          label={t('refined.askNila.cancelRecording', {
            defaultValue: 'Cancel recording',
          })}
          variant="secondary"
          onPress={() => cancelRecording(draft ? 'compose' : 'start')}
        />
        <Row
          title={t('refined.copy.preferTyping', {
            defaultValue: 'Prefer typing?',
          })}
          description={t('refined.copy.switchToAWrittenQuestion', {
            defaultValue: 'Switch to a written question',
          })}
          icon="edit-3"
          onPress={() => cancelRecording('compose')}
        />
        {loading}
      </Screen>
    );
  }

  if (['review', 'connection', 'unavailable'].includes(stage)) {
    const connection = stage === 'connection';
    const unavailable = stage === 'unavailable';
    const retry = connection || unavailable;
    return (
      <Screen
        title={
          retry
            ? t('refined.askNila.title', {defaultValue: 'Ask Nila'})
            : t('refined.askNila.reviewTitle', {
                defaultValue: 'Review your question',
              })
        }
        back={() => setStage('compose')}>
        <Text variant="title">
          {unavailable
            ? t('refined.copy.liveDataIsUnavailable', {
                defaultValue: 'Live data is unavailable',
              })
            : connection
            ? t('refined.copy.yourQuestionIsSafeHere', {
                defaultValue: 'Your question is safe here',
              })
            : t('refined.askNila.meantThis', {
                defaultValue: 'Is this what you meant?',
              })}
        </Text>
        <Text tone="muted">
          {unavailable
            ? t('refined.copy.yourQuestionIsSavedHereYouCanTry', {
                defaultValue:
                  'Your question is saved here. You can try again later or edit it.',
              })
            : connection
            ? t('refined.copy.weCouldNotGetAnAnswerYouCan', {
                defaultValue:
                  'We could not get an answer. You can try again or edit your question.',
              })
            : t('refined.askNila.correctWords', {
                defaultValue: 'Correct any words before you send.',
              })}
        </Text>
        <Notice
          title={
            retry
              ? t('refined.askNila.yourQuestion', {
                  defaultValue: 'Your question',
                })
              : t('refined.askNila.yourWords', {defaultValue: 'Your words'})
          }
          tone="default">
          {draft}
        </Notice>
        {error ? (
          <Text tone="error" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button
          label={
            retry
              ? t('refined.askNila.tryAgain', {defaultValue: 'Try again'})
              : t('refined.askNila.sendQuestion', {
                  defaultValue: 'Send question',
                })
          }
          icon={retry ? 'refresh-cw' : 'send'}
          onPress={send}
          disabled={Boolean(busy)}
        />
        <Button
          label={
            retry
              ? t('refined.askNila.editQuestion', {
                  defaultValue: 'Edit question',
                })
              : t('refined.askNila.editWords', {defaultValue: 'Edit words'})
          }
          icon="edit-3"
          variant="secondary"
          onPress={() => setStage('compose')}
          disabled={Boolean(busy)}
        />
        {!retry ? (
          <Row
            title={t('refined.copy.recordAgain', {
              defaultValue: 'Record again',
            })}
            description={t('refined.copy.replaceThisRecording', {
              defaultValue: 'Replace this recording',
            })}
            icon="mic"
            onPress={startRecording}
          />
        ) : null}
        {!retry ? (
          <Text variant="caption" tone="muted">
            {t('refined.copy.youCanChangeTheCropOrMarketIn', {
              defaultValue:
                'You can change the crop or market in your question.',
            })}
          </Text>
        ) : null}
        {loading}
      </Screen>
    );
  }

  return (
    <Screen
      title={t('refined.askNila.title', {defaultValue: 'Ask Nila'})}
      back={back}
      kind="wide">
      <Columns>
        <Stack>
          <Text variant="title">
            {t('refined.askNila.whatHelps', {
              defaultValue: 'What would help today?',
            })}
          </Text>
          <Text tone="muted">
            {t('refined.askNila.subtitle', {
              defaultValue:
                'Ask about your crop, the weather, market prices or government support.',
            })}
          </Text>
          <View style={styles.actions}>
            <Button
              label={t('refined.askNila.speak', {defaultValue: 'Speak'})}
              icon="mic"
              style={styles.grow}
              onPress={startRecording}
              disabled={Boolean(busy)}
            />
            <Button
              label={t('refined.askNila.type', {defaultValue: 'Type'})}
              icon="edit-3"
              style={styles.grow}
              onPress={() => setStage('compose')}
              variant="secondary"
              disabled={Boolean(busy)}
            />
          </View>
          {language}
          <Text variant="caption" tone="muted">
            {t('refined.askNila.mixedHint', {
              defaultValue:
                'You can mix languages. Review the words before sending.',
            })}
          </Text>
          {stage === 'compose' ? (
            <Stack>
              <Field
                label={t('refined.askNila.yourQuestion', {
                  defaultValue: 'Your question',
                })}
                placeholder={t('refined.askNila.typePlaceholder', {
                  defaultValue: 'Type your question',
                })}
                value={draft}
                onChangeText={editDraft}
                autoFocus={!busy && !history.length}
                multiline
                editable={!busy}
              />
              <Button
                label={t('refined.askNila.sendQuestion', {
                  defaultValue: 'Send question',
                })}
                icon="send"
                onPress={send}
                disabled={!draft.trim() || Boolean(busy)}
              />
            </Stack>
          ) : null}
          {error ? (
            <Notice
              title={t('refined.copy.askNilaNeedsYourAttention', {
                defaultValue: 'Ask Nila needs your attention',
              })}
              tone="info">
              {error}
            </Notice>
          ) : null}
          {loading}
        </Stack>
        <Stack>
          {history.length ? (
            history.map((entry, index) => (
              <Answer key={index} entry={entry} lang={entry.lang} />
            ))
          ) : (
            <Card>
              <Text variant="section">
                {t('refined.askNila.tryAQuestion', {
                  defaultValue: 'Try a question',
                })}
              </Text>
              {prompts.map(
                ([
                  titleKey,
                  fallbackQuestion,
                  detailKey,
                  fallbackDetail,
                  icon,
                ]) => {
                  const question = t(`refined.askNila.${titleKey}`, {
                    defaultValue: fallbackQuestion,
                  });
                  return (
                    <Row
                      key={titleKey}
                      title={question}
                      description={t(`refined.askNila.${detailKey}`, {
                        defaultValue: fallbackDetail,
                      })}
                      icon={icon}
                      onPress={() => {
                        if (!busy) {
                          editDraft(question);
                          setStage('compose');
                        }
                      }}
                    />
                  );
                },
              )}
            </Card>
          )}
          <Notice
            title={t('refined.askNila.stayInControl', {
              defaultValue: 'You stay in control',
            })}>
            {t('refined.askNila.controlHint', {
              defaultValue:
                'Review spoken words before sending. Answers show sources when available.',
            })}
          </Notice>
          {callbackPilot ? (
            <Row
              title={t('refined.copy.telephoneCallbackPilot', {
                defaultValue: 'Telephone callback pilot',
              })}
              description={t(
                'refined.copy.requestOneCallOnYourEnrolledNumber',
                {defaultValue: 'Request one call on your enrolled number'},
              )}
              icon="phone"
              onPress={() => go('VoiceCallback')}
            />
          ) : null}
        </Stack>
      </Columns>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {flexDirection: 'row', gap: 10},
  grow: {flex: 1},
  center: {alignItems: 'center', paddingVertical: 16},
  mic: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.paddySoft,
  },
  loading: {alignItems: 'center'},
});
