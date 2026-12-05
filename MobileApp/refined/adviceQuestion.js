const questions = {
  crop: 'What should I check next for this crop?',
  document: 'How can I check whether I understood the document correctly?',
  market: 'What do these reported mandi prices tell me?',
  scheme: 'How can I verify the eligibility and where should I apply?',
  soil: 'What should I check before acting on this nutrient guidance?',
  storage: 'What should I do next to store this crop safely?',
  weather: 'What does the local weather mean for my farm?',
  water: 'What should I check before I irrigate?',
};

export function askAbout(go, t, topic, details = {}, plotId) {
  go('AskNila', {
    question: t(`refined.askNila.followUp.${topic}`, {
      defaultValue: questions[topic],
    }),
    context: {topic, ...details},
    ...(plotId ? {plotId} : {}),
  });
}
