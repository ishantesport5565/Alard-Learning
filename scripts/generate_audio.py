"""
Pre-generate natural neural TTS audio (MP3) for Alard-Learning topics
in English (en), Hindi (hi), and Hinglish (hinglish).

Default provider: edge-tts ($0 free, no API key required):
  Male voices (default):
    - en:       en-US-BrianMultilingualNeural (warm conversational tutor)
    - hi:       hi-IN-MadhurNeural (+4% rate, -3Hz pitch)
    - hinglish: hi-IN-MadhurNeural (+3% rate, -2Hz pitch)
  Female voices (--gender female):
    - en:       en-IN-NeerjaExpressiveNeural
    - hi:       hi-IN-SwaraNeural
    - hinglish: hi-IN-SwaraNeural

Optional paid/free-tier upgrade:
  Set TTS_PROVIDER=gcloud and GOOGLE_TTS_API_KEY in .env to use
  Google Cloud Text-to-Speech Neural2 with full SSML.

Usage:
  .\\.venv\\Scripts\\python.exe scripts\\generate_audio.py --ids cse-ch1-q1
  .\\.venv\\Scripts\\python.exe scripts\\generate_audio.py --subject cse
  .\\.venv\\Scripts\\python.exe scripts\\generate_audio.py --all
"""

import argparse
import asyncio
import base64
import json
import os
import re
import subprocess
import tempfile
import urllib.request
from pathlib import Path

import edge_tts
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS_DIR = ROOT / "data" / "subjects"
AUDIO_DIR = ROOT / "public" / "audio"

EDGE_VOICES = {
    "male": {
        "en": ("en-US-BrianMultilingualNeural", "+0%", "+0Hz"),
        "hi": ("hi-IN-MadhurNeural", "+4%", "-3Hz"),
        "hinglish": ("hi-IN-MadhurNeural", "+3%", "-2Hz"),
    },
    "female": {
        "en": ("en-IN-NeerjaExpressiveNeural", "+0%", "+0Hz"),
        "hi": ("hi-IN-SwaraNeural", "+0%", "+0Hz"),
        "hinglish": ("hi-IN-SwaraNeural", "+0%", "+0Hz"),
    },
}


def split_sentences(text: str) -> list[str]:
    clean = re.sub(r"<[^>]+>", " ", text)
    clean = re.sub(r"\s+", " ", clean).strip()
    parts = re.findall(r"[^.!?।]+[.!?।]*", clean)
    return [p.strip() for p in parts if p.strip()]


