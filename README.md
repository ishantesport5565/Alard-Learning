# Alard Learning

Mobile-first, offline-capable PWA exam-prep game, simple concept guide, in-app video player, and human-like AI tutor for first-semester B.Tech students.

Built strictly from the developer-maintained question bank in `/data/questions.json` (**216 unique questions** across **3 subjects** and **20 chapters**, organized **Subject → Chapter World → Section → Level**). No user upload or editing features exist in the UI, and everything stays self-contained inside the app.

---

## Features

- **Structured Learning Path (Section-Wise):** Every chapter world is broken into clear curriculum sections so students know exactly which section covers which concept.
- **Prerequisite Dependency Map & Level Locking:**
  - *"Learn this first"* cards with one-tap navigation to prerequisite topics.
  - Visual **Dependency Map** tab per subject showing recommended learning order (`Requires` → `Unlocks`).
  - Advanced levels stay locked until prerequisite topics clear **Learn + Practice**.
- **In-App Short Topic Video Player:**
  - Plays developer-added local MP4 clips before the written explanation (`TopicVideoPlayer`).
  - Supports **Play/Pause**, **Replay**, **Playback Speed** (`0.75x`–`2x`), **Fullscreen**, and **local resume position** (`localStorage`).
  - Displays a clean *"Video coming soon"* card whenever `video_file` is empty.
- **Game System (`Learn → Practice → Challenge → Boss`):**
  - **Practice** (untimed, hints enabled) and **Challenge** (timed, combo streaks, 1–3 stars, personal bests).
  - **Chapter Boss Levels** (`/boss/[subjectSlug]/[chapterSlug]`): timed mixed rounds across the whole chapter world.
  - **Four interactive question formats:** MCQ, True/False, Match the Following, and Fill in the Blanks.
  - **Local Device Progress:** XP, 1–3 stars per level, daily streaks, 7 unlockable badges, progress bars, **Revision Mode** (`/revision`), and mistake-driven **Weak Topics** (`/weak-topics`).
- **Human-Like AI Teacher (`Aarav`):**
  - Server-side `/api/teacher` route powered by Google Gemini (`@google/genai`), with a swappable provider layer in `src/lib/ai/`.
  - Warm senior-tutor tone with **English / Hinglish** toggle, hints before full answers, syllabus grounding, and automatic prerequisite backtracking when a student gets stuck.
- **Offline PWA Support:** Installable Web App Manifest + Service Worker (`/public/sw.js`) caches loaded pages, static assets, and local MP4s for offline study.

---

## Question Bank Content

| Subject | Chapters | Topics |
|---|---|---:|
| **Mathematics for Computer Science** (`26ETCSAI103`) | 7 chapters | 66 |
| **Web Application Development** (`26ETCSAI101`) | 6 chapters | 75 |
| **Computer Programming (Python)** | 7 chapters | 75 |
| **Total** | **20 chapters** | **216** |

*(Note: Duplicate source PDF `CSE 6.pdf` was excluded during ingestion so all 216 questions are unique.)*

---

## Run Locally

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/ishantesport5565/Alard-Learning.git
   cd Alard-Learning
   npm install
   ```

2. **Configure environment variables (Optional — works with ZERO API key too!):**
   - **Zero-API mode (Default):** If you skip `.env` or leave `GEMINI_API_KEY` unset, **Aarav** automatically runs on the built-in `LocalTeacherProvider` (`src/lib/ai/local.ts`) using your question bank's explanations, examples, hints, quizzes, and prerequisite backtracking — with **no external API key or billing needed**.
   - **Optional Gemini upgrade:** Copy `.env.example` to `.env` (never commit `.env`) and set `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
   ```env
   AI_PROVIDER=auto
   GEMINI_API_KEY=your_real_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (or test mobile layout in Chrome DevTools).

4. **Typecheck & production build check:**
   ```bash
   npm run typecheck
   npm run build
   ```

---

## How to Add or Replace the Question Bank

All app content comes from `/data/questions.json`, which is built and validated from modular subject/chapter files inside `/data/subjects/<subject>/*.json`.

1. Edit or add chapter JSON files under `data/subjects/` (`cse/`, `html/`, `python/`, or a new subject folder). Each question item follows `QuestionItem` in `src/types/question.ts` (including `section`, `prerequisites`, `simple_explanation`, `missing_basics`, `real_life_example`, `funny_example`, `exam_answer`, `key_points`, `game_questions`, and the 5 `video_*` fields).
2. **Regenerate & validate `/data/questions.json`:**
   ```bash
   npm run build:questions
   ```
   `scripts/build-questions.mjs` checks for duplicate IDs, missing fields, valid `game_questions` schemas, 3–5 `key_points`, and valid `prerequisites` references before writing `data/questions.json`.
3. Rebuild the static pages:
   ```bash
   npm run build
   ```

---

## How to Add Topic Videos (Developer-Only)

Every topic in `data/subjects/` already includes a `video_script` (30–60s voiceover + visual description) ready for your AI video generator.

1. Generate and compress each clip as a **720p H.264/AAC MP4** (aim for ~2–8 MB per 30–60s video).
2. Save the file in `/public/videos/` (for example, `/public/videos/cse-ch1-q1.mp4`) and optional thumbnail in `/public/videos/thumbs/`.
3. Update that topic's `video_file` (e.g. `"/videos/cse-ch1-q1.mp4"`), `video_duration_seconds`, and optional `video_thumbnail` in `data/subjects/...`, then run `npm run build:questions`.
4. **Storage note before the repo grows large:**
   - `/public/videos/` works great directly in Git while the total video folder stays small (< ~250 MB, every individual file strictly under GitHub's 100 MB limit).
   - If your video library grows larger, track `/public/videos/*.mp4` with **Git LFS** (`git lfs track "public/videos/*.mp4"`) or serve clips from object storage (e.g., Vercel Blob or Cloudflare R2) before pushing large binaries.

---

## Swapping the AI Teacher Provider

The AI teacher is isolated behind `TeacherProvider` in `src/lib/ai/types.ts`:
- `src/lib/ai/gemini.ts` — Google Gemini implementation (`@google/genai`).
- `src/lib/ai/provider.ts` — Factory selected by `AI_PROVIDER` in `.env`.

To swap to another provider (e.g., OpenAI, Anthropic, or a local model), implement `TeacherProvider`, add a case in `src/lib/ai/provider.ts`, and update `.env` without changing any UI or API route logic.

---

## Deploy to Vercel

1. Push your latest `main` branch to GitHub (`https://github.com/ishantesport5565/Alard-Learning`).
2. In **Vercel Dashboard → Add New Project**, import `ishantesport5565/Alard-Learning`.
3. Leave Framework Preset as **Next.js** (build command: `npm run build`).
4. Under **Environment Variables**, you can deploy **immediately with zero variables** (uses built-in zero-API tutor), or optionally add:
   - `AI_PROVIDER` = `auto`
   - `GEMINI_API_KEY` = `<your Gemini API key>`
   - `GEMINI_MODEL` = `gemini-2.5-flash`
5. Click **Deploy**. Your `/api/teacher` serverless route keeps `GEMINI_API_KEY` strictly on the server while all 246 static topic, subject, boss, revision, and weak-topic pages serve fast on mobile.
