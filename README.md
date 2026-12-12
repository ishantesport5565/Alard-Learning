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
- **Human-Like AI Teacher (`Aarav`) & 3-Language Voice (`EN` | `हिंदी` | `Hinglish`):**
  - One-tap **EN / हिंदी / Hinglish** toggle (persisted in `localStorage`) switches explanation text, quiz feedback, teacher chat replies, and pre-generated audio together.
  - **Listen (Aarav)** button on every explanation with `0.75x / 1x / 1.25x` speed and sentence-by-sentence highlighting.
  - Server-side `/api/teacher` route powered by `LocalTeacherProvider` (zero-API default) or Google Gemini (`@google/genai`), plus optional voice replies (`/api/tts`) and browser voice input.
  - Warm senior-tutor tone, hints before full answers, syllabus grounding, and automatic prerequisite backtracking when a student gets stuck.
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
   Open `Task: give the Alard-Learning dashboard the "pencil sketch" loading state from the attached spec file, adapted for a learning app. The dashboard sketches itself in blue pencil, each chart morphs to the student's real numbers while the figures count up from zero, then the real UI fills in. I am attaching the original spec (a SaaS demo). Use its engine, but replace the SaaS content with the learning content below.

## 1. What to copy exactly, and what to change
COPY CHARACTER FOR CHARACTER from the attached spec, and do not simplify, rename, reformat or "improve" any of them, because the animation depends on these exact values:
- src/components/plot-reveal/ (plot-reveal.tsx, plot-layer.tsx, timeline.ts, measure.ts, details.ts, grain.tsx, plot-reveal.css, index.ts)
- src/lib/cn.ts
- The Staggered, useFitScale and Icon helpers from App.tsx, and the usePlotPhase / useFigure / Panel / Tile / Metric / Previous / Legend / smoothPath / average patterns from dashboard-widgets.tsx

REPLACE: the Pocket Studio branding, the demo data, the four SaaS tiles, the remote logo/avatar URLs (use no hosted images: an inline SVG logo mark and a text-initial avatar instead), and the "Pocket Dashboard" copy.

Stack check: the spec uses React 19, Vite, Tailwind v4 and TypeScript. If our existing project uses a different setup, tell me before changing the stack, and propose the smallest change that makes the engine work. Do not break the existing game, quiz or teacher screens.

## 2. Look and feel (match the rest of the website)
- Keep the spec's paper-and-blue-pencil identity: --paper, --card, --ink, --mid, --muted, --line, --plot (#2e6fff), the blue ramp --blue-1 to --blue-5, and the hatch utility.
- All charts stay on the one blue ramp. Use amber only for the streak chip, and green only for positive changes (--positive).
- Fonts: Plus Jakarta Sans and JetBrains Mono as in the spec, and add Noto Sans Devanagari to the same Google Fonts link so Hindi text renders in the right font before the pencil measures it. Do not change the engine's font-loading wait.
- Dark mode: add dark values for the CSS variables only (paper, card, ink, mid, muted, line, well, and a lighter --plot such as #7aa2ff). Do not edit any engine file for dark mode.
- Numbers use Western digits in all languages. All visible text follows the English / Hindi / Hinglish setting we already have.

## 3. Dashboard layout (desktop)
Fixed design size 1312 x 768, scaled to fit exactly like the spec (DASHBOARD_WIDTH 1312, DASHBOARD_HEIGHT 768, MAX_SCALE 1.25).

TopBar: inline SVG logo mark + "Alard Learning", tabs: Home (active), Subjects, Revise, Weak topics, Teacher; on the right a language switch (EN / हिं / Hinglish) and a text-initial avatar.

PageHeader (sketched first): title "Your study dashboard" and a pill "Semester 1".

Hero panel (full width, 300 tall): "XP earned this week", subtitle "Across all subjects", legend This week / Last week. Metric top right "240 XP" with change "18%" and "Last week 203 XP". Smooth line chart, days Mon to Sun, two samples per day, this week in --blue-4 and last week dashed --previous. Same smoothPath and gradient fill as the spec.

Row of four tiles (each 372 tall, same Tile structure):
1. "Syllabus progress": value "68%" change "9%", previous "59%". Stepped funnel with four stages: Learn 42, Practice 31, Challenge 19, Boss 6 (counts of topics reaching each stage). Same funnel/ramp/hatch code as PipelineTile.
2. "Subject mastery": value "5 subjects" with change "1" if you want a count, or the average mastery "54%"; striped stacked bar and a list of subjects with their mastered share. Use the real subject names from our question bank and put "Other" last as in LeadSourcesTile.
3. "Quiz accuracy": value "82%" change "6%", previous "77%". Seven columns for the last seven quizzes (Q1 to Q7), best score highlighted in --blue-4. Same pattern as TouchpointsTile.
4. "Study time by hour": value "42 min" change "12%", previous "37 min". 24 bars, evening hours (6 pm to midnight) in --blue-4 and the rest in --blue-2, legend "Evening" and "Other times". Same pattern as AfterHoursTile.

All values must come from the student's real saved progress (local storage) and the question bank data. The numbers above are only the sketch/demo values for development. A brand-new student with no progress sees zeros plus a clear "Start Level 1" button, and the pencil animation still plays.

## 4. Mobile layout (phones)
- Do not just shrink the desktop layout. Build a second layout with a fixed design width of 390: a single column with PageHeader, the XP chart panel (full width, ~240 tall), then the four tiles stacked, each full width. Scale it to the screen width only and let the page scroll vertically.
- Keep the Staggered order top to bottom, with the same 500 ms lead and 1500 ms stagger, or slightly faster on mobile if it feels slow.
- Use the same widgets with a width prop, so the engine sees the same structure. Use bottom tab navigation on mobile instead of the top tabs.

## 5. When and how the loading state runs
- Tie `ready` to real data: ready is true only when the question bank JSON and the saved progress have loaded. If loading is slow, the pencil lettering keeps breathing until the data arrives (this is what the engine does).
- Show the full pencil reveal on the first dashboard load of a session, and for later visits in the same session show only a fast state or none, so it never gets annoying.
- Respect prefers-reduced-motion (the engine already does this). Also skip the pencil animation and show a simple skeleton on low-end devices (for example navigator.hardwareConcurrency <= 4), because the engine uses SVG noise filters and many DOM measurements.
- Keep the Replay button (bottom right) behind a flag such as ?replay=1, so I can review the animation, and hide it for normal users.

## 6. Do not change
Do not change the game, quiz, lesson, teacher chat, voice or video features, the question bank, or the data schema. Phase 2 (only after I approve phase 1): reuse the same PlotReveal on the level map and lesson screens.

## 7. Process
1. Show me a short plan listing files to copy, files to change and any stack differences. Wait for my approval.
2. Implement phase 1 (desktop + mobile dashboard), run the build, and open the local address. Check that the animation plays and the Hindi text renders correctly. Tell me anything you could not verify.
3. Commit and push to origin main with clear messages. Never commit API keys.` (or test mobile layout in Chrome DevTools).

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

