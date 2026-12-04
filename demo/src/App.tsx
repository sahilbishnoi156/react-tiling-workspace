import { useState, type CSSProperties, type SVGProps } from "react";
import { TilingWorkspace, type WorkspacePanelDef } from "react-tiling-workspace";

function Svg({ children, className = "size-4" }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

const TasksIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </Svg>
);

const NotesIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </Svg>
);

const MetricsIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </Svg>
);

const ActivityIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </Svg>
);

const RoadmapIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </Svg>
);

type ThemePreset = {
  id: string;
  label: string;
  vars: Record<string, string>;
};

type ThemePalette = {
  accent: string;
  accentHover: string;
  accentRgb: [number, number, number];
  accentForeground: string;
  surfaces: [string, string, string, string, string, string];
  borders: [string, string, string, string];
  text: [string, string, string, string, string];
  panelShadow: string;
  dialogShadow: string;
};

function makeTheme(id: string, label: string, palette: ThemePalette): ThemePreset {
  const rgba = (opacity: number) => `rgba(${palette.accentRgb.join(", ")}, ${opacity})`;
  const [bg, surface, muted, subtle, hover, drop] = palette.surfaces;
  const [border, borderStrong, borderMuted, borderDashed] = palette.borders;
  const [text, textStrong, textMuted, textSubtle, textFaint] = palette.text;

  return {
    id,
    label,
    vars: {
      "--rtw-accent": palette.accent,
      "--rtw-accent-hover": palette.accentHover,
      "--rtw-accent-foreground": palette.accentForeground,
      "--rtw-accent-tint": rgba(0.14),
      "--rtw-accent-tint-strong": rgba(0.22),
      "--rtw-accent-ring": rgba(0.48),
      "--rtw-accent-ring-subtle": rgba(0.34),
      "--rtw-bg": bg,
      "--rtw-surface": surface,
      "--rtw-surface-muted": muted,
      "--rtw-surface-subtle": subtle,
      "--rtw-surface-hover": hover,
      "--rtw-surface-drop": drop,
      "--rtw-border": border,
      "--rtw-border-strong": borderStrong,
      "--rtw-border-muted": borderMuted,
      "--rtw-border-dashed": borderDashed,
      "--rtw-text": text,
      "--rtw-text-strong": textStrong,
      "--rtw-text-muted": textMuted,
      "--rtw-text-subtle": textSubtle,
      "--rtw-text-faint": textFaint,
      "--rtw-shadow-panel": palette.panelShadow,
      "--rtw-shadow-dialog": palette.dialogShadow,
    },
  };
}

