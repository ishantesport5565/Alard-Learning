"use client";

import type {
  SketchArchetype,
  SketchHotspot,
  StoryScene,
} from "@/lib/video/storyboard";

interface SketchCanvasProps {
  scene: StoryScene;
  archetype: SketchArchetype;
  sceneProgress: number; // 0..1 continuous within current scene
  elapsedMs: number;
  isPlaying: boolean;
  activeHotspot: SketchHotspot | null;
  onSelectHotspot: (hotspot: SketchHotspot | null) => void;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function strokeReveal(progress: number, start: number, span: number, length = 320) {
  const local = clamp01((progress - start) / Math.max(0.05, span));
  return {
    strokeDasharray: length,
    strokeDashoffset: Math.round(length * (1 - local)),
    opacity: local > 0.02 ? 1 : 0.15,
  };
}

function renderArchetypeSketch(
  archetype: SketchArchetype,
  nodes: string[],
  p: number
) {
  const n0 = nodes[0] || "Input";
  const n1 = nodes[1] || "Rule";
  const n2 = nodes[2] || "Output";

  switch (archetype) {
    case "variables_memory":
    case "code_io":
      return (
        <g>
          {/* Box 1: Variable / Input */}
          <rect
            x="48"
            y="62"
            width="126"
            height="68"
            rx="12"
            fill="var(--card)"
            stroke="var(--plot)"
            strokeWidth="2.6"
            {...strokeReveal(p, 0.02, 0.28, 420)}
          />
          <text
            x="111"
            y="88"
            textAnchor="middle"
            className="fill-plot text-[11px] font-bold"
            opacity={clamp01((p - 0.1) * 4)}
          >
            MEMORY / INPUT
          </text>
          <text
            x="111"
            y="110"
            textAnchor="middle"
            className="fill-ink text-[12px] font-extrabold"
            opacity={clamp01((p - 0.15) * 4)}
          >
            {n0.slice(0, 16)}
          </text>

          {/* Hand-drawn curved arrow 1 -> 2 */}
          <path
            d="M 180 96 Q 214 78 242 96"
            fill="none"
            stroke="var(--amber)"
            strokeWidth="2.8"
            strokeLinecap="round"
            {...strokeReveal(p, 0.25, 0.2, 110)}
          />
          <path
            d="M 234 89 L 245 96 L 234 103"
            fill="none"
            stroke="var(--amber)"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity={clamp01((p - 0.38) * 6)}
          />

          {/* Box 2: Processing / Rule */}
          <rect
            x="250"
            y="54"
            width="140"
            height="84"
            rx="14"
            fill="var(--well)"
            stroke="var(--ink)"
            strokeWidth="2.4"
            strokeDasharray="6 4"
            opacity={clamp01((p - 0.35) * 3.5)}
          />
          <text
            x="320"
            y="88"
            textAnchor="middle"
            className="fill-mid text-[10px] font-bold"
            opacity={clamp01((p - 0.42) * 4)}
          >
            HOW IT WORKS
          </text>
          <text
            x="320"
            y="110"
            textAnchor="middle"
            className="fill-ink text-[12px] font-extrabold"
            opacity={clamp01((p - 0.48) * 4)}
          >
            {n1.slice(0, 18)}
          </text>

          {/* Arrow 2 -> 3 */}
          <path
            d="M 396 96 Q 428 112 456 96"
            fill="none"
            stroke="var(--positive)"
            strokeWidth="2.8"
            strokeLinecap="round"
            {...strokeReveal(p, 0.56, 0.2, 110)}
          />
          <path
            d="M 448 89 L 459 96 L 448 103"
            fill="none"
            stroke="var(--positive)"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity={clamp01((p - 0.68) * 6)}
          />

          {/* Box 3: Result */}
          <rect
            x="466"
            y="62"
            width="126"
            height="68"
            rx="12"
            fill="var(--positive-soft)"
            stroke="var(--positive)"
            strokeWidth="2.8"
            {...strokeReveal(p, 0.66, 0.25, 420)}
          />
          <text
            x="529"
            y="88"
            textAnchor="middle"
            className="fill-positive text-[11px] font-bold"
            opacity={clamp01((p - 0.72) * 5)}
          >
            RESULT
          </text>
          <text
            x="529"
            y="110"
            textAnchor="middle"
            className="fill-ink text-[12px] font-extrabold"
            opacity={clamp01((p - 0.78) * 5)}
          >
            {n2.slice(0, 16)}
          </text>
        </g>
      );

    case "html_dom":
    case "css_box":
      return (
        <g>
          {/* Browser / Box Model Frame */}
          <rect
            x="90"
            y="38"
            width="460"
            height="136"
            rx="14"
            fill="var(--card)"
            stroke="var(--plot)"
            strokeWidth="2.5"
            {...strokeReveal(p, 0.04, 0.3, 1200)}
          />
          <line
            x1="90"
            y1="66"
            x2="550"
            y2="66"
            stroke="var(--line)"
            strokeWidth="2"
            opacity={clamp01((p - 0.15) * 4)}
          />
          <circle cx="114" cy="52" r="5" fill="var(--amber)" />
          <circle cx="132" cy="52" r="5" fill="var(--plot)" />
          <circle cx="150" cy="52" r="5" fill="var(--positive)" />

          {/* Inner nested layer */}
          <rect
            x="130"
            y="82"
            width="380"
            height="74"
            rx="10"
            fill="var(--well)"
            stroke="var(--amber)"
            strokeWidth="2.4"
            strokeDasharray="7 4"
            opacity={clamp01((p - 0.3) * 3.5)}
          />
          <text
            x="320"
            y="107"
            textAnchor="middle"
            className="fill-plot font-mono text-[13px] font-extrabold"
            opacity={clamp01((p - 0.42) * 4)}
          >
            {archetype === "html_dom" ? `<${n0.slice(0, 18)}>` : `box { ${n0.slice(0, 16)} }`}
          </text>
          <text
            x="320"
            y="134"
            textAnchor="middle"
            className="fill-ink text-[12px] font-semibold"
            opacity={clamp01((p - 0.58) * 4)}
          >
            {n1.slice(0, 26)} → {n2.slice(0, 20)}
          </text>
        </g>
      );

    case "graph_nodes":
    case "tree_hierarchy":
      return (
        <g>
          {/* Edges drawn progressively */}
          <line
            x1="320"
            y1="56"
            x2="176"
            y2="132"
            stroke="var(--plot)"
            strokeWidth="2.8"
            {...strokeReveal(p, 0.18, 0.25, 220)}
          />
          <line
            x1="320"
            y1="56"
            x2="464"
            y2="132"
            stroke="var(--plot)"
            strokeWidth="2.8"
            {...strokeReveal(p, 0.35, 0.25, 220)}
          />
          {archetype === "graph_nodes" && (
            <line
              x1="176"
              y1="132"
              x2="464"
              y2="132"
              stroke="var(--amber)"
              strokeWidth="2.4"
              strokeDasharray="6 4"
              opacity={clamp01((p - 0.55) * 4)}
            />
          )}

          {/* Root / Node A */}
          <circle
            cx="320"
            cy="56"
            r="26"
            fill="var(--card)"
            stroke="var(--plot)"
            strokeWidth="2.8"
            {...strokeReveal(p, 0.02, 0.2, 180)}
          />
          <text
            x="320"
            y="60"
            textAnchor="middle"
            className="fill-ink text-[11px] font-bold"
            opacity={clamp01((p - 0.08) * 5)}
          >
            {n0.slice(0, 9)}
          </text>

          {/* Left Node */}
          <circle
            cx="176"
            cy="132"
            r="26"
            fill="var(--card)"
            stroke="var(--amber)"
            strokeWidth="2.8"
            {...strokeReveal(p, 0.3, 0.22, 180)}
          />
          <text
            x="176"
            y="136"
            textAnchor="middle"
            className="fill-ink text-[11px] font-bold"
            opacity={clamp01((p - 0.38) * 5)}
          >
            {n1.slice(0, 9)}
          </text>

          {/* Right Node */}
          <circle
            cx="464"
            cy="132"
            r="26"
            fill="var(--positive-soft)"
            stroke="var(--positive)"
            strokeWidth="2.8"
            {...strokeReveal(p, 0.52, 0.22, 180)}
          />
          <text
            x="464"
            y="136"
            textAnchor="middle"
            className="fill-ink text-[11px] font-bold"
            opacity={clamp01((p - 0.6) * 5)}
          >
            {n2.slice(0, 9)}
          </text>
        </g>
      );

    case "loop_cycle":
    case "branch_decision":
      return (
        <g>
          {/* Decision / Cycle Circle */}
          <path
            d="M 220 96 A 96 52 0 1 1 420 96"
            fill="none"
            stroke="var(--plot)"
            strokeWidth="3"
            strokeLinecap="round"
            {...strokeReveal(p, 0.05, 0.35, 360)}
          />
          <path
            d="M 420 96 A 96 52 0 1 1 220 96"
            fill="none"
            stroke="var(--amber)"
            strokeWidth="3"
            strokeDasharray="7 5"
            strokeLinecap="round"
            opacity={clamp01((p - 0.4) * 3.5)}
          />
          <rect
            x="246"
            y="72"
            width="148"
            height="48"
            rx="12"
            fill="var(--card)"
            stroke="var(--positive)"
            strokeWidth="2.4"
            opacity={clamp01((p - 0.2) * 4)}
          />
          <text
            x="320"
            y="95"
            textAnchor="middle"
            className="fill-ink text-[11px] font-extrabold"
            opacity={clamp01((p - 0.28) * 4)}
          >
            {n0.slice(0, 18)}
          </text>
          <text
            x="320"
            y="111"
            textAnchor="middle"
            className="fill-mid text-[10px] font-semibold"
            opacity={clamp01((p - 0.45) * 4)}
          >
            {n1.slice(0, 18)}
          </text>
        </g>
      );

    case "binary_bits":
    case "stack_queue":
    default:
      return (
        <g>
          {[0, 1, 2].map((cellIdx) => {
            const x = 104 + cellIdx * 150;
            const revealStart = 0.06 + cellIdx * 0.22;
            const label = nodes[cellIdx] || `Step ${cellIdx + 1}`;
            return (
              <g key={cellIdx}>
                <rect
                  x={x}
                  y="62"
                  width="126"
                  height="68"
                  rx="12"
                  fill={cellIdx === 2 ? "var(--positive-soft)" : "var(--card)"}
                  stroke={
                    cellIdx === 2
                      ? "var(--positive)"
                      : cellIdx === 1
                        ? "var(--amber)"
                        : "var(--plot)"
                  }
                  strokeWidth="2.6"
                  {...strokeReveal(p, revealStart, 0.25, 420)}
                />
                <text
                  x={x + 63}
                  y="88"
                  textAnchor="middle"
                  className="fill-muted text-[10px] font-bold"
                  opacity={clamp01((p - revealStart - 0.06) * 5)}
                >
                  {archetype === "binary_bits"
                    ? `BIT ${cellIdx + 1}`
                    : `STEP ${cellIdx + 1}`}
                </text>
                <text
                  x={x + 63}
                  y="110"
                  textAnchor="middle"
                  className="fill-ink text-[11px] font-extrabold"
                  opacity={clamp01((p - revealStart - 0.1) * 5)}
                >
                  {label.slice(0, 16)}
                </text>
                {cellIdx < 2 && (
                  <path
                    d={`M ${x + 128} 96 L ${x + 148} 96`}
                    stroke="var(--plot)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    opacity={clamp01((p - revealStart - 0.16) * 6)}
                  />
                )}
              </g>
            );
          })}
        </g>
      );
  }
}

export function SketchCanvas({
  scene,
  archetype,
  sceneProgress,
  elapsedMs,
  isPlaying,
  activeHotspot,
  onSelectHotspot,
}: SketchCanvasProps) {
  const p = clamp01(sceneProgress);
  // Subtle continuous camera breathing motion every second so frame is never static
  const swayX = isPlaying ? Math.sin(elapsedMs / 1600) * 1.4 : 0;
  const swayY = isPlaying ? Math.cos(elapsedMs / 1900) * 1.1 : 0;
  const cameraScale =
    scene.cameraPan.scale + (isPlaying ? Math.sin(elapsedMs / 2400) * 0.015 : 0);
  const cameraTx = scene.cameraPan.tx + swayX;
  const cameraTy = scene.cameraPan.ty + swayY;

  // Hand-drawn animated pencil cursor gliding left-to-right across the drawing path
  const cursorX = 85 + p * 465;
  const cursorY = 96 + Math.sin(p * Math.PI * 3) * 26;

  const isExampleScene =
    scene.kind === "example_one" || scene.kind === "example_two";

  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-paper/95 shadow-inner">
      {/* Notebook / Whiteboard ruled grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--line) 1px, transparent 1px), linear-gradient(to bottom, var(--line) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Camera-animated Sketch Stage */}
      <div
        className="relative z-10 px-4 pt-4 pb-3 transition-transform duration-150 ease-out"
        style={{
          transform: `scale(${cameraScale.toFixed(3)}) translate(${cameraTx.toFixed(2)}%, ${cameraTy.toFixed(2)}%)`,
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-plot/40 bg-plot/10 px-2.5 py-0.5 text-[11px] font-extrabold text-plot">
            {scene.stageLabel}
          </span>
          <span className="truncate text-[11px] font-semibold text-mid">
            {scene.headline}
          </span>
        </div>

        {/* Sequential Practical Example Frames OR Concept SVG Sketch */}
        {isExampleScene && scene.exampleFrames && scene.exampleFrames.length > 0 ? (
          <div className="my-2 grid gap-2 sm:grid-cols-3">
            {scene.exampleFrames.map((frame) => {
              const revealed = p >= frame.revealAtRatio;
              const isCurrent =
                p >= frame.revealAtRatio &&
                p < frame.revealAtRatio + 0.38;
              return (
                <div
                  key={frame.stepNumber}
                  className={`rounded-xl border p-3 transition-all duration-300 ${
                    revealed
                      ? isCurrent
                        ? "scale-[1.02] border-plot bg-card shadow-md ring-2 ring-plot/25"
                        : "border-line bg-card/90 opacity-95"
                      : "translate-y-1 border-dashed border-line bg-well/40 opacity-35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="rounded-md bg-plot/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-plot">
                      {frame.badge}
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      #{frame.stepNumber}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-bold leading-snug text-ink">
                    {frame.caption}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <svg
            viewBox="0 0 640 190"
            role="img"
            aria-label={`Sketch diagram for ${scene.headline}`}
            className="h-44 w-full select-none sm:h-48"
          >
            {renderArchetypeSketch(archetype, scene.keyNodes, p)}

            {/* Animated blue pencil pointer following active draw */}
            {isPlaying && (
              <g
                transform={`translate(${cursorX.toFixed(1)}, ${cursorY.toFixed(1)})`}
                opacity={0.85}
              >
                <circle
                  r="6"
                  fill="var(--plot)"
                  opacity="0.22"
                />
                <path
                  d="M 0 0 L 10 -14 L 15 -10 L 5 4 Z"
                  fill="var(--amber)"
                  stroke="var(--ink)"
                  strokeWidth="1.2"
                />
              </g>
            )}
          </svg>
        )}
      </div>

      {/* Interactive Tappable Hotspots on the Canvas */}
      {scene.hotspots.length > 0 && (
        <div className="relative z-20 flex flex-wrap items-center justify-center gap-2 border-t border-line/70 bg-card/70 px-3 py-2 backdrop-blur-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Tap to inspect:
          </span>
          {scene.hotspots.map((hs) => {
            const visible = p >= hs.revealAtRatio || !isPlaying;
            const selected = activeHotspot?.id === hs.id;
            return (
              <button
                key={hs.id}
                type="button"
                onClick={() => onSelectHotspot(selected ? null : hs)}
                className={`min-h-[30px] rounded-full border px-2.5 text-[11px] font-bold transition ${
                  selected
                    ? "border-plot bg-plot text-white"
                    : visible
                      ? "border-plot/40 bg-plot/10 text-plot hover:bg-plot/20"
                      : "border-line bg-well text-muted opacity-60"
                }`}
              >
                {hs.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Floating Sticky-Note Inspector when a student taps a highlighted element */}
      {activeHotspot && (
        <div
          role="dialog"
          aria-label={activeHotspot.label}
          className="relative z-30 border-t border-amber/40 bg-amber-soft/90 px-4 py-2.5 text-ink"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-amber">
                {activeHotspot.label}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-ink">
                {activeHotspot.definition}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectHotspot(null)}
              className="rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-bold text-mid hover:text-ink"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