## How to Regenerate Voice Scripts, Audio & Captions

All 216 topics include `languages.en`, `languages.hi` (simple Devanagari Hindi), and `languages.hinglish` spoken scripts (`voice_script` + `ssml`) with pre-generated MP3 audio in `/public/audio/<id>/<lang>.mp3`.

1. **Regenerate MP3 audio after editing a topic's `voice_script` or `ssml`:**
   - **Free default (`edge-tts`, no API key required):**
     ```powershell
     .\.venv\Scripts\python.exe scripts\generate_audio.py --ids cse-ch1-q1 --force
     # Or regenerate an entire subject (cse, html, python):
     .\.venv\Scripts\python.exe scripts\generate_audio.py --subject cse --force
     ```
   - **Optional Google Cloud TTS Neural2 (`en-IN-Neural2-B` / `hi-IN-Neural2-B`):**
     Add `TTS_PROVIDER=gcloud` and `GOOGLE_TTS_API_KEY=...` to `.env` (gitignored), then run the same command.
2. **Optional LLM script regeneration (if `GEMINI_API_KEY` is set in `.env`):**
   ```bash
   node scripts/generate_multilang_content.mjs --ids cse-ch1-q1 --force
   ```
3. **Rebuild `/data/questions.json` to link updated audio & scripts:**
   ```bash
   npm run build:questions
   ```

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
