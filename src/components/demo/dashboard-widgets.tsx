import type { ReactNode } from "react";
import { usePlotPhase } from "@/components/plot-reveal";
import { cn } from "@/lib/cn";

/**
 * Alard Learning widgets: a full-width XP trend over a row of four tiles (syllabus progress, subject mastery,
 * quiz accuracy, study time). All charts stay on one blue ramp and are sized for the dashboard.
 *
 * Each chart reads usePlotPhase: while it's sketched it shows generic data (bars at the average, a flat line,
 * equal segments), so the pencil visibly adjusts to the real numbers before they fill in.
 * The numbers below are demo values. Keep every figure's format (units, commas, decimals) when real data replaces them.
 */

/** The dashboard is laid out at this width, then scaled to fit the screen (see App.tsx). */
export const DASHBOARD_WIDTH = 1312;
const GAP = 16;
const TILE_W = (DASHBOARD_WIDTH - GAP * 3) / 4;

type PanelProps = { width: number; className?: string; children: ReactNode };

const Panel = ({ width, className, children }: PanelProps) => (
  <article
    data-plot-frame
    className={cn("flex flex-col rounded-xl border border-line bg-card p-6 shadow-[0_2px_8px_rgb(2_6_23/0.06)]", className)}
    style={{ width }}
  >
    {children}
  </article>
);

const Info = () => (
  <span
    data-plot=""
    data-plot-kind="image"
    className="grid size-3.5 place-items-center rounded-full border-[1.5px] border-muted text-[9px] leading-none font-semibold text-muted"
  >
    i
  </span>
);

const Title = ({ children }: { children: ReactNode }) => (
  <h3 className="flex items-center gap-1.5 text-[16px] leading-6 font-semibold">
    <span data-plot="title">{children}</span>
    <Info />
  </h3>
);

/** Every number in a figure: "240 XP", "42 min", "82%". */
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;

/**
 * Figures are data too: while the chart is sketched each number reads zero, in its real format ("0 XP", "0 min", "0%"),
 * and the pencil counts it up to the real value in the morph. Labels stay as they are.
 */
const useFigure = () => {
  const sketch = usePlotPhase() === "sketch";
  return (real: string) =>
    sketch ? real.replace(NUMBER, (n) => (n.includes(".") ? `0.${"0".repeat(n.split(".")[1].length)}` : "0")) : real;
};

const Metric = ({ value, change, down }: { value: string; change: string; down?: boolean }) => {
  const figure = useFigure();
  return (
    <p className="flex items-center gap-2.5">
      <span data-plot="metric" className="text-[30px] leading-9 font-bold tracking-[-0.02em] tabular-nums">
        {figure(value)}
      </span>
      <span data-plot="change" className="rounded-md bg-positive-soft px-1.5 py-0.5 text-[13px] leading-4 font-semibold text-positive">
        {figure(`${down ? "↘" : "↗"} ${change}`)}
      </span>
    </p>
  );
};

const Previous = ({ value, className }: { value: string; className: string }) => {
  const figure = useFigure();
  return (
    <p data-plot="previous" className={cn("text-[13px] leading-5 text-mid", className)}>
      {figure(`${value} last week`)}
    </p>
  );
};

type TileProps = { title: string; value: string; change: string; previous: string; children: ReactNode };

/** A row tile: title, number with change chip, last week, chart pinned to the bottom. */
const Tile = ({ title, value, change, previous, children }: TileProps) => (
  <Panel className="h-[372px]" width={TILE_W}>
    <Title>{title}</Title>
    <div className="mt-5">
      <Metric value={value} change={change} />
    </div>
    <Previous value={previous} className="mt-1.5" />
    <div className="mt-auto">{children}</div>
  </Panel>
);

const Legend = ({ items }: { items: { label: string; count: string; dot: string }[] }) => {
  const figure = useFigure();
  return (
    <div className="mt-2.5 flex gap-4 text-[12px] leading-4 text-ink/80">
      {items.map((it) => (
        <span key={it.label} data-plot="" className="flex items-center gap-1.5">
          <span className={cn("size-2 rounded-full", it.dot)} />
          {figure(`${it.label} ${it.count}`)}
        </span>
      ))}
    </div>
  );
};

/* The trend: one sample per half day across the week, as heights in chart units (higher is more XP). */
const CHART_W = DASHBOARD_WIDTH - 48;
const CHART_H = 150;
const THIS_PERIOD = [20, 24, 22, 32, 36, 34, 44, 50, 46, 58, 62, 60, 72, 78];
const LAST_PERIOD = [26, 24, 28, 26, 34, 32, 38, 36, 42, 40, 46, 44, 50, 48];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** A smooth path through evenly spaced points: each segment eases out of one point and into the next. */
const smoothPath = (ys: number[]) => {
  const step = CHART_W / (ys.length - 1);
  return ys.reduce((d, y, i) => {
    if (i === 0) return `M0 ${CHART_H - y * 1.6}`;
    const x = i * step;
    const mid = x - step / 2;
    const prev = CHART_H - ys[i - 1] * 1.6;
    return `${d} C${mid} ${prev} ${mid} ${CHART_H - y * 1.6} ${x} ${CHART_H - y * 1.6}`;
  }, "");
};

