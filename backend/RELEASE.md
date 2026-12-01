# Release checklist and evidence

## Ask Nila reply and context follow-up

- The follow-up update passed 65 app tests, 83 advice tests, and 26 account tests. Coverage includes a second question about a tapped plot, a missing plot, a Romanized weather question, an unavailable forecast, and a mixed answer that takes two speech requests to read aloud.
- Local checks used synthetic recordings with Gemini and Sarvam in all eight app languages. They verified matching question and answer languages, preservation of English within seven mixed replies, and playable narration. A separate check verified a Tamil override for a Romanized Hindi-English question.
- The new app and advice server need to be checked together through the intended release addresses. Native device playback and microphone checks are still pending for this follow-up update.

## Multilingual feature branch verification on 2 December 2026

- On `df60d51`, the web build opened Welcome and Login in Ego and registered its offline service worker. The Android bundle contained all four configured device architectures. The Android test package installed and opened the same screens on the emulator. The shared iPhone code compiled. Signed-in mobile journeys and a signed iPhone build still need verification.
- App lint, type checking, 61 app tests, and 76 advice tests passed. Local checks with Sarvam and Gemini used synthetic audio to verify transcription, an answer in the requested language, and playable read-aloud in all eight app languages. Seven samples mixed an Indian language with English.
- Before promotion, use synthetic accounts to verify an exchange from each platform through the matching advice server. Include a follow-up on a non-active plot, a second question in a tool conversation, and a weather question written in Romanized Hindi. Check plot, tool, and data-source accuracy as well as the answer language.

## Submission and Android verification on 30 November 2026

- The default Docker Compose launch passed from a clean Git export without an environment file. The original homepage, web bundle, and install files loaded. Local account and advice requests explained that they need server credentials.
- The Android release package built with Node 24 and the Android Studio SDK. It installed on the x86-64 emulator with the local test signature and opened the Welcome and Login screens. The package used the hosted beta address. A signed-in Android journey and Play Store signing remain pending.
- The shared app built for web, Android and iPhone. App lint, type checking and all 46 app tests passed after the release addresses were aligned. The iPhone app still needs a signed build and device testing.
- Both production Render services responded. Through Vercel, signed-out requests for private profiles, plots and advice were rejected. A successful public signup and a signed-in voice exchange still need a live check.

## Beta verification on 26 November 2026

| Area | Verified | Still open |
| --- | --- | --- |
| [Public website](https://nila-shoshsho-pwa.vercel.app/) | The homepage and install files loaded while signed out. Signup and login rejected empty submissions with `400`. Private profile, plot reads and writes, and advice search returned `401`. | Create and use a test account through the live site under an approved test plan. |
| Isolated Render staging | Two made-up accounts signed up and logged in. One saved and reopened a plot. The second account could not see it. Notifications, advice search and logout passed. | Keep the staging environment available for future tests that save records. |
| Hosting | The two production Render services returned `200` from their health checks. The four Vercel rules sending traffic to staging were disabled. The main website is public and Vercel protects preview addresses. | Recheck signup, private routes and document upload after hosting changes. |
| Data and providers | The Neon serving account could read the ten expected tables and was denied permission to create tables. Neon Auth returned a signing key and Upstash responded. In isolated handler checks, Gemini answered a question and Sarvam transcribed and synthesized audio. | Rehearse hosted restoration and review real plant-photo cases with a qualified reviewer. OpenAI returned a billing limit error during its check. |
| Install and devices | A protected website preview reopened offline. The Android emulator build opened Documents, canceled the picker and selected a sample PDF. | Verify the full document upload on a device. Build and sign the iPhone app, then test it on a device. |
| Automated checks | The beta candidate passed 42 app tests, lint and type checking. The account suite passed 26 tests and the advice suite passed 59. The formatter update cleared two high-severity package findings. | Four moderate findings remained at the last recorded package audit. |

Production checks used empty submissions and signed-out requests. The successful account creation, storage and ownership checks used the isolated staging database. Earlier records, including the protected preview and recovery checks, are in Git history.

## Acceptance checklist

1. Identify the exact build, environment, test account scope and person responsible.
2. In the website and each device build, sign in, save a plot, reopen it and verify a second synthetic account cannot read it.
3. Check allowed and denied staff decisions, private documents, and competing carrier acceptances.
4. Exercise provider failures, offline restart and stale data notices. Verify real providers with a separately agreed budget and account.
5. Check logs for reporting failures without private details. Restore database and private files into an isolated environment.
6. Record checks, results, outstanding risks, owner and rollback instructions. Confirm agricultural review for advice used to make farming decisions.

Use the [deployment guide](../docs/DEPLOYMENT.md) for build and hosting settings.

## Provider work still open

- Verify myScheme and government market provider access when the corresponding keys are available.
- DigiLocker and AgriStack require approved partner contracts, consent, and privacy and retention decisions.
- Official severe-weather notices need approved access and tested district mapping.
- Telephone callbacks require enrolled test recipients and an approved provider run.
- Future forecasts require licensed historical data and evaluation against baselines. Satellite advice requires plot boundaries, dated observations, cloud handling and human review.
