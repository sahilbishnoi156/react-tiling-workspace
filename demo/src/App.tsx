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

const THEMES: ThemePreset[] = [
  {
    id: "wine",
    label: "Wine Editorial",
    vars: {},
  },
  {
    id: "forest",
    label: "Forest Sage",
    vars: {
      "--rtw-accent": "#1e4d3b",
      "--rtw-accent-hover": "#163a2c",
      "--rtw-accent-tint": "rgba(30, 77, 59, 0.12)",
      "--rtw-accent-tint-strong": "rgba(30, 77, 59, 0.18)",
      "--rtw-accent-ring": "rgba(30, 77, 59, 0.3)",
      "--rtw-bg": "#eef2ef",
      "--rtw-surface": "#fbfdfb",
      "--rtw-border": "#d6e0da",
    },
  },
  {
    id: "slate",
    label: "Indigo Slate",
    vars: {
      "--rtw-accent": "#312e81",
      "--rtw-accent-hover": "#232066",
      "--rtw-accent-tint": "rgba(49, 46, 129, 0.12)",
      "--rtw-accent-tint-strong": "rgba(49, 46, 129, 0.18)",
      "--rtw-accent-ring": "rgba(49, 46, 129, 0.3)",
      "--rtw-bg": "#eef0f6",
      "--rtw-surface": "#fcfcfd",
      "--rtw-border": "#dde1ec",
    },
  },
];

type DemoPanelId = "tasks" | "notes" | "metrics" | "activity" | "roadmap";

export default function App() {
  const [themeId, setThemeId] = useState("wine");
  const [tasks, setTasks] = useState([
    { id: 1, title: "Drag a panel header left/right to split columns", done: false },
    { id: 2, title: "Drag a panel center onto another panel to stack vertically", done: false },
    { id: 3, title: "Drag dividers to resize or snap-fold into a rail", done: true },
    { id: 4, title: "Press F (fold), M (maximize), X (minimize), R (reset)", done: false },
  ]);
  const [note, setNote] = useState(
    "react-tiling-workspace is zero-dependency (React + Tailwind-friendly + CSS variables).\n\nResize the viewport below 1024px to test the GPU-composited SVG liquid-morphing MobileBottomBar.",
  );
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const activeTheme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];

  const notify = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner((prev) => (prev === msg ? null : prev)), 2400);
  };

  const panels: WorkspacePanelDef<DemoPanelId>[] = [
    {
      id: "tasks",
      title: "Tasks",
      icon: TasksIcon,
      defaultOpen: true,
      render: () => (
        <div className="space-y-2 p-3">
          {tasks.map((task) => (
            <label
              key={task.id}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-(--rtw-border,#e7dfd8) bg-(--rtw-surface-muted,#faf7f4) p-2.5 text-xs transition-colors hover:border-(--rtw-accent,#602329)/40"
            >
              <input
                type="checkbox"
                checked={task.done}
                onChange={() =>
                  setTasks((prev) =>
                    prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                  )
                }
                className="mt-0.5 accent-(--rtw-accent,#602329)"
              />
              <span className={task.done ? "line-through opacity-60" : "font-medium"}>
                {task.title}
              </span>
            </label>
          ))}
        </div>
      ),
    },
    {
      id: "notes",
      title: "Scratchpad",
      shortTitle: "Notes",
      icon: NotesIcon,
      defaultOpen: true,
      render: () => (
        <div className="flex h-full flex-col p-3">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-45ll flex-1 resize-none rounded-lg border bordeborder-(--rtw-border,#e7dfd8)var(--rtw-surface-muted,#faf7f4)] p-3 text-xs leading-relaxed text-(--rtw-text,#352c29)ine-none focus:border-(--rtw-accent,#602329)"
          />
        </div>
      ),
    },
    {
      id: "metrics",
      title: "Metrics",
      icon: MetricsIcon,
      defaultOpen: true,
      render: () => (
        <div className="grid grid-cols-2 gap-2.5 p-3">
          {[
            { label: "Bundle (gzip)", value: "~7.5 kB" },
            { label: "Runtime deps", value: "0" },
            { label: "Layout presets", value: "27" },
            { label: "Shortcuts", value: "1-9, F, M, X, R" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-(--rtw-border,#e7dfd8) bg-(--rtw-surface-muted,#faf7f4) p-3"
            >
              <div className="text-[11px] text-(--rtw-text-subtle,#71655f)">{stat.label}</div>
              <div className="mt-1 text-base font-semibold text-(--rtw-accent,#602329)">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "activity",
      title: "Activity",
      icon: ActivityIcon,
      defaultOpen: true,
      render: () => (
        <ul className="space-y-2 p-3 text-xs">
          {[
            "Layout persisted to localStorage automatically",
            "Column dividers support rail-snap folding",
            "Row dividers support vertical stack folding",
            "Mobile bottom bar uses GPU-composited SVG morphing",
          ].map((item, idx) => (
            <li
              key={idx}
              className="flex items-center gap-2 rounded-lg border border-(--rtw-border,#e7dfd8) px-3 py-2 text-(--rtw-text,#352c29)"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-(--rtw-accent,#602329)" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "roadmap",
      title: "Roadmap",
      icon: RoadmapIcon,
      defaultOpen: false,
      render: () => (
        <div className="space-y-2 p-3 text-xs text-(--rtw-text-muted,#665b56)">
          <p className="font-semibold text-(--rtw-text,#352c29)">Upcoming ideas</p>
          <p>• Controlled + uncontrolled layout state</p>
          <p>• Custom tooltip render prop adapter</p>
          <p>• Multi-theme CSS variable presets</p>
        </div>
      ),
    },
  ];

  return (
    <div style={activeTheme.vars as CSSProperties} className="min-h-dvh">
      {statusBanner && (
        <div className="fixed bottom-20 right-4 z-50 rounded-lg bg-(--rtw-accent,#602329) px-3.5 py-2 text-xs font-medium text-white shadow-lg lg:bottom-4">
          {statusBanner}
        </div>
      )}

      <TilingWorkspace
        panels={panels}
        defaultColumns={[["tasks"], ["notes", "metrics"], ["activity"]]}
        onSaveAsDefault={(cols) => notify(`Saved default layout (${cols.map((c) => c.length).join("-")})`)}
        renderTopBarActions={() => (
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Theme preset"
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
              className="h-8 cursor-pointer rounded-md border border-(--rtw-border,#e7dfd8) bg-(--rtw-surface,#fffdfb) px-2 text-xs font-medium text-(--rtw-text,#352c29) outline-none"
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        )}
        mobileQuickActions={[
          {
            id: "add-task",
            label: "New Task",
            icon: TasksIcon,
            onSelect: () => {
              setTasks((prev) => [
                { id: Date.now(), title: `Quick task #${prev.length + 1}`, done: false },
                ...prev,
              ]);
              notify("Added a new task");
            },
          },
          {
            id: "theme-cycle",
            label: "Cycle Theme",
            icon: RoadmapIcon,
            onSelect: () => {
              const nextIdx = (THEMES.findIndex((t) => t.id === themeId) + 1) % THEMES.length;
              setThemeId(THEMES[nextIdx].id);
              notify(`Theme: ${THEMES[nextIdx].label}`);
            },
          },
        ]}
      />
    </div>
  );
}