const average = (ys: number[]) => ys.map(() => ys.reduce((a, b) => a + b, 0) / ys.length);

/** Full-width hero: the headline number sits top right and the line runs edge to edge underneath. */
export const XpTrendPanel = () => {
  const sketch = usePlotPhase() === "sketch";
  const current = sketch ? average(THIS_PERIOD) : THIS_PERIOD;
  const previous = sketch ? average(LAST_PERIOD) : LAST_PERIOD;
  const thisPath = smoothPath(current);
  const lastY = CHART_H - current[current.length - 1] * 1.6;
  return (
    <Panel className="h-[300px]" width={DASHBOARD_WIDTH}>
      <div className="flex items-start justify-between">
        <div>
          <Title>XP earned this week</Title>
          <p className="mt-1 flex items-center gap-4 text-[13px] leading-5 text-mid">
            <span data-plot="">All subjects combined</span>
            <span data-plot="" className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-blue-4" />
              This week
            </span>
            <span data-plot="" className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-previous" />
              Last week
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end">
          <Metric value="240 XP" change="18%" />
          <Previous value="203 XP" className="mt-1" />
        </div>
      </div>

      <svg
        data-plot="trend"
        data-plot-kind="box"
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        className="mt-auto block overflow-visible"
        style={{ width: CHART_W, height: CHART_H }}
      >
        <defs>
          <linearGradient id="trend-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--blue-4)" stopOpacity=".18" />
            <stop offset="1" stopColor="var(--blue-4)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={CHART_W} y1={CHART_H * f} y2={CHART_H * f} stroke="var(--line)" />
        ))}
        <path d={smoothPath(previous)} fill="none" stroke="var(--previous)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={`${thisPath} V${CHART_H} H0 Z`} fill="url(#trend-fade)" />
        <path d={thisPath} fill="none" stroke="var(--blue-4)" strokeWidth="2" />
        <circle cx={CHART_W} cy={lastY} r="4" fill="var(--blue-4)" stroke="var(--card)" strokeWidth="2" />
      </svg>
      <div className="mt-2 flex justify-between text-[12px] leading-4 text-mid">
        {DAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </Panel>
  );
};

/** How many topics have reached each stage of the level journey. */
const STAGES = [
  { stage: "Learn", count: 42 },
  { stage: "Practice", count: 31 },
  { stage: "Challenge", count: 19 },
  { stage: "Boss", count: 6 },
];
/** Deepens stage by stage, the same ramp the other tiles use. */
const STAGE_FILLS = ["bg-blue-2", "bg-blue-3", "bg-blue-4", "bg-blue-5"];
const BARS_H = 112;
const RAMP_W = 10;
/** Matches the bars' rounded-t-lg: each connector leaves a bar where its corner curve ends and meets the next where its curve begins. */
const BAR_R = 8;
const barHeight = (count: number) => Math.max(BAR_R + 4, Math.round((count / STAGES[0].count) * BARS_H));
/** Sketched before the counts are known: every stage the same height. */
const SKETCH_BAR = Math.round(BARS_H * 0.6);

/**
 * A stepped funnel: one column per stage (Learn, Practice, Challenge, Boss), split by hairlines. Each bar steps down
 * to the next through a sloped connector, so the drop-off reads as a shape rather than a number.
 */
