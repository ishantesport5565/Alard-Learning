# Alard Learning

Mobile-first, offline-capable PWA exam-prep game and AI tutor for first-semester B.Tech students.

> **Status:** Project scaffold initialized with an empty question bank placeholder (`/data/questions.json`).

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS (dark-mode first, mobile touch-friendly)
- **Offline Support:** Web App Manifest + Service Worker (`/public/sw.js`)
- **AI Teacher:** Server-side `/api/teacher` route powered by Google Gemini (`@google/genai`), designed with a swappable provider layer (`src/lib/ai/`)
- **Progress Persistence:** Local device storage (`localStorage`)

## Local Setup (Skeleton)
1. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`.
2. Install dependencies: `npm install`
3. Run locally: `npm run dev`

*(Full documentation for updating `/data/questions.json`, adding topic videos, regenerating data, and deploying to Vercel will be completed in the final milestone.)*
