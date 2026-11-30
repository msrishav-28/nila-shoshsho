# Nila Shoshsho

Nila Shoshsho helps farmers manage plots, check weather and market information, ask crop questions, and arrange transport. Staff can review accounts and documents through restricted controls. The website and native builds share the Refined 2 interface.

## Try the web beta

Open the [Nila Shoshsho web beta](https://nila-shoshsho-pwa.vercel.app/) and select **Create account** or **Log in**. To try the voice flow after signing in, open **Ask Nila**, speak a crop question, review the transcript, and play the answer. The public account forms and signed-out protections have been checked. Account creation and saving a plot passed in isolated staging. A fresh Android release opened on the emulator. Full signed-in mobile checks and iPhone signing are pending.

## Round 2 submission

Run `docker compose up` from the repository root and open `http://localhost:3000`. This was verified from a clean copy with no environment file or keys. The local app shows the original screens and explains when an action needs private server credentials. Use the hosted beta for live sign-in and Ask Nila. See the [pitch deck](output/pdf/Nila%20Shoshsho%20Pitch%20Deck.pdf) and the [submission rules](round2_submission_rules.md).

## Design preview

<img src="README_assets/refined-home.png" width="220" alt="Refined 2 Home with farm setup, tools and navigation"> <img src="README_assets/refined-crop-care.png" width="220" alt="Refined 2 Crop Care with photo options">

These are design previews from Wonder Tarpon. See [Design](DESIGN.md) for more screens.

## Start here

- [Using the app](docs/USER_GUIDE.md) covers installation, everyday tasks and offline behavior.
- [Development](docs/DEVELOPMENT.md) covers local setup and test commands.
- [Architecture](ARCHITECTURE.md) maps screens, servers and stored records.
- [Design](DESIGN.md) lists the approved Refined 2 screens and platform checks.
- [Deployment](docs/DEPLOYMENT.md) covers the website and both mobile builds.
- [Release checklist and evidence](backend/RELEASE.md) records verified behavior and remaining release checks.