const THEMES: ThemePreset[] = [
  makeTheme("neutral", "Neutral Light", {
    accent: "#475569",
    accentHover: "#334155",
    accentRgb: [71, 85, 105],
    accentForeground: "#ffffff",
    surfaces: ["#f3f5f7", "#ffffff", "#f8fafc", "#eef2f6", "#e7edf3", "#e8eef5"],
    borders: ["#d9e0e8", "#c5ced8", "#e7ebf0", "#b4c0cd"],
    text: ["#293548", "#172235", "#475569", "#526174", "#64748b"],
    panelShadow: "0 1px 3px rgba(27, 39, 54, 0.07)",
    dialogShadow: "0 24px 60px rgba(15, 23, 42, 0.2)",
  }),
  makeTheme("slate", "Slate Light", {
    accent: "#4338ca",
    accentHover: "#3730a3",
    accentRgb: [67, 56, 202],
    accentForeground: "#ffffff",
    surfaces: ["#f3f4fa", "#ffffff", "#fafaff", "#eff0f8", "#e7e8f4", "#e9e9fa"],
    borders: ["#d9dced", "#c6cbe0", "#e8eaf3", "#b5bad3"],
    text: ["#292c45", "#191b34", "#4d5270", "#5f6480", "#747995"],
    panelShadow: "0 1px 3px rgba(38, 40, 78, 0.07)",
    dialogShadow: "0 24px 60px rgba(25, 27, 52, 0.2)",
  }),
  makeTheme("forest", "Forest Light", {
    accent: "#166534",
    accentHover: "#14532d",
    accentRgb: [22, 101, 52],
    accentForeground: "#ffffff",
    surfaces: ["#f1f6f2", "#ffffff", "#f9fcf9", "#edf3ee", "#e3ece5", "#e5f0e7"],
    borders: ["#d3e1d6", "#bfd1c3", "#e4ece6", "#adc3b3"],
    text: ["#263b2d", "#162a1d", "#486251", "#596e61", "#708579"],
    panelShadow: "0 1px 3px rgba(25, 59, 37, 0.07)",
    dialogShadow: "0 24px 60px rgba(22, 42, 29, 0.2)",
  }),
  makeTheme("wine", "Wine Light", {
    accent: "#7f1d35",
    accentHover: "#64172a",
    accentRgb: [127, 29, 53],
    accentForeground: "#ffffff",
    surfaces: ["#f7f2f3", "#ffffff", "#fdfafb", "#f3edef", "#ebe1e4", "#f2e5e9"],
    borders: ["#e4d7dc", "#d4c2c9", "#eee6e9", "#c7b1ba"],
    text: ["#392b31", "#281b21", "#66505a", "#77616b", "#8c7580"],
    panelShadow: "0 1px 3px rgba(60, 28, 39, 0.07)",
    dialogShadow: "0 24px 60px rgba(40, 27, 33, 0.2)",
  }),
  makeTheme("graphite-dark", "Graphite Dark", {
    accent: "#cbd5e1",
    accentHover: "#e2e8f0",
    accentRgb: [203, 213, 225],
    accentForeground: "#17212d",
    surfaces: ["#0d1218", "#151c25", "#1a232e", "#111922", "#242f3c", "#222f3e"],
    borders: ["#303b49", "#414e5e", "#252f3b", "#586879"],
    text: ["#d6dee8", "#f4f7fb", "#b9c5d2", "#a4b1c0", "#8796a7"],
    panelShadow: "0 1px 3px rgba(0, 0, 0, 0.28)",
    dialogShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
  }),
  makeTheme("ocean-dark", "Ocean Dark", {
    accent: "#7dd3fc",
    accentHover: "#bae6fd",
    accentRgb: [125, 211, 252],
    accentForeground: "#082336",
    surfaces: ["#091722", "#102332", "#172d3e", "#0c1d2a", "#20394c", "#1c3549"],
    borders: ["#294458", "#38566c", "#1d3445", "#4c6b81"],
    text: ["#d8e8f2", "#f3f9fc", "#b8cfdd", "#9eb8c9", "#7f9bad"],
    panelShadow: "0 1px 3px rgba(0, 0, 0, 0.28)",
    dialogShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
  }),
  makeTheme("pine-dark", "Pine Dark", {
    accent: "#86efac",
    accentHover: "#bbf7d0",
    accentRgb: [134, 239, 172],
    accentForeground: "#10311e",
    surfaces: ["#0d1913", "#15251b", "#1d3024", "#101e16", "#293e30", "#243d2b"],
    borders: ["#304938", "#45644f", "#23372a", "#58745f"],
    text: ["#dcebe0", "#f4fbf5", "#bdd2c3", "#a5bfae", "#88a493"],
    panelShadow: "0 1px 3px rgba(0, 0, 0, 0.28)",
    dialogShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
  }),
  makeTheme("plum-dark", "Plum Dark", {
    accent: "#f0abfc",
    accentHover: "#f5d0fe",
    accentRgb: [240, 171, 252],
    accentForeground: "#35133d",
    surfaces: ["#1a1020", "#25172c", "#302038", "#201327", "#3b2844", "#382443"],
    borders: ["#4a3552", "#62496b", "#372741", "#775b80"],
    text: ["#ede1f0", "#fcf7fd", "#d3bed9", "#bfa9c6", "#a58dac"],
    panelShadow: "0 1px 3px rgba(0, 0, 0, 0.3)",
    dialogShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
  }),
];

type DemoPanelId = "tasks" | "notes" | "metrics" | "activity" | "roadmap";

