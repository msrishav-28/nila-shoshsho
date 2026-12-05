import React, {useEffect, useRef, useState} from 'react';
import {Image, Linking, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import {adviceLang, adviceLangName} from '../utils/lang';
import {askAbout} from './adviceQuestion';
import {theme} from '../theme.config';
import {appendFile, choosePhoto} from './device';
import {message, request, useAction} from './data';
import {
  Button,
  Card,
  Columns,
  Illustration,
  MarkdownText,
  Notice,
  Result,
  Row,
  Screen,
  Stack,
  Text,
} from './ui';

const maxImageSize = 6 * 1024 * 1024;

export function CropCareScreen({go, back}) {
  const {t, i18n} = useTranslation();
  const [photo, setPhoto] = useState(null);
  const selectedPhoto = useRef(null);
  const active = useRef(true);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const action = useAction();
  const uncertain = action.error?.status === 422;

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      selectedPhoto.current?.cleanup?.();
    };
  }, []);

  async function selectPhoto(camera) {
    if (picking || action.pending) {
      return;
    }
    setPicking(true);
    setError('');
    try {
      const next = await choosePhoto({camera});
      if (!next) {
        return;
      }
      if (!active.current) {
        next.cleanup?.();
        return;
      }
      if ((next.size || next.blob?.size || 0) > maxImageSize) {
        next.cleanup?.();
        throw new Error('Choose a photo under 6 MB.');
      }
      selectedPhoto.current?.cleanup?.();
      selectedPhoto.current = next;
      setPhoto(next);
      action.reset();
    } catch (failure) {
      if (active.current) {
        setError(message(failure));
      }
    } finally {
      if (active.current) {
        setPicking(false);
      }
    }
  }

  function checkPhoto() {
    if (!photo || action.pending) {
      return;
    }
    const body = new FormData();
    appendFile(body, 'image', photo);
    body.append('lang', adviceLangName(adviceLang(i18n.language)));
    action.run(() =>
      request('advice', '/plant-disease', {method: 'POST', body}),
    );
  }

  function clearPhoto() {
    selectedPhoto.current?.cleanup?.();
    selectedPhoto.current = null;
    setPhoto(null);
    setError('');
    action.reset();
  }

  const photoActions = (retry = false) => (
    <Stack>
      <Button
        label={
          retry
            ? t('refined.cropCare.takeAnotherPhoto', {
                defaultValue: 'Take another photo',
              })
            : t('refined.cropCare.takePhoto', {defaultValue: 'Take a photo'})
        }
        icon="camera"
        disabled={picking}
        onPress={() => selectPhoto(true)}
      />
      <Button
        label={
          retry
            ? t('refined.cropCare.chooseAnotherPhoto', {
                defaultValue: 'Choose another photo',
              })
            : t('refined.cropCare.choosePhoto', {
                defaultValue: 'Choose a photo',
              })
        }
        icon="image"
        variant="secondary"
        disabled={picking}
        onPress={() => selectPhoto(false)}
      />
    </Stack>
  );

  if (uncertain) {
    return (
      <Screen
        title={t('navigation.cropCare', {defaultValue: 'Crop Care'})}
        back={clearPhoto}>
        <Notice
          title={t('refined.copy.weCannotIdentifyThisReliably', {
            defaultValue: 'We cannot identify this reliably',
          })}
          tone="info">
          {t('refined.copy.thisPhotoDidNotGiveAClearEnough', {
            defaultValue:
              'This photo did not give a clear enough result. No diagnosis has been made.',
          })}
        </Notice>
        <Columns>
          <Stack>
            <Text variant="heading">
              {t('refined.copy.tryAClearerPhoto', {
                defaultValue: 'Try a clearer photo',
              })}
            </Text>
            <Text tone="muted">
              {t('refined.copy.photographTheAffectedLeafInDaylightKeepIt', {
                defaultValue:
                  'Photograph the affected leaf in daylight. Keep it in focus and fill the frame.',
              })}
            </Text>
            {photoActions(true)}
            {error ? (
              <Notice
                title={t('refined.copy.couldNotOpenAPhoto', {
                  defaultValue: 'Could not open a photo',
                })}
                tone="error">
                {error}
              </Notice>
            ) : null}
          </Stack>
          <Card>
            <Text variant="section">
              {t('refined.copy.getLocalHelp', {defaultValue: 'Get local help'})}
            </Text>
            <Row
              title={t('refined.copy.askYourLocalAgriculturalExtensionCentre', {
                defaultValue: 'Ask your local agricultural extension centre',
              })}
              icon="help-circle"
              onPress={() =>
                Linking.openURL('https://kvk.icar.gov.in/').catch(() =>
                  setError('Could not open the extension centre directory.'),
                )
              }
            />
            <Text tone="muted">
              {t('refined.copy.keepTheOriginalPhotoToShowAnExpert', {
                defaultValue: 'Keep the original photo to show an expert.',
              })}
            </Text>
          </Card>
        </Columns>
      </Screen>
    );
  }

  const result = action.data;
  return (
    <Screen
      title={t('navigation.cropCare', {defaultValue: 'Crop Care'})}
      back={photo ? clearPhoto : back}
      primary="CropCare"
      go={go}>
      {photo ? (
        <Columns>
          <Stack>
            <Text variant="title">
              {t('refined.cropCare.reviewPhoto', {
                defaultValue: 'Review your photo',
              })}
            </Text>
            <Image
              accessibilityLabel="Selected crop photo"
              source={{uri: photo.uri}}
              resizeMode="contain"
              style={styles.photo}
            />
            <Button
              label={
                action.pending
                  ? t('refined.cropCare.checkingPhoto', {
                      defaultValue: 'Checking photo…',
                    })
                  : t('refined.cropCare.checkPhoto', {
                      defaultValue: 'Check this photo',
                    })
              }
              icon="search"
              disabled={action.pending || picking}
              onPress={checkPhoto}
            />
            <Button
              label={t('refined.cropCare.chooseAnotherPhoto', {
                defaultValue: 'Choose another photo',
              })}
              icon="image"
              disabled={action.pending || picking}
              variant="secondary"
              onPress={() => selectPhoto(false)}
            />
            {error ? (
              <Notice
                title={t('refined.copy.couldNotOpenAPhoto', {
                  defaultValue: 'Could not open a photo',
                })}
                tone="error">
                {error}
              </Notice>
            ) : null}
          </Stack>
          <Stack>
            <Result pending={action.pending} error={action.error} />
            {result ? (
              <Card>
                <Text variant="heading">
                  {t('refined.cropCare.resultTitle', {
                    defaultValue: 'Crop photo check',
                  })}
                </Text>
                {result.plant ? (
                  <Row
                    title={t('refined.cropCare.plant', {defaultValue: 'Plant'})}
                    description={result.plant}
                  />
                ) : null}
                {result.disease ? (
                  <Row
                    title={t('refined.cropCare.possibleIssue', {
                      defaultValue: 'Possible issue',
                    })}
                    description={result.disease}
                  />
                ) : null}
                {result.leaf_health ? (
                  <Row
                    title={t('refined.cropCare.leafCondition', {
                      defaultValue: 'Leaf condition',
                    })}
                    description={result.leaf_health}
                  />
                ) : null}
                {result.treatment_procedure ? (
                  <MarkdownText>{result.treatment_procedure}</MarkdownText>
                ) : null}
                {result.source ? (
                  <Text variant="caption" tone="muted">
                    {t('refined.copy.source', {defaultValue: 'Source:'}) + ' '}
                    {result.source}
                  </Text>
                ) : null}
                <Button
                  label={t('refined.cropCare.askNila', {
                    defaultValue: 'Ask Nila about this',
                  })}
                  icon="message-circle"
                  variant="secondary"
                  onPress={() =>
                    askAbout(go, t, 'crop', {
                      crop: result.plant,
                      observation: result.disease,
                    })
                  }
                />
              </Card>
            ) : (
              <Notice
                title={t('refined.copy.beforeYouSend', {
                  defaultValue: 'Before you send',
                })}>
                {t('refined.copy.chooseAClearPictureOfTheAffectedLeaf', {
                  defaultValue:
                    'Choose a clear picture of the affected leaf. Send it only when you are ready to run the check.',
                })}
              </Notice>
            )}
          </Stack>
        </Columns>
      ) : (
        <Columns>
          <Stack>
            <Text variant="title">
              {t('refined.cropCare.closerLook', {
                defaultValue: 'A closer look at your crop',
              })}
            </Text>
            <Illustration name="crop" style={styles.art} />
            <Text tone="muted">
              {t('refined.cropCare.closerLookHint', {
                defaultValue:
                  'Start with a clear photo of the affected leaf. Keep it in focus and use daylight.',
              })}
            </Text>
            {photoActions()}
            {error ? (
              <Notice
                title={t('refined.copy.couldNotOpenAPhoto', {
                  defaultValue: 'Could not open a photo',
                })}
                tone="error">
                {error}
              </Notice>
            ) : null}
          </Stack>
          <Stack>
            <Notice
              title={t('refined.copy.whatHappensNext', {
                defaultValue: 'What happens next',
              })}
              tone="default">
              {t('refined.copy.reviewYourPhotoThenSeeWhatCanBe', {
                defaultValue:
                  'Review your photo, then see what can be identified and the next steps. Uncertain results will say so.',
              })}
            </Notice>
            <Notice
              title={t('refined.copy.previousCropChecks', {
                defaultValue: 'Previous crop checks',
              })}
              tone="default">
              {t('refined.copy.yourSavedChecksWillAppearHereWhenCrop', {
                defaultValue:
                  'Your saved checks will appear here when crop history is available.',
              })}
            </Notice>
          </Stack>
        </Columns>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: {height: 158, width: '100%', maxWidth: 360, alignSelf: 'center'},
  photo: {
    height: 220,
    width: '100%',
    backgroundColor: theme.recessed,
    borderRadius: theme.r1,
  },
});