export const SyllabusTile = () => {
  const height = usePlotPhase() === "sketch" ? () => SKETCH_BAR : barHeight;
  const figure = useFigure();
  return (
    <Tile title="Syllabus progress" value="68%" change="9%" previous="59%">
      <div data-plot="funnel" className="flex">
        {STAGES.map((s, i) => {
          const next = STAGES[i + 1];
          const h = height(s.count);
          return (
            <div key={s.stage} className="flex flex-1 flex-col border-l border-line">
              <div className="px-1.5">
                <span data-plot="" className="block text-[11px] leading-4 text-muted">
                  {s.stage}
                </span>
                <b data-plot="" className="mt-0.5 block text-[15px] leading-5 font-semibold tabular-nums">
                  {figure(s.count.toLocaleString("en-US"))}
                </b>
              </div>
              <div className="mt-3 flex items-end" style={{ height: BARS_H }}>
                <div data-plot="" className={cn("hatch flex-1 rounded-t-lg", STAGE_FILLS[i])} style={{ height: h }} />
                {next && (
                  <svg aria-hidden viewBox={`0 0 ${RAMP_W} ${BARS_H}`} className="block shrink-0" style={{ width: RAMP_W, height: BARS_H }}>
                    <polygon
                      points={`0,${BARS_H - h + BAR_R} ${RAMP_W},${BARS_H - height(next.count) + BAR_R} ${RAMP_W},${BARS_H} 0,${BARS_H}`}
                      fill="var(--blue-1)"
                    />
                  </svg>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Tile>
  );
};

/** Share of mastered topics per subject. Replace the names with the real subjects from the question bank. */
const SUBJECTS = [
  { label: "Subject 1", share: 28, fill: "bg-blue-5" },
  { label: "Subject 2", share: 22, fill: "bg-blue-4" },
  { label: "Subject 3", share: 19, fill: "bg-blue-3" },
  { label: "Subject 4", share: 14, fill: "bg-blue-2" },
  { label: "Subject 5", share: 10, fill: "bg-blue-1" },
  { label: "Other", share: 7, fill: "bg-well" },
];

/** Where mastery comes from: a striped stacked bar, then the breakdown as a list. */
export const SubjectsTile = () => {
  const sketch = usePlotPhase() === "sketch";
  const figure = useFigure();
  return (
    <Tile title="Subject mastery" value="54%" change="7%" previous="47%">
      <div data-plot="mix" className="flex h-6 gap-1">
        {SUBJECTS.map((s) => (
          <span
            key={s.label}
            className={cn("rounded-md", s.fill, s.label !== "Other" && "hatch")}
            style={{ flexGrow: sketch ? 1 : s.share }}
          />
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-1 text-[13px] leading-5">
        {SUBJECTS.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span className={cn("size-2.5 shrink-0 rounded-[3px]", s.fill)} />
            <span data-plot="">{s.label}</span>
            <span data-plot="" className="ml-auto text-mid tabular-nums">
              {figure(`${s.share}%`)}
            </span>
          </li>
        ))}
      </ul>
    </Tile>
  );
};

/** Score of each of the last seven quizzes, as a bar height in %. */
const SCORES = [64, 72, 78, 70, 92, 84, 88];
/** The best quiz of the seven. */
const BEST = 4;
const QUIZ_LABELS = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7"];

export const QuizAccuracyTile = () => {
  const sketch = usePlotPhase() === "sketch";
  return (
    <Tile title="Quiz accuracy" value="82%" change="6%" previous="77%">
      <div data-plot="columns" className="flex h-[150px] items-end gap-2">
        {SCORES.map((h, i) => (
          <div key={i} className="flex h-full flex-1 items-end rounded-[10px] bg-well">
            <div
              data-plot=""
              className={cn("w-full rounded-[10px]", i === BEST ? "bg-blue-4" : "bg-blue-2")}
              style={{ height: `${sketch ? 50 : h}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex text-[12px] leading-4 text-mid">
        {QUIZ_LABELS.map((l) => (
          <span key={l} className="flex-1 text-center">
            {l}
          </span>
        ))}
      </div>
    </Tile>
  );
};

/** Minutes studied per hour of the day, as a bar height in %. */
const HOURS = [4, 2, 2, 2, 2, 2, 4, 8, 12, 14, 12, 10, 14, 18, 16, 20, 28, 36, 52, 72, 84, 78, 54, 26];
/** Evening is 4 pm onwards. Each bar gets exactly one colour: `cn` doesn't dedupe, so two bg classes fight. */
const isEvening = (hour: number) => hour >= 16;

export const StudyTimeTile = () => {
  const sketch = usePlotPhase() === "sketch";
  return (
    <Tile title="Study time by hour" value="42 min" change="12%" previous="37 min">
      <div data-plot="by hour" className="flex h-[118px] items-end gap-[3px]">
        {HOURS.map((h, i) => (
          <i
            key={i}
            className={cn("block flex-1 rounded-[3px]", isEvening(i) ? "bg-blue-4" : "bg-blue-2")}
            style={{ height: `${sketch ? 45 : h}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[12px] leading-4 text-mid">
        <span>12 am</span>
        <span>8 am</span>
        <span>4 pm</span>
        <span>12 am</span>
      </div>
      <Legend
        items={[
          { label: "Evening", count: "34 min", dot: "bg-blue-4" },
          { label: "Daytime", count: "8 min", dot: "bg-blue-2" },
        ]}
      />
    </Tile>
  );
};

export const DASHBOARD_ROW = [
  { id: "syllabus", Component: SyllabusTile },
  { id: "subjects", Component: SubjectsTile },
  { id: "quizzes", Component: QuizAccuracyTile },
  { id: "study-time", Component: StudyTimeTile },
];
