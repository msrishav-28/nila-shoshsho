# Round 2 · Market Prep by Voice

Theme **Livelihoods and small business**. The prototype helps a farmer prepare a shipment before visiting a market or sending produce to a buyer.

From the repository root, run `docker compose up --build` with Docker Compose 2.20 or later. Open `http://localhost:3000` in a browser that supports microphone recording. The first build downloads Hindi and Indian English speech models from [Vosk](https://alphacephei.com/vosk/models). For an explicit launch, run `docker compose -f docker-compose.yml up --build`.

Select **English** or **हिन्दी**, select **Start recording**, allow microphone access, and speak one crop request. For English, say “I want to sell onions.” For Hindi, say “मुझे प्याज़ बेचना है।” Select **Stop and get checklist**. The prototype shows what it heard and returns three preparation steps. Supported crops are paddy, onions, and tomatoes. The device can read the checklist aloud when a compatible speech voice is available.

The server processes the audio in memory. It uses Vosk for recognition and FFmpeg to decode the browser recording. It asks the user to retry when it cannot identify one supported crop. The checklist describes preparation and buyer questions. It provides no live prices or buyer quotes.

For the YouTube demo, aim for 90 seconds. Spend 15 seconds explaining the problem, 45 seconds making one live microphone request and showing the resulting transcript and checklist, then 30 seconds explaining that it runs without cloud credentials, its current crop and language limits, and the planned farmer group pilot. Upload the recording to YouTube as **Unlisted** or **Public** and check playback in a signed-out browser. Keep it at or below three minutes.

Submit the public repository and the pitch PDF with the YouTube URL. The existing hosted beta covers a broader product and the Round 2 prototype runs on the local Docker address. Leave the optional deployment link blank unless the same Round 2 prototype has a public HTTPS deployment with microphone access.
