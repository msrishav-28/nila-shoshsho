# Round 2 Submission Rules & Checklist

## Deadlines & Schedule
- **Round 2 opens:** 27 Nov
- **Submission deadline:** **Monday, 30 Nov, 11:59 PM** (one submission per team; only once)
- **Round 2 results / Finale shortlist:** 2 Dec
- **Finale on campus:** 13 Dec (Round 3 continues developing the same idea you build in Round 2)

## General Rules & Eligibility
- **Scope:** Build a working voice-first prototype for India — **one core flow that works end to end**, not a full product. You will build the full version at the finale.
- **Voice-first requirement:** The main task in your product must be done by speaking (end users give it input by voice). Take something people in India do today by typing, tapping, or filling forms, and make it work by voice.
- **Themes (pick one):**
  1. Public infrastructure and civic services
  2. Healthcare access
  3. Inclusive education
  4. Livelihoods and small business
  5. Everyday access for all
- **Relation to Round 1:** Completing Round 1 unlocks Round 2. Round 1 is not scored and has no effect on your Round 2 score. You can extend your Round 1 idea or start a completely new one.
- **Team submission:** One member submitting for the whole team is enough.
- **Submission finality & automated verification:**
  - Drafts can be edited until someone clicks **Submit**.
  - Submit is final. After Submit, links and deck are checked within about a minute.
  - If an automated check fails (e.g., repo is not public, video is private or too long), the submission goes back to draft and the submitter gets an email so they can fix and resubmit before the deadline.
  - Once verified, it cannot be changed.
  - A draft that is never submitted is submitted automatically at the deadline.

---

## 1. Code on GitHub (Required)
- **Public repository:** Keep your GitHub project public so evaluators can open it.
  - Must remain public until Round 3 ends if shortlisted; otherwise, at least until Round 2 results are announced.
- **Original code:** Write your own code during the hackathon — **about 300 lines or more**. A starter template with only small changes will not pass.
- **Tech stack:** Any programming language or tech stack works as long as it runs with Docker Compose.
- **Docker Compose setup (`docker-compose.yml`):**
  - Add a Docker setup file (`docker-compose.yml`) so evaluators can start your app with one command (`docker compose up`).
  - No specific Docker Compose template is required (you may follow Docker's official getting started guide).
  - Open your app on a port in `docker-compose.yml` (for example `ports: - 3000:3000`). Evaluators open that port, and it **must show your app, not a default server page**.
- **No secret keys / no `.env` file required:**
  - Do **not** commit real API keys.
  - Evaluators do **not** add keys for you.
  - If your app uses environment variables, add a `.env.example` listing every environment variable with placeholder values.
  - Your app **must start with `docker compose up` and show its main screen even without a `.env` file or real keys** (like an OpenAI or Google key).
  - If a feature needs a key, it can simply show a `"key not set"` message.
- **Pre-submit tip:** Ask a friend to download your code from GitHub and start it. If it works for them, it will work for evaluators.

---

## 2. Demo Video on YouTube (Required)
- **Platform:** Must be uploaded to **YouTube** only. Vimeo and Google Drive links are rejected.
- **Visibility:** **Public** or **Unlisted** (private videos fail verification).
- **Duration:** **Up to 3 minutes** (3 minutes or less).
- **Content:** Show your product working (live voice interaction).

---

## 3. Pitch Deck (PDF — Required)
- **Format & limits:** Upload as a **PDF** of **at most 30 pages** and **at most 10 MB**.
- **Text-only evaluation:** **Only the text is read, not the images/pictures** — write all key points as selectable text.
- **Required sections:**
  1. **Problem and solution:** Who has the problem and how your product solves it.
  2. **Who it is for / Addressable market:** Who your users are and how many of them there could be.
  3. **What it depends on:** Third-party dependencies (voice providers, AI models, APIs, or other services) along with their **cost or availability risks** (what happens if they get costly or stop working).
  4. **Launch / Go-to-market plan:** How you will reach your first users and grow.

---

## 4. Live Link (Optional Bonus)
- **Scoring:** Optional; gives a small bonus if it works, and never counts against you or causes failure if omitted.
- **Requirements if included:**
  - Must be a **public URL** where anyone can try your product.
  - Must show the **same prototype as the GitHub repo**.
  - Must **stay reachable during evaluation**.
  - You host it yourself (no hosting is provided).