def clean_for_speech(text: str) -> str:
    s = re.sub(r"<[^>]+>", " ", text)
    s = s.replace('"', "").replace("'", "")
    s = re.sub(r"\s*\*\s*", " times ", s)
    s = re.sub(r"\s*\+\s*", " plus ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s or "..."

GCLOUD_VOICES = {
    "en": ("en-IN", "en-IN-Neural2-B"),
    "hi": ("hi-IN", "hi-IN-Neural2-B"),
    "hinglish": ("hi-IN", "hi-IN-Neural2-B"),
}


def get_mp3_duration(ffmpeg_exe: str, path: Path) -> float:
    proc = subprocess.run(
        [ffmpeg_exe, "-i", str(path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    match = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", proc.stderr)
    if not match:
        return 0.0
    hours, mins, secs = match.groups()
    return int(hours) * 3600 + int(mins) * 60 + float(secs)


async def synth_edge(
    text: str,
    voice_cfg: tuple[str, str, str],
    out_mp3: Path,
    retries: int = 3,
) -> None:
    voice, rate, pitch = voice_cfg
    clean = re.sub(r"<[^>]+>", " ", text)
    clean = re.sub(r"\s+", " ", clean).strip()
    if not clean:
        clean = "..."
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            communicate = edge_tts.Communicate(clean, voice, rate=rate, pitch=pitch)
            await communicate.save(str(out_mp3))
            if out_mp3.exists() and out_mp3.stat().st_size > 500:
                return
        except Exception as exc:
            last_err = exc
            await asyncio.sleep(1.5 * attempt)
    raise RuntimeError(f"edge-tts failed after {retries} attempts: {last_err}")


def synth_gcloud(ssml_or_text: str, lang: str, out_mp3: Path) -> None:
    api_key = os.environ.get("GOOGLE_TTS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GOOGLE_TTS_API_KEY is not set for TTS_PROVIDER=gcloud")

    language_code, voice_name = GCLOUD_VOICES[lang]
    is_ssml = ssml_or_text.strip().startswith("<speak>")
    payload = {
        "input": {"ssml": ssml_or_text} if is_ssml else {"text": ssml_or_text},
        "voice": {"languageCode": language_code, "name": voice_name},
        "audioConfig": {
            "audioEncoding": "MP3",
            "speakingRate": 0.96,
            "sampleRateHertz": 24000,
        },
    }
    req = urllib.request.Request(
        f"https://texttospeech.googleapis.com/v1/text:synthesize?key={api_key}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    audio_bytes = base64.b64decode(data["audioContent"])
    out_mp3.write_bytes(audio_bytes)


async def generate_for_language(
    ffmpeg_exe: str,
    topic_id: str,
    lang: str,
    lang_data: dict,
    provider: str,
    force: bool,
) -> bool:
    out_dir = AUDIO_DIR / topic_id
    out_dir.mkdir(parents=True, exist_ok=True)
    out_mp3 = out_dir / f"{lang}.mp3"

    steps = lang_data.get("video_steps") or []
    full_ssml = (lang_data.get("ssml") or "").strip()
    full_voice_script = (lang_data.get("voice_script") or "").strip()

    if not steps and not full_ssml and not full_voice_script:
        return False

    if out_mp3.exists() and out_mp3.stat().st_size > 5000 and not force:
        return False

    # Voice-only mode (when no video_steps exist): synthesize sentence-by-sentence with natural 280ms pauses
    if not steps:
        if provider == "gcloud" and full_ssml:
            synth_gcloud(full_ssml, lang, out_mp3)
            dur = round(get_mp3_duration(ffmpeg_exe, out_mp3), 2)
            lang_data["audio_file"] = f"/audio/{topic_id}/{lang}.mp3"
            lang_data["audio_duration_seconds"] = dur
            sentences = split_sentences(full_voice_script or full_ssml)
            if sentences and dur > 0:
                step_dur = dur / len(sentences)
                lang_data["sentence_timings"] = [
                    {
                        "start_seconds": round(i * step_dur, 2),
                        "end_seconds": round((i + 1) * step_dur, 2),
                        "text": st,
                    }
                    for i, st in enumerate(sentences)
                ]
            return True

        sentences = split_sentences(full_voice_script or full_ssml)
        if not sentences:
            return False

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            sil = tmp_path / "sil.mp3"
            subprocess.run(
                [
                    ffmpeg_exe, "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                    "-t", "0.28", "-c:a", "libmp3lame", "-b:a", "48k", str(sil),
                ],
                check=True,
                capture_output=True,
            )

            parts = []
            timings = []
            cursor = 0.0
            for idx, st in enumerate(sentences):
                seg = tmp_path / f"seg_{idx}.mp3"
                spoken = clean_for_speech(st)
                if provider == "gcloud":
                    synth_gcloud(spoken, lang, seg)
                else:
                    await synth_edge(spoken, EDGE_VOICES["male"][lang], seg)

                seg_dur = get_mp3_duration(ffmpeg_exe, seg)
                if seg_dur <= 0.1:
                    seg_dur = 2.0

                timings.append(
                    {
                        "start_seconds": round(cursor, 2),
                        "end_seconds": round(cursor + seg_dur, 2),
                        "text": st,
                    }
                )
                parts.append(seg)
                cursor += seg_dur
                if idx < len(sentences) - 1:
                    parts.append(sil)
                    cursor += 0.28

            concat_list = tmp_path / "concat.txt"
            concat_list.write_text(
                "\n".join(f"file '{p.as_posix()}'" for p in parts),
                encoding="utf-8",
            )
            subprocess.run(
                [
                    ffmpeg_exe, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
                    "-c:a", "libmp3lame", "-b:a", "64k", "-ar", "24000", "-ac", "1", str(out_mp3),
                ],
                check=True,
                capture_output=True,
            )

        lang_data["audio_file"] = f"/audio/{topic_id}/{lang}.mp3"
        lang_data["audio_duration_seconds"] = round(cursor, 2)
        lang_data["sentence_timings"] = timings
        return True

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        spoken_segments = []
        cursor = 0.0
        new_captions = []

        for idx, step in enumerate(steps):
            step_name = step.get("step_name", "")
            if step_name == "quick_check":
                # Quick check pauses right at cursor (0s audio in track; interactive UI handles it)
                step["start_seconds"] = round(cursor, 2)
                step["end_seconds"] = round(cursor, 2)
                continue

            spoken = (step.get("voice_script") or "").strip()
            if not spoken:
                step["start_seconds"] = round(cursor, 2)
                step["end_seconds"] = round(cursor, 2)
                continue

            seg_file = tmp_path / f"step_{idx}.mp3"
            if provider == "gcloud":
                synth_gcloud(spoken, lang, seg_file)
            else:
                await synth_edge(spoken, EDGE_VOICES["male"][lang], seg_file)

            dur = get_mp3_duration(ffmpeg_exe, seg_file)
            if dur <= 0.1:
                dur = 4.0

            step["start_seconds"] = round(cursor, 2)
            step["end_seconds"] = round(cursor + dur, 2)

            caption_text = (step.get("caption") or spoken).strip()
            new_captions.append(
                {
                    "start_seconds": round(cursor, 2),
                    "end_seconds": round(cursor + dur, 2),
                    "text": caption_text,
                    "highlight_terms": step.get("highlight_terms", []),
                }
            )

            spoken_segments.append(seg_file)
            cursor += dur

        if not spoken_segments:
            return False

        concat_list = tmp_path / "concat.txt"
        concat_list.write_text(
            "\n".join(f"file '{seg.as_posix()}'" for seg in spoken_segments),
            encoding="utf-8",
        )

        subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-c:a",
                "libmp3lame",
                "-b:a",
                "48k",
                "-ar",
                "24000",
                "-ac",
                "1",
                str(out_mp3),
            ],
            check=True,
            capture_output=True,
        )

        lang_data["audio_file"] = f"/audio/{topic_id}/{lang}.mp3"
        if new_captions:
            lang_data["captions"] = new_captions
        return True


def load_dotenv() -> None:
    env_path = ROOT / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        trimmed = line.strip()
        if not trimmed or trimmed.startswith("#") or "=" not in trimmed:
            continue
        k, v = trimmed.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and not os.environ.get(k):
            os.environ[k] = v


async def run(args: argparse.Namespace) -> None:
    load_dotenv()
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    default_provider = "gcloud" if os.environ.get("GOOGLE_TTS_API_KEY", "").strip() else "edge"
    provider = os.environ.get("TTS_PROVIDER", default_provider).strip().lower()
    target_ids = set(args.ids.split(",")) if args.ids else None

    json_files = sorted(SUBJECTS_DIR.rglob("*.json"))
    if args.subject:
        json_files = [p for p in json_files if p.parent.name.lower() == args.subject.lower()]

    total_generated = 0
    for jf in json_files:
        items = json.loads(jf.read_text(encoding="utf-8"))
        changed = False
        for q in items:
            qid = q["id"]
            if target_ids is not None and qid not in target_ids:
                continue
            langs = q.get("languages")
            if not isinstance(langs, dict):
                continue

            for lang in ("en", "hi", "hinglish"):
                if lang not in langs:
                    continue
                did_gen = await generate_for_language(
                    ffmpeg_exe, qid, lang, langs[lang], provider, args.force
                )
                if did_gen:
                    changed = True
                    total_generated += 1
                    size_kb = (AUDIO_DIR / qid / f"{lang}.mp3").stat().st_size // 1024
                    print(f"[OK] {qid} ({lang}) -> {size_kb} KB")

        if changed:
            jf.write_text(
                json.dumps(items, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )

    print(f"Done. Generated {total_generated} audio file(s) using provider={provider}.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate EN/HI/Hinglish teacher audio.")
    parser.add_argument("--ids", help="Comma-separated question IDs (e.g. cse-ch1-q1)")
    parser.add_argument("--subject", help="Subject folder name (cse, html, python)")
    parser.add_argument("--all", action="store_true", help="Process all subjects")
    parser.add_argument("--force", action="store_true", help="Overwrite existing MP3s")
    args = parser.parse_args()
    asyncio.run(run(args))


if __name__ == "__main__":
    main()