export default function App() {
  const [themeId, setThemeId] = useState("neutral");
  const [tasks, setTasks] = useState([
    { id: 1, title: "Drag a panel header left/right to split columns", done: false },
    { id: 2, title: "Drag a panel center onto another panel to stack vertically", done: false },
    { id: 3, title: "Drag dividers to resize or snap-fold into a rail", done: true },
    { id: 4, title: "Press F (fold), M (maximize), X (minimize), R (reset)", done: false },
  ]);
  const [taskDraft, setTaskDraft] = useState("");
  const [taskFilter, setTaskFilter] = useState<"all" | "open" | "done">("all");
  const [activityLog, setActivityLog] = useState([
    "Workspace opened with a nested split layout",
    "A task was marked complete",
    "Scratchpad is ready for notes",
  ]);
  const [note, setNote] = useState(
    "react-tiling-workspace is zero-dependency (React + Tailwind-friendly + CSS variables).\n\nResize the viewport below 1024px to test the GPU-composited SVG liquid-morphing MobileBottomBar.",
  );
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const activeTheme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const completedTasks = tasks.filter((task) => task.done).length;
  const completionPercent = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const visibleTasks = tasks.filter((task) => {
    if (taskFilter === "open") return !task.done;
    if (taskFilter === "done") return task.done;
    return true;
  });

  const recordActivity = (message: string) => {
    setActivityLog((previous) => [message, ...previous].slice(0, 8));
  };

  const notify = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner((prev) => (prev === msg ? null : prev)), 2400);
  };

  const addTask = (title = taskDraft) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    setTasks((previous) => [
      { id: Date.now(), title: trimmedTitle, done: false },
      ...previous,
    ]);
    setTaskDraft("");
    recordActivity(`Added task: ${trimmedTitle}`);
    notify("Added a new task");
  };

  const toggleTask = (id: number) => {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    setTasks((previous) =>
      previous.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    );
    recordActivity(`${task.done ? "Reopened" : "Completed"} task: ${task.title}`);
  };

  const panels: WorkspacePanelDef<DemoPanelId>[] = [
    {
      id: "tasks",
      title: "Tasks",
      icon: <TasksIcon className="size-4" />,
      defaultOpen: true,
      content: (
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addTask();
            }}
          >
            <input
              value={taskDraft}
              onChange={(event) => setTaskDraft(event.target.value)}
              placeholder="Add a task to test panel content"
              aria-label="New task"
              className="h-9 min-w-0 flex-1 rounded-lg border border-(--rtw-border,#d9e0e8) bg-(--rtw-surface-muted,#f8fafc) px-2.5 text-xs text-(--rtw-text,#293548) outline-none focus:border-(--rtw-accent,#475569)"
            />
            <button
              type="submit"
              className="h-9 shrink-0 rounded-lg bg-(--rtw-accent,#475569) px-3 text-xs font-semibold text-(--rtw-accent-foreground,#ffffff) hover:opacity-90"
            >
              Add
            </button>
          </form>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1" role="group" aria-label="Filter tasks">
              {(["all", "open", "done"] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={taskFilter === filter}
                  onClick={() => setTaskFilter(filter)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize ${
                    taskFilter === filter
                      ? "bg-(--rtw-accent-tint,#e8eef5) text-(--rtw-accent,#475569)"
                      : "text-(--rtw-text-subtle,#526174) hover:bg-(--rtw-surface-hover,#e7edf3)"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
            <span className="text-[11px] tabular-nums text-(--rtw-text-subtle,#526174)">
              {completedTasks}/{tasks.length} done
            </span>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-auto">
            {visibleTasks.map((task) => (
              <label
                key={task.id}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-(--rtw-border,#d9e0e8) bg-(--rtw-surface-muted,#f8fafc) p-2.5 text-xs transition-colors hover:border-(--rtw-accent,#475569)/50"
              >
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => toggleTask(task.id)}
                  className="mt-0.5 accent-(--rtw-accent,#475569)"
                />
                <span className={task.done ? "line-through opacity-60" : "font-medium"}>
                  {task.title}
                </span>
              </label>
            ))}
            {visibleTasks.length === 0 && (
              <p className="rounded-lg border border-dashed border-(--rtw-border,#d9e0e8) p-4 text-center text-xs text-(--rtw-text-subtle,#526174)">
                No {taskFilter === "done" ? "completed" : "open"} tasks.
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "notes",
      title: "Scratchpad",
      shortTitle: "Notes",
      icon: <NotesIcon className="size-4" />,
      defaultOpen: true,
      content: (
        <div className="flex h-full flex-col p-3">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Scratchpad notes"
            className="min-h-36 flex-1 resize-none rounded-lg border border-(--rtw-border,#d9e0e8) bg-(--rtw-surface-muted,#f8fafc) p-3 text-xs leading-relaxed text-(--rtw-text,#293548) outline-none focus:border-(--rtw-accent,#475569)"
          />
        </div>
      ),
    },
    {
      id: "metrics",
      title: "Metrics",
      icon: <MetricsIcon className="size-4" />,
      defaultOpen: true,
      content: (
        <div className="space-y-3 p-3">
          <div className="rounded-lg border border-(--rtw-border,#d9e0e8) bg-(--rtw-surface-muted,#f8fafc) p-3">
            <div className="flex items-center justify-between text-[11px] text-(--rtw-text-subtle,#526174)">
              <span>Task completion</span>
              <span className="font-semibold tabular-nums text-(--rtw-text,#293548)">{completionPercent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Task completion"
              aria-valuenow={completionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-2 overflow-hidden rounded-full bg-(--rtw-border,#d9e0e8)"
            >
              <div
                className="h-full rounded-full bg-(--rtw-accent,#475569) transition-[width]"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[
            { label: "Open tasks", value: String(tasks.length - completedTasks) },
            { label: "Completed", value: String(completedTasks) },
            { label: "Split depth limit", value: "4 levels" },
            { label: "Keyboard shortcuts", value: "1-9, F, M, X, R" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-(--rtw-border,#d9e0e8) bg-(--rtw-surface-muted,#f8fafc) p-3"
            >
              <div className="text-[11px] text-(--rtw-text-subtle,#526174)">{stat.label}</div>
              <div className="mt-1 text-base font-semibold text-(--rtw-accent,#475569)">
                {stat.value}
              </div>
            </div>
          ))}
          </div>
        </div>
      ),
    },
    {
      id: "activity",
      title: "Activity",
      icon: <ActivityIcon className="size-4" />,
      defaultOpen: true,
      content: (
        <ul className="space-y-2 p-3 text-xs">
          {activityLog.map((item, idx) => (
            <li
              key={idx}
              className="flex items-center gap-2 rounded-lg border border-(--rtw-border,#d9e0e8) px-3 py-2 text-(--rtw-text,#293548)"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-(--rtw-accent,#475569)" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "roadmap",
      title: "Roadmap",
      icon: <RoadmapIcon className="size-4" />,
      defaultOpen: false,
      content: (
        <div className="space-y-2 p-3 text-xs text-(--rtw-text-muted,#475569)">
          <p className="font-semibold text-(--rtw-text,#293548)">Try these workspace behaviors</p>
          <p>• Drag headers between panels to create nested splits.</p>
          <p>• Resize both directions; fold, maximize, or minimize a panel.</p>
          <p>• Resize the browser below 1024px to try mobile panel navigation.</p>
          <p>• Reload the page to see the saved layout restored.</p>
        </div>
      ),
    },
  ];

  return (
    <div
      data-theme={activeTheme.id}
      style={activeTheme.vars as CSSProperties}
      className="demo-shell min-h-dvh"
    >
      {statusBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 rounded-lg bg-(--rtw-accent,#475569) px-3.5 py-2 text-xs font-medium text-(--rtw-accent-foreground,#ffffff) shadow-lg lg:bottom-4"
        >
          {statusBanner}
        </div>
      )}

      <TilingWorkspace
        panels={panels}
        defaultLayout={{
          type: "split",
          direction: "horizontal",
          children: [
            { type: "panel", id: "tasks" },
            {
              type: "split",
              direction: "vertical",
              children: [
                { type: "panel", id: "notes" },
                { type: "panel", id: "metrics" },
              ],
            },
            { type: "panel", id: "activity" },
          ],
        }}
        onSaveAsDefault={(tree) =>
          notify(tree ? "Saved the current panel layout as your default" : "No panels to save")
        }
        renderTopBarActions={() => (
          <div className="demo-theme-control flex items-center gap-1.5">
            <select aria-label="Theme preset" value={themeId} onChange={(e) => {
              const nextTheme = THEMES.find((theme) => theme.id === e.target.value);
              if (!nextTheme) return;
              setThemeId(nextTheme.id);
              recordActivity(`Switched to the ${nextTheme.label} theme`);
            }} className="demo-theme-select h-8 cursor-pointer rounded-md border border-(--rtw-border,#d9e0e8) bg-(--rtw-surface,#ffffff) px-2 text-xs font-medium text-(--rtw-text,#293548) outline-none">
              {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
        )}
        mobileQuickActions={[
          {
            id: "add-task",
            label: "New Task",
            icon: <TasksIcon className="size-4" />,
            onSelect: () => {
              addTask(`Quick task #${tasks.length + 1}`);
            },
          },
          {
            id: "theme-cycle",
            label: "Cycle Theme",
            icon: <RoadmapIcon className="size-4" />,
            onSelect: () => {
              const nextIdx = (THEMES.findIndex((t) => t.id === themeId) + 1) % THEMES.length;
              setThemeId(THEMES[nextIdx].id);
              recordActivity(`Switched to the ${THEMES[nextIdx].label} theme`);
              notify(`Theme: ${THEMES[nextIdx].label}`);
            },
          },
        ]}
      />
    </div>
  );
}
