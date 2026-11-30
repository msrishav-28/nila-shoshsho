# Nila Shoshsho

Nila Shoshsho helps farmers manage plots, check weather and market information, ask crop questions, and arrange transport. Staff can review accounts and documents through restricted controls. The website and native builds share the Refined 2 interface.

## Round 2 prototype

From the repository root, run `docker compose up --build`, then open `http://localhost:3000`. Allow microphone access, select Hindi or English, and say “I want to sell onions.” Stop recording to see the crop checklist. The first build downloads the speech models. The prototype needs no `.env`, API key, account, or external database. See the [Round 2 runbook](round2/README.md) for the demo and verification steps.

## Try the web beta

Open the [Nila Shoshsho web beta](https://nila-shoshsho-pwa.vercel.app/) and select **Create account** or **Log in**. The public account forms and signed-out protections have been checked. The full two-account test used the isolated test database. Android has an emulator build. iPhone signing and device testing are pending.

## Design preview

<img src="README_assets/refined-home.png" width="220" alt="Refined 2 Home with farm setup, tools and navigation"> <img src="README_assets/refined-crop-care.png" width="220" alt="Refined 2 Crop Care with photo options">

These are design previews from Wonder Tarpon. See [Design](DESIGN.md) for more screens.

## Start here

- [Using the app](docs/USER_GUIDE.md) covers installation, everyday tasks and offline behavior.
- [Development](docs/DEVELOPMENT.md) covers local setup and test commands.
- [Architecture](ARCHITECTURE.md) maps screens, servers and stored records.
- [Design](DESIGN.md) lists the approved Refined 2 screens and platform checks.
- [Deployment](docs/DEPLOYMENT.md) covers the website and both mobile builds.
- [Release checklist and evidence](backend/RELEASE.md) records what is checked before release.

Use the 37 screens and states under Refined 2 in Wonder Tarpon, Page 1. Consult the [release record](backend/RELEASE.md) for verified features and remaining checks.
