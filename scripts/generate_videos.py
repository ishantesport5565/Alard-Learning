import argparse
import asyncio
import json
import os
import re
import subprocess
import tempfile
import textwrap
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import edge_tts
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS_JSON = ROOT / "data" / "questions.json"
VIDEOS_DIR = ROOT / "public" / "videos"
FFMPEG_EXE = imageio_ffmpeg.get_ffmpeg_exe()

WIDTH, HEIGHT = 1280, 720
VOICE = "en-IN-PrabhatNeural"

SUBJECT_ACCENTS = {
    "Mathematics for Computer Science": ((99, 102, 241), (34, 211, 238)),   # Indigo -> Cyan
    "Web Application Development": ((16, 185, 129), (56, 189, 248)),        # Emerald -> Sky
    "Computer Programming (Python)": ((245, 158, 11), (244, 114, 182)),     # Amber -> Pink
}


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


FONT_TITLE = load_font(44, bold=True)
FONT_SUBTITLE = load_font(26, bold=True)
FONT_BODY = load_font(28, bold=False)
FONT_SMALL = load_font(21, bold=True)
FONT_TAG = load_font(20, bold=True)


def extract_voiceover(q: dict) -> str:
    script = q.get("video_script", "")
    match = re.search(r"Voiceover:\s*(.+)", script, flags=re.IGNORECASE | re.DOTALL)
    text = match.group(1).strip() if match else q.get("simple_explanation", "")
    # Clean characters that sound awkward in TTS
    text = text.replace("`", "").replace("*", "").replace("->", " to ").replace("!=", " not equal to ")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def draw_rounded_rect(draw: ImageDraw.ImageDraw, box, radius: int, fill, outline=None, width=2):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def draw_wrapped(draw: ImageDraw.ImageDraw, text: str, x: int, y: int, font, fill, max_chars: int = 58, line_gap: int = 10, max_lines: int = 8) -> int:
    lines = textwrap.wrap(text, width=max_chars)[:max_lines]
    cur_y = y
    for line in lines:
        draw.text((x, cur_y), line, font=font, fill=fill)
        bbox = draw.textbbox((x, cur_y), line, font=font)
        cur_y += (bbox[3] - bbox[1]) + line_gap
    return cur_y


