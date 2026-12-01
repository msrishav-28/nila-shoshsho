# Using Nila Shoshsho

Open the [Nila Shoshsho web beta](https://nila-shoshsho-pwa.vercel.app/) in your browser. On Welcome, tap **Create account** for a new account or **Log in** if you already have one. You can use the website in your browser. If your browser offers **Install app** or **Add to Home Screen**, use that option to open it from your device’s home screen later.

1. Open **Farm Setup** to save a plot and **Farm Monitoring** to see your plots.
2. Open **Ask Nila** for a crop question. To speak the question, start recording and allow microphone access. Review or correct the transcription, send it, and use the read-aloud control to hear the answer.
3. Check the source and date on market information. Some government market data and schemes need credentials that are still pending. Follow the official source for availability and eligibility.
4. Open **Notifications** to check messages in the app.

Under **Settings → Language**, choose English, Hindi, Marathi, Bengali, Kannada, Malayalam, Tamil, or Telugu. Ask Nila defaults to that answer language. You can choose a different answer language in Ask Nila, and you can mix supported languages while speaking or typing. Read-aloud uses the language chosen when the answer was sent.

Use **Ask Nila about this** from a crop photo result, market analysis, farm plot, or farm tool result to start a follow-up. You can review the question before sending it. A document follow-up starts with a general question and leaves the file in Documents.

Open the website online once before relying on offline startup. If the connection drops, reopen the app and follow its offline notices. Reconnect before saving changes, signing in again, or requesting fresh advice. If a request times out after the site has been idle, wait a minute and retry once.

For beta feedback, use the contact supplied with your invitation. Include the screen name, what you tapped, and any error message. Keep passwords, ID numbers, and private documents out of feedback. Plant photo results are awaiting review. Check crop treatment decisions with a qualified agricultural adviser.

Use the hosted beta to sign in and ask Nila. If you opened the app from a local Docker copy, switch to the hosted beta for actions that need your account or a live service.

## Sign-in and reconnecting

```mermaid
flowchart TD
    W["Welcome"] --> L["Log in or create an account"]
    L -->|Signed in| H["Home"]
    L -->|Sign-in error| E["Read the message and retry"]
    H --> P["Open Farm Setup and save a plot"]
    H -->|Connection lost| O["Read offline notices"]
    O -->|Reconnected| H
```
