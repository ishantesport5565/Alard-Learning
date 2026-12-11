/**
 * Developer-side script to generate English, Hindi (Devanagari), and Hinglish
 * explanations, 7-step interactive video_steps, voice_script, SSML, captions,
 * and Quick Check checkpoint items using Gemini API.
 *
 * Strictly uses only facts already present in each question bank item.
 *
 * Usage:
 *   node scripts/generate_multilang_content.mjs --ids cse-ch1-q1
 *   node scripts/generate_multilang_content.mjs --subject cse
 *   node scripts/generate_multilang_content.mjs --all
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SUBJECTS_DIR = path.join(ROOT, "data", "subjects");

function loadDotEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { ids: null, subject: null, all: false, force: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--ids") out.ids = new Set(args[++i].split(","));
    else if (args[i] === "--subject") out.subject = args[++i];
    else if (args[i] === "--all") out.all = true;
    else if (args[i] === "--force") out.force = true;
  }
  return out;
}

function collectJsonFiles(subjectFilter) {
  const out = [];
  for (const dir of fs.readdirSync(SUBJECTS_DIR)) {
    if (subjectFilter && dir.toLowerCase() !== subjectFilter.toLowerCase()) continue;
    const fullDir = path.join(SUBJECTS_DIR, dir);
    if (!fs.statSync(fullDir).isDirectory()) continue;
    for (const file of fs.readdirSync(fullDir)) {
      if (file.endsWith(".json")) out.push(path.join(fullDir, file));
    }
  }
  return out.sort();
}

async function generateForQuestion(q, apiKey) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = `You are Aarav, a warm, friendly B.Tech senior tutor creating 3-language learning content (en, hi, hinglish) for ONE question from our fixed question bank.

STRICT RULES:
- Use ONLY facts in the source question below. Never invent new syllabus facts.
- Language modes:
  1) "en": Simple, warm everyday English. Short sentences.
  2) "hi": Simple Devanagari Hindi using everyday spoken words (NEVER textbook/Google-Translate Hindi). Keep technical terms in English (e.g. "sample space", "variable") and explain each term in simple Hindi the first time it appears.
  3) "hinglish": Natural college-senior Hinglish (Hindi sentence flow in Roman script + English tech terms, e.g., "Dekho, simple sa funda hai... Samajh aaya?").
- Voice scripts MUST sound spoken out loud (short sentences, natural pauses, check-ins like "Samajh aaya?" / "Got it?"), NOT verbatim copies of the written explanation.
- Return valid JSON matching this exact shape:
{
  "en": { ... },
  "hi": { ... },
  "hinglish": { ... }
}
Each language object MUST contain:
- "simple_explanation": string
- "missing_basics": [{ "term": string, "explanation": string }]
- "real_life_example": string
- "funny_example": string
- "exam_answer": string
- "key_points": string[] (3-5 bullets)
- "game_explanations": { "<game_question_id>": string }
- "voice_script": string (full spoken script combining the 6 spoken steps)
- "ssml": string (valid <speak>...</speak> with <break time="350ms"/> and <prosody rate="92%"> on key terms)
- "video_steps": array of EXACTLY 7 objects in order with step_name:
  "hook", "what_is_it", "real_life", "funny", "exam_point", "quick_check", "recap".
  Each step has: { "step_name", "label", "start_seconds": 0, "end_seconds": 10, "on_screen_text" (max 14 words, punchy), "visual_description" (prompt for AI video/image tool), "voice_script" (empty "" for quick_check), "caption" (1-2 short lines), "highlight_terms": string[] }.
- "checkpoint": { "question": string, "options": [string, string, string, string], "correct_option": number (0-3), "explanation": string }

SOURCE QUESTION:
${JSON.stringify(q, null, 2)}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Empty Gemini response");
  return JSON.parse(rawText);
}

async function main() {
  loadDotEnv();
  const args = parseArgs();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY in .env");
    process.exit(1);
  }

  const files = collectJsonFiles(args.subject);
  let count = 0;

  for (const file of files) {
    const items = JSON.parse(fs.readFileSync(file, "utf8"));
    let dirty = false;

    for (const q of items) {
      if (args.ids && !args.ids.has(q.id)) continue;
      if (!args.all && !args.ids && !args.subject) continue;
      if (q.languages?.en && q.languages?.hi && q.languages?.hinglish && !args.force) {
        continue;
      }

      console.log(`Generating EN/HI/Hinglish for ${q.id} (${q.topic})...`);
      q.languages = await generateForQuestion(q, apiKey);
      dirty = true;
      count++;
    }

    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(items, null, 2) + "\n", "utf8");
    }
  }

  console.log(`Done. Updated ${count} question(s). Run generate_audio.py and npm run build:questions next.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
