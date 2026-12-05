import { useState, type RefObject } from "react";
import type { WorkspaceCommands } from "react-tiling-workspace";

export type DemoPanelId = "tasks" | "notes" | "metrics" | "activity" | "roadmap" | "bookmarks";

export type DemoTask = {
  id: number;
  title: string;
  priority: "High" | "Normal" | "Low";
  done: boolean;
};

export type ActivityEntry = {
  id: number;
  message: string;
  time: string;
};

type TasksPanelProps = {
  tasks: DemoTask[];
  taskDraft: string;
  taskPriority: DemoTask["priority"];
  taskFilter: "all" | "open" | "done";
  onDraftChange: (value: string) => void;
  onPriorityChange: (priority: DemoTask["priority"]) => void;
  onFilterChange: (filter: "all" | "open" | "done") => void;
  onAddTask: () => void;
  onToggleTask: (id: number) => void;
  onDeleteTask: (id: number) => void;
};

export function TasksPanel({
  tasks,
  taskDraft,
  taskPriority,
  taskFilter,
  onDraftChange,
  onPriorityChange,
  onFilterChange,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}: TasksPanelProps) {
  const completedCount = tasks.filter((t) => t.done).length;
  const visibleTasks = tasks.filter((task) => {
    if (taskFilter === "open") return !task.done;
    if (taskFilter === "done") return task.done;
    return true;
  });

  const priorityTone = (priority: DemoTask["priority"]) => {
    if (priority === "High") return "text-amber-500";
    if (priority === "Low") return "text-(--rtw-text-faint)";
    return "text-(--rtw-text-subtle)";
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Add task composer */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onAddTask();
        }}
        className="flex flex-col gap-2 border-b border-(--rtw-border-muted) p-3.5"
      >
        <div className="flex items-center gap-2">
          <input
            value={taskDraft}
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder="Add a workspace task…"
            aria-label="New task"
            className="h-9 min-w-0 flex-1 rounded-lg border border-(--rtw-border) bg-(--rtw-surface-muted) px-3 text-xs text-(--rtw-text-strong) placeholder:text-(--rtw-text-faint) outline-none transition-colors focus:border-(--rtw-accent)"
          />
          <button
            type="submit"
            disabled={!taskDraft.trim()}
            className="h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-(--rtw-accent) px-3.5 text-xs font-semibold text-(--rtw-accent-foreground) transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:bg-(--rtw-surface-subtle) disabled:text-(--rtw-text-faint)"
          >
            Add
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="Task priority">
            {(["High", "Normal", "Low"] as const).map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={taskPriority === level}
                onClick={() => onPriorityChange(level)}
                className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  taskPriority === level
                    ? "bg-(--rtw-accent-tint) text-(--rtw-accent)"
                    : "text-(--rtw-text-subtle) hover:bg-(--rtw-surface-subtle) hover:text-(--rtw-text-strong)"
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <span className="font-mono text-[11px] tabular-nums text-(--rtw-text-subtle)">
            {completedCount}/{tasks.length} complete
          </span>
        </div>
      </form>

      {/* Filter segmented bar */}
      <div className="flex items-center justify-between gap-2 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header)/60 px-3.5 py-2">
        <div
          className="inline-flex items-center gap-0.5 rounded-lg bg-(--rtw-surface-subtle) p-0.5"
          role="group"
          aria-label="Filter tasks"
        >
          {(["all", "open", "done"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={taskFilter === filter}
              onClick={() => onFilterChange(filter)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-all ${
                taskFilter === filter
                  ? "bg-(--rtw-surface) text-(--rtw-text-strong) shadow-xs"
                  : "text-(--rtw-text-subtle) hover:text-(--rtw-text-strong)"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-(--rtw-text-faint) tabular-nums">
          {visibleTasks.length} shown
        </span>
      </div>

      {/* Hairline-divided task rows */}
      <div className="min-h-0 flex-1 divide-y divide-(--rtw-border-muted) overflow-auto">
        {visibleTasks.map((task) => (
          <div
            key={task.id}
            className="group flex items-start gap-3 px-3.5 py-3 transition-colors hover:bg-(--rtw-surface-muted)/80"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={task.done}
              aria-label={`Mark "${task.title}" ${task.done ? "incomplete" : "complete"}`}
              onClick={() => onToggleTask(task.id)}
              className={`mt-0.5 flex size-4.5 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border transition-all duration-150 ${
                task.done
                  ? "border-(--rtw-accent) bg-(--rtw-accent) text-(--rtw-accent-foreground)"
                  : "border-(--rtw-border-strong) bg-transparent hover:border-(--rtw-accent)"
              }`}
            >
              {task.done && (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="size-3">
                  <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                className={`block w-full cursor-pointer text-left text-[13px] leading-snug transition-opacity ${
                  task.done
                    ? "text-(--rtw-text-faint) line-through opacity-75"
                    : "font-medium text-(--rtw-text-strong)"
                }`}
              >
                {task.title}
              </button>
              <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                <span className={`font-medium ${priorityTone(task.priority)}`}>
                  {task.priority} priority
                </span>
                <span aria-hidden="true" className="text-(--rtw-text-faint)">·</span>
                <span className="text-(--rtw-text-faint)">
                  {task.done ? "Done" : "In progress"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDeleteTask(task.id)}
              aria-label={`Delete task "${task.title}"`}
              className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--rtw-text-faint) opacity-0 transition-all group-hover:opacity-100 hover:bg-(--rtw-surface-hover) hover:text-(--rtw-text-strong) focus-visible:opacity-100"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        ))}

        {visibleTasks.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
            <p className="text-xs font-medium text-(--rtw-text-subtle)">
              No {taskFilter === "all" ? "" : `${taskFilter} `}tasks right now.
            </p>
            {taskFilter !== "all" && (
              <button
                type="button"
                onClick={() => onFilterChange("all")}
                className="cursor-pointer text-xs font-semibold text-(--rtw-accent) hover:underline"
              >
                Show all tasks
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type ScratchpadPanelProps = {
  note: string;
  onChange: (value: string) => void;
  onInsertSnippet: (snippet: string) => void;
};

export function ScratchpadPanel({ note, onChange, onInsertSnippet }: ScratchpadPanelProps) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const wordCount = note.trim() ? note.trim().split(/\s+/).length : 0;
  const lineCount = note ? note.split("\n").length : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header)/60 px-3.5 py-2">
        <div className="inline-flex items-center gap-0.5 rounded-lg bg-(--rtw-surface-subtle) p-0.5">
          {(["edit", "preview"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={mode === tab}
              onClick={() => setMode(tab)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-all ${
                mode === tab
                  ? "bg-(--rtw-surface) text-(--rtw-text-strong) shadow-xs"
                  : "text-(--rtw-text-subtle) hover:text-(--rtw-text-strong)"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onInsertSnippet("\n- [ ] Test magnetic snap-folding on nested splits")}
            className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium text-(--rtw-text-subtle) transition-colors hover:bg-(--rtw-surface-subtle) hover:text-(--rtw-text-strong)"
          >
            + Checklist
          </button>
          <span aria-hidden="true" className="text-(--rtw-border-strong)">·</span>
          <span className="font-mono text-[11px] tabular-nums text-(--rtw-text-faint)">
            {wordCount}w / {lineCount}L
          </span>
        </div>
      </div>

      {mode === "edit" ? (
        <textarea
          value={note}
          onChange={(event) => onChange(event.target.value)}
          aria-label="Scratchpad notes"
          className="min-h-28 flex-1 resize-none bg-transparent p-3.5 font-mono text-[12.5px] leading-relaxed text-(--rtw-text) outline-none"
        />
      ) : (
        <div className="min-h-0 flex-1 space-y-2.5 overflow-auto p-4 text-[13px] leading-relaxed text-(--rtw-text)">
          {note.split("\n").map((line, index) => {
            const trimmed = line.trim();
            if (!trimmed) return <div key={index} className="h-1" />;
            if (trimmed.startsWith("# ")) {
              return (
                <h3 key={index} className="text-sm font-semibold tracking-tight text-(--rtw-text-strong)">
                  {trimmed.slice(2)}
                </h3>
              );
            }
            if (trimmed.startsWith("- [x] ") || trimmed.startsWith("- [ ] ")) {
              const checked = trimmed.startsWith("- [x] ");
              return (
                <div key={index} className="flex items-start gap-2 text-xs">
                  <span className={checked ? "text-(--rtw-accent)" : "text-(--rtw-text-faint)"}>
                    {checked ? "✓" : "○"}
                  </span>
                  <span className={checked ? "text-(--rtw-text-faint) line-through" : ""}>
                    {trimmed.slice(6)}
                  </span>
                </div>
              );
            }
            if (trimmed.startsWith("- ")) {
              return (
                <div key={index} className="flex items-start gap-2 text-xs">
                  <span className="text-(--rtw-accent)">•</span>
                  <span>{trimmed.slice(2)}</span>
                </div>
              );
            }
            return (
              <p key={index} className="text-xs leading-relaxed text-(--rtw-text-muted)">
                {line}
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}

type MetricsPanelProps = {
  openTasks: number;
  completedTasks: number;
  completionPercent: number;
  activePanelCount: number;
  totalPanelCount: number;
  currentSplitDepth: number;
  foldedCount: number;
};

const VELOCITY_SERIES = [
  { day: "Mon", value: 42 },
  { day: "Tue", value: 68 },
  { day: "Wed", value: 54 },
  { day: "Thu", value: 84 },
  { day: "Fri", value: 76 },
  { day: "Sat", value: 62 },
  { day: "Sun", value: 92 },
];

export function MetricsPanel({
  openTasks,
  completedTasks,
  completionPercent,
  activePanelCount,
  totalPanelCount,
  currentSplitDepth,
  foldedCount,
}: MetricsPanelProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (completionPercent / 100) * circumference;

  return (
    <div className="flex min-h-0 flex-1 flex-col divide-y divide-(--rtw-border-muted) overflow-auto">
      {/* Completion ring & headline */}
      <div className="flex items-center gap-3.5 px-4 py-3">
        <div className="relative flex size-14 shrink-0 items-center justify-center">
          <svg className="size-14 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="var(--rtw-border)"
              strokeWidth="5"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="var(--rtw-accent)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>
          <span className="absolute font-mono text-[11px] font-semibold tabular-nums text-(--rtw-text-strong)">
            {completionPercent}%
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-(--rtw-text-strong)">Sprint Completion</div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-(--rtw-text-subtle)">
            {completedTasks} of {openTasks + completedTasks} workspace tasks verified this session.
          </p>
        </div>
      </div>

      {/* Clean hairline-separated metric grid */}
      <div className="grid grid-cols-2 divide-x divide-y divide-(--rtw-border-muted)">
        {[
          { label: "Open tasks", value: String(openTasks) },
          { label: "Active tiles", value: `${activePanelCount}/${totalPanelCount}` },
          { label: "Split depth", value: `${currentSplitDepth} / 4` },
          { label: "Folded rails", value: String(foldedCount) },
        ].map((metric) => (
          <div key={metric.label} className="px-4 py-2.5">
            <div className="text-[11px] text-(--rtw-text-subtle)">{metric.label}</div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-(--rtw-text-strong)">
              {metric.value}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive 7-day cadence chart */}
      <div className="px-4 py-3">
        <div className="mb-2.5 flex items-center justify-between text-[11px]">
          <span className="font-medium text-(--rtw-text-muted)">Weekly Focus Index</span>
          <span className="font-mono tabular-nums text-(--rtw-accent)">
            {hoveredDay
              ? `${hoveredDay}: ${VELOCITY_SERIES.find((d) => d.day === hoveredDay)?.value ?? 0} pts`
              : "Avg 68 pts"}
          </span>
        </div>
        <div className="flex h-16 items-end gap-2">
          {VELOCITY_SERIES.map((bar) => {
            const active = hoveredDay === bar.day;
            return (
              <button
                key={bar.day}
                type="button"
                onMouseEnter={() => setHoveredDay(bar.day)}
                onMouseLeave={() => setHoveredDay(null)}
                onFocus={() => setHoveredDay(bar.day)}
                onBlur={() => setHoveredDay(null)}
                aria-label={`${bar.day}: ${bar.value} points`}
                className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 outline-none"
              >
                <div className="flex w-full flex-1 items-end">
                  <div
                    style={{ height: `${bar.value}%` }}
                    className={`w-full rounded-t-[4px] transition-all duration-150 ${
                      active
                        ? "bg-(--rtw-accent)"
                        : "bg-(--rtw-accent)/40 group-hover:bg-(--rtw-accent)"
                    }`}
                  />
                </div>
                <span className="font-mono text-[10px] text-(--rtw-text-faint)">{bar.day}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type ActivityPanelProps = {
  entries: ActivityEntry[];
  onClear: () => void;
};

export function ActivityPanel({ entries, onClear }: ActivityPanelProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-(--rtw-border-muted) bg-(--rtw-surface-header)/60 px-3.5 py-2">
        <span className="text-[11px] font-medium text-(--rtw-text-subtle) tabular-nums">
          {entries.length} recent {entries.length === 1 ? "event" : "events"}
        </span>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer text-[11px] font-medium text-(--rtw-text-subtle) transition-colors hover:text-(--rtw-accent)"
          >
            Clear log
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3.5">
        {entries.length === 0 ? (
          <div className="py-8 text-center text-xs text-(--rtw-text-faint)">
            Interact with any panel, divider, or theme to stream events here.
          </div>
        ) : (
          <ol className="relative space-y-3 border-l border-(--rtw-border) pl-4">
            {entries.map((entry, idx) => (
              <li key={entry.id} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[20.5px] top-1.5 size-2 rounded-full border-2 border-(--rtw-surface) ${
                    idx === 0 ? "bg-(--rtw-accent)" : "bg-(--rtw-border-strong)"
                  }`}
                />
                <div className="text-xs leading-snug text-(--rtw-text)">{entry.message}</div>
                <div className="mt-0.5 font-mono text-[10px] tabular-nums text-(--rtw-text-faint)">
                  {entry.time}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

const BOOKMARKS = [
  { title: "React", description: "Learn the library fundamentals.", href: "https://react.dev/learn" },
  {
    title: "TypeScript",
    description: "Explore the language handbook.",
    href: "https://www.typescriptlang.org/docs/",
  },
  {
    title: "Tailwind CSS",
    description: "Browse utility classes and guides.",
    href: "https://tailwindcss.com/docs",
  },
];

export function BookmarksPanel() {
  return (
    <div className="min-h-0 flex-1 overflow-auto p-3.5">
      <ul className="space-y-2">
        {BOOKMARKS.map((bookmark) => (
          <li key={bookmark.title}>
            <a
              href={bookmark.href}
              target="_blank"
              rel="noreferrer"
              className="block rounded-lg border border-(--rtw-border) bg-(--rtw-surface-muted) px-3 py-2.5 transition-colors hover:border-(--rtw-accent)/60 hover:bg-(--rtw-accent-tint)"
            >
              <span className="block text-xs font-semibold text-(--rtw-text-strong)">
                {bookmark.title}
              </span>
              <span className="mt-0.5 block text-[11px] text-(--rtw-text-subtle)">
                {bookmark.description}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

type RoadmapPanelProps = {
  commandsRef: RefObject<WorkspaceCommands<DemoPanelId> | null>;
  onActionLog: (msg: string) => void;
};

export function RoadmapPanel({ commandsRef, onActionLog }: RoadmapPanelProps) {
  const quickCommands = [
    {
      label: "Fold Scratchpad",
      hint: "Horizontal bar fold",
      run: () => {
        commandsRef.current?.toggleFold("notes");
        onActionLog("Toggled fold on Scratchpad via WorkspaceCommands");
      },
    },
    {
      label: "Fold Tasks Rail",
      hint: "Vertical rail fold",
      run: () => {
        commandsRef.current?.toggleFold("tasks");
        onActionLog("Toggled fold on Tasks via WorkspaceCommands");
      },
    },
    {
      label: "Maximize Metrics",
      hint: "Single-panel focus",
      run: () => {
        commandsRef.current?.toggleMaximize("metrics");
        onActionLog("Toggled maximize on Metrics via WorkspaceCommands");
      },
    },
    {
      label: "Reset Default Split",
      hint: "Restore studio tree",
      run: () => {
        commandsRef.current?.resetLayout();
        onActionLog("Reset workspace to default studio tree");
      },
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col divide-y divide-(--rtw-border-muted) overflow-auto">
      <div className="p-4">
        <h3 className="text-xs font-semibold text-(--rtw-text-strong)">
          Imperative Workspace API
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-(--rtw-text-subtle)">
          Trigger tiling operations programmatically through <code className="font-mono text-(--rtw-accent)">commandsRef</code> or try dragging panel headers and edges directly.
        </p>

        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {quickCommands.map((cmd) => (
            <button
              key={cmd.label}
              type="button"
              onClick={cmd.run}
              className="flex cursor-pointer flex-col items-start rounded-lg border border-(--rtw-border) bg-(--rtw-surface-muted) px-3 py-2.5 text-left transition-all hover:border-(--rtw-accent)/60 hover:bg-(--rtw-accent-tint)"
            >
              <span className="text-xs font-semibold text-(--rtw-text-strong)">{cmd.label}</span>
              <span className="mt-0.5 text-[11px] text-(--rtw-text-subtle)">{cmd.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 p-4 text-xs text-(--rtw-text-muted)">
        <div className="font-semibold text-(--rtw-text-strong)">Interactive gestures to try</div>
        <ul className="space-y-1.5 text-(--rtw-text-subtle)">
          <li>Drag any divider past the magnetic threshold to fold a single panel or an entire nested column.</li>
          <li>Double-click any split divider to equalize neighboring panes back to 50 / 50.</li>
          <li>Drag a panel header onto any edge of another tile to create recursive splits up to 4 levels deep.</li>
          <li>Drag a panel header onto the top bar to dock it, then click it to restore.</li>
        </ul>
      </div>
    </div>
  );
}
