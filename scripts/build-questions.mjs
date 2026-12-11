import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SUBJECTS_DIR = path.join(ROOT, "data", "subjects");
const OUT_FILE = path.join(ROOT, "data", "questions.json");

const DIR_ORDER = ["cse", "html", "python"];

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`Validation error: ${msg}`);
  }
}

function validateQuestion(q, seenIds) {
  const requiredStrings = [
    "id",
    "question",
    "subject",
    "chapter",
    "section",
    "topic",
    "simple_explanation",
    "real_life_example",
    "funny_example",
    "exam_answer",
    "video_title",
    "video_script",
  ];
  for (const field of requiredStrings) {
    assert(
      typeof q[field] === "string" && q[field].trim().length > 0,
      `Question ${q.id || "<unknown>"} missing non-empty string "${field}"`
    );
  }
  assert(!seenIds.has(q.id), `Duplicate question id "${q.id}"`);
  seenIds.add(q.id);

  assert(typeof q.order === "number", `${q.id}: order must be a number`);
  assert(
    q.marks === null || typeof q.marks === "number",
    `${q.id}: marks must be null or number`
  );
  assert(
    Array.isArray(q.prerequisites),
    `${q.id}: prerequisites must be an array`
  );
  assert(
    Array.isArray(q.missing_basics),
    `${q.id}: missing_basics must be an array`
  );
  for (const mb of q.missing_basics) {
    assert(
      typeof mb.term === "string" &&
        mb.term.trim() &&
        typeof mb.explanation === "string" &&
        mb.explanation.trim(),
      `${q.id}: invalid missing_basics item`
    );
  }
  assert(
    Array.isArray(q.key_points) &&
      q.key_points.length >= 3 &&
      q.key_points.length <= 5,
    `${q.id}: key_points must have 3-5 items (got ${q.key_points?.length})`
  );
  assert(
    Array.isArray(q.game_questions) &&
      q.game_questions.length >= 3 &&
      q.game_questions.length <= 5,
    `${q.id}: game_questions must have 3-5 items (got ${q.game_questions?.length})`
  );

  for (const gq of q.game_questions) {
    assert(
      typeof gq.id === "string" &&
        typeof gq.prompt === "string" &&
        gq.prompt.trim() &&
        typeof gq.explanation === "string" &&
        gq.explanation.trim(),
      `${q.id}: invalid game_question base fields`
    );
    if (gq.type === "mcq") {
      assert(
        Array.isArray(gq.options) &&
          gq.options.length >= 2 &&
          typeof gq.answer_index === "number" &&
          gq.answer_index >= 0 &&
          gq.answer_index < gq.options.length,
        `${q.id}/${gq.id}: invalid mcq`
      );
    } else if (gq.type === "true_false") {
      assert(
        typeof gq.answer === "boolean",
        `${q.id}/${gq.id}: invalid true_false`
      );
    } else if (gq.type === "match") {
      assert(
        Array.isArray(gq.pairs) && gq.pairs.length >= 2,
        `${q.id}/${gq.id}: invalid match pairs`
      );
    } else if (gq.type === "fill_blank") {
      assert(
        Array.isArray(gq.acceptable_answers) && gq.acceptable_answers.length >= 1,
        `${q.id}/${gq.id}: invalid fill_blank`
      );
    } else {
      throw new Error(
        `${q.id}/${gq.id}: unknown game_question type "${gq.type}"`
      );
    }
  }

  assert(
    typeof q.video_file === "string",
    `${q.id}: video_file must be a string (can be "")`
  );
  assert(
    typeof q.video_duration_seconds === "number" && q.video_duration_seconds > 0,
    `${q.id}: video_duration_seconds must be > 0`
  );
}

function collectJsonFiles() {
  if (!fs.existsSync(SUBJECTS_DIR)) return [];
  const entries = fs.readdirSync(SUBJECTS_DIR, { withFileTypes: true });
  const subdirs = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort((a, b) => {
      const ia = DIR_ORDER.indexOf(a);
      const ib = DIR_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

  const files = [];
  for (const dir of subdirs) {
    const fullDir = path.join(SUBJECTS_DIR, dir);
    const jsonFiles = fs
      .readdirSync(fullDir)
      .filter((f) => f.endsWith(".json"))
      .sort((a, b) => a.localeCompare(b));
    for (const jf of jsonFiles) {
      files.push(path.join(fullDir, jf));
    }
  }
  return files;
}

function main() {
  const files = collectJsonFiles();
  if (files.length === 0) {
    console.log("No subject JSON files found in data/subjects.");
    return;
  }

  const allQuestions = [];
  const seenIds = new Set();
  const subjects = [];
  const videosDir = path.join(ROOT, "public", "videos");
  const audioDir = path.join(ROOT, "public", "audio");

  for (const filePath of files) {
    const raw = fs.readFileSync(filePath, "utf8");
    const items = JSON.parse(raw);
    assert(Array.isArray(items), `${filePath} must export a JSON array`);
    for (const q of items) {
      const localMp4 = path.join(videosDir, `${q.id}.mp4`);
      if ((!q.video_file || !q.video_file.trim()) && fs.existsSync(localMp4)) {
        q.video_file = `/videos/${q.id}.mp4`;
      }
      if (q.languages && typeof q.languages === "object") {
        for (const lang of ["en", "hi", "hinglish"]) {
          const entry = q.languages[lang];
          if (entry && typeof entry === "object") {
            const localMp3 = path.join(audioDir, q.id, `${lang}.mp3`);
            if ((!entry.audio_file || !entry.audio_file.trim()) && fs.existsSync(localMp3)) {
              entry.audio_file = `/audio/${q.id}/${lang}.mp3`;
            }
          }
        }
      }
      validateQuestion(q, seenIds);
      if (!subjects.includes(q.subject)) {
        subjects.push(q.subject);
      }
      allQuestions.push(q);
    }
  }

  for (const q of allQuestions) {
    for (const prereqId of q.prerequisites) {
      assert(
        seenIds.has(prereqId),
        `${q.id}: prerequisite "${prereqId}" does not exist`
      );
      assert(prereqId !== q.id, `${q.id}: cannot depend on itself`);
    }
  }

  const output = {
    version: "1.0.0",
    updated_at: new Date().toISOString(),
    subjects,
    questions: allQuestions,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(
    `Built ${OUT_FILE} with ${allQuestions.length} questions across ${subjects.length} subjects.`
  );
}

main();