def create_base_canvas(q: dict, step_label: str) -> tuple[Image.Image, ImageDraw.ImageDraw, tuple[int, int, int], tuple[int, int, int]]:
    c1, c2 = SUBJECT_ACCENTS.get(q["subject"], ((99, 102, 241), (34, 211, 238)))
    img = Image.new("RGB", (WIDTH, HEIGHT), (9, 13, 22))
    draw = ImageDraw.Draw(img)

    # Top accent bar
    draw.rectangle([0, 0, WIDTH, 10], fill=c1)
    draw.rectangle([WIDTH // 2, 0, WIDTH, 10], fill=c2)

    # Header pill: Subject & step
    draw_rounded_rect(draw, [64, 48, 700, 94], radius=22, fill=(20, 29, 47), outline=c1, width=2)
    subj_short = q["subject"].upper()
    draw.text((86, 59), subj_short[:46], font=FONT_TAG, fill=c2)

    # Right step badge
    draw_rounded_rect(draw, [980, 48, 1216, 94], radius=22, fill=(30, 41, 59), outline=c2, width=2)
    draw.text((1006, 59), step_label, font=FONT_TAG, fill=(248, 250, 252))

    # Footer branding
    draw.text((64, HEIGHT - 52), "Alard Learning · B.Tech Sem 1", font=FONT_SMALL, fill=(100, 116, 139))
    draw.text((980, HEIGHT - 52), q["id"], font=FONT_SMALL, fill=(100, 116, 139))
    return img, draw, c1, c2


def render_slides(q: dict, tmp_dir: Path) -> list[Path]:
    slides: list[Path] = []

    # Slide 1: Topic Intro
    img, draw, c1, c2 = create_base_canvas(q, "1 / 4 · INTRO")
    draw_rounded_rect(draw, [64, 150, 1216, 590], radius=32, fill=(15, 23, 42), outline=(51, 65, 85), width=2)
    draw.text((104, 195), q["chapter"], font=FONT_SUBTITLE, fill=c2)
    draw.text((104, 238), q["section"], font=FONT_SMALL, fill=(148, 163, 184))
    draw_wrapped(draw, q["topic"], 104, 300, FONT_TITLE, (255, 255, 255), max_chars=34, line_gap=14, max_lines=3)
    draw_wrapped(draw, q["question"].replace("\n", " "), 104, 480, FONT_SMALL, (203, 213, 225), max_chars=74, line_gap=8, max_lines=3)
    p1 = tmp_dir / "slide1.png"
    img.save(p1)
    slides.append(p1)

    # Slide 2: Simple Explanation
    img, draw, c1, c2 = create_base_canvas(q, "2 / 4 · CONCEPT")
    draw_rounded_rect(draw, [64, 136, 1216, 610], radius=32, fill=(15, 23, 42), outline=c1, width=2)
    draw.text((104, 170), "Simple Explanation", font=FONT_SUBTITLE, fill=c2)
    next_y = draw_wrapped(draw, q["simple_explanation"], 104, 224, FONT_BODY, (241, 245, 249), max_chars=58, line_gap=12, max_lines=6)
    if q.get("missing_basics"):
        mb = q["missing_basics"][0]
        box_y = max(next_y + 16, 455)
        if box_y < 540:
            draw_rounded_rect(draw, [104, box_y, 1176, 585], radius=20, fill=(30, 41, 59), outline=(71, 85, 105), width=1)
            draw_wrapped(draw, f"Basic Note — {mb['term']}: {mb['explanation']}", 124, box_y + 16, FONT_SMALL, (186, 230, 253), max_chars=74, line_gap=6, max_lines=3)
    p2 = tmp_dir / "slide2.png"
    img.save(p2)
    slides.append(p2)

    # Slide 3: Real-Life & Funny Analogy
    img, draw, c1, c2 = create_base_canvas(q, "3 / 4 · EXAMPLE")
    draw_rounded_rect(draw, [64, 136, 1216, 360], radius=28, fill=(13, 35, 32), outline=(16, 185, 129), width=2)
    draw.text((104, 160), "Real-Life Use Case", font=FONT_SUBTITLE, fill=(110, 231, 183))
    draw_wrapped(draw, q["real_life_example"], 104, 206, FONT_BODY, (236, 253, 245), max_chars=60, line_gap=10, max_lines=4)

    draw_rounded_rect(draw, [64, 386, 1216, 610], radius=28, fill=(40, 18, 36), outline=(244, 114, 182), width=2)
    draw.text((104, 410), "Memory Hook (Funny Analogy)", font=FONT_SUBTITLE, fill=(249, 168, 212))
    draw_wrapped(draw, q["funny_example"], 104, 456, FONT_BODY, (253, 242, 248), max_chars=60, line_gap=10, max_lines=4)
    p3 = tmp_dir / "slide3.png"
    img.save(p3)
    slides.append(p3)

    # Slide 4: Exam Key Points
    img, draw, c1, c2 = create_base_canvas(q, "4 / 4 · RECAP")
    draw_rounded_rect(draw, [64, 136, 1216, 610], radius=32, fill=(15, 23, 42), outline=c2, width=2)
    draw.text((104, 170), "Quick Revision Points", font=FONT_SUBTITLE, fill=c2)
    cur_y = 228
    for pt in q.get("key_points", [])[:4]:
        cur_y = draw_wrapped(draw, f"• {pt}", 104, cur_y, FONT_BODY, (241, 245, 249), max_chars=58, line_gap=8, max_lines=2)
        cur_y += 12
    p4 = tmp_dir / "slide4.png"
    img.save(p4)
    slides.append(p4)

    return slides


async def synthesize_tts(text: str, out_mp3: Path):
    communicate = edge_tts.Communicate(text, VOICE, rate="+6%")
    await communicate.save(str(out_mp3))


def get_audio_duration(mp3_path: Path) -> float:
    res = subprocess.run(
        [FFMPEG_EXE, "-i", str(mp3_path)],
        capture_output=True,
        text=True,
    )
    match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", res.stderr)
    if not match:
        return 35.0
    h, m, s = float(match.group(1)), float(match.group(2)), float(match.group(3))
    return max(10.0, h * 3600 + m * 60 + s)


def build_single_video(q: dict, force: bool = False) -> tuple[str, str]:
    qid = q["id"]
    out_mp4 = VIDEOS_DIR / f"{qid}.mp4"
    if out_mp4.exists() and not force and out_mp4.stat().st_size > 10_000:
        return qid, "skipped"

    voice_text = extract_voiceover(q)
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        mp3_path = tmp_dir / "voice.mp3"

        # Retry TTS up to 3 times on transient network hiccups
        last_err = None
        for attempt in range(3):
            try:
                asyncio.run(synthesize_tts(voice_text, mp3_path))
                last_err = None
                break
            except Exception as exc:
                last_err = exc
        if last_err is not None:
            raise RuntimeError(f"TTS failed for {qid}: {last_err}")

        duration = get_audio_duration(mp3_path)
        slides = render_slides(q, tmp_dir)

        # Split duration proportionally across 4 slides (20%, 35%, 25%, 20%)
        weights = [0.20, 0.35, 0.25, 0.20]
        concat_txt = tmp_dir / "slides.txt"
        lines = []
        for slide, w in zip(slides, weights):
            lines.append(f"file '{slide.as_posix()}'")
            lines.append(f"duration {duration * w:.2f}")
        lines.append(f"file '{slides[-1].as_posix()}'")
        concat_txt.write_text("\n".join(lines), encoding="utf-8")

        cmd = [
            FFMPEG_EXE,
            "-y",
            "-f", "concat",
            "-safe", "0",
            "-i", str(concat_txt),
            "-i", str(mp3_path),
            "-c:v", "libx264",
            "-preset", "fast",
            "-tune", "stillimage",
            "-crf", "28",
            "-pix_fmt", "yuv420p",
            "-r", "12",
            "-c:a", "aac",
            "-b:a", "96k",
            "-shortest",
            "-movflags", "+faststart",
            str(out_mp4),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode != 0:
            raise RuntimeError(f"ffmpeg failed for {qid}: {proc.stderr[-400:]}")

    return qid, f"{out_mp4.stat().st_size // 1024} KB ({duration:.1f}s)"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ids", help="Comma-separated question IDs to generate")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    bank = json.loads(QUESTIONS_JSON.read_text(encoding="utf-8"))
    questions = bank["questions"]

    if args.ids:
        wanted = {x.strip() for x in args.ids.split(",") if x.strip()}
        questions = [q for q in questions if q["id"] in wanted]

    print(f"Generating {len(questions)} video(s) with {args.workers} worker(s)...")
    done = 0
    failed = []

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(build_single_video, q, args.force): q["id"] for q in questions}
        for fut in as_completed(futures):
            qid = futures[fut]
            done += 1
            try:
                _, info = fut.result()
                print(f"[{done}/{len(questions)}] {qid}: {info}", flush=True)
            except Exception as exc:
                failed.append((qid, str(exc)))
                print(f"[{done}/{len(questions)}] FAILED {qid}: {exc}", flush=True)

    if failed:
        print(f"\nCompleted with {len(failed)} failure(s):")
        for qid, err in failed:
            print(f"  - {qid}: {err}")
        raise SystemExit(1)
    print("\nAll requested videos generated successfully!")


if __name__ == "__main__":
    main()
