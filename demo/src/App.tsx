import { useCallback, useEffect, useRef, useState, type CSSProperties, type SVGProps } from "react";
import {
  getPanelIds,
  TilingWorkspace,
  type WorkspaceCommands,
  type WorkspaceLayoutNode,
  type WorkspaceLayoutState,
  type WorkspacePanelDef,
} from "react-tiling-workspace";
import {
  ActivityPanel,
  MetricsPanel,
  RoadmapPanel,
  ScratchpadPanel,
  TasksPanel,
  type ActivityEntry,
  type DemoPanelId,
  type DemoTask,
} from "./components/DemoPanels";
import { DemoTooltip } from "./components/DemoTooltip";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { ThemePicker } from "./components/ThemePicker";
import { STUDIO_THEMES, type ThemePreset } from "./themes";

function Svg({ children, className = "size-3.5" }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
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

const PlaygroundIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </Svg>
);

const KeyboardIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="M6 8h.01" />
    <path d="M10 8h.01" />
    <path d="M14 8h.01" />
    <path d="M18 8h.01" />
    <path d="M8 12h.01" />
    <path d="M12 12h.01" />
    <path d="M16 12h.01" />
    <path d="M7 16h10" />
  </Svg>
);

function formatClock(date = new Date()): string {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getTreeDepth<Id extends string>(node: WorkspaceLayoutNode<Id> | null): number {
  if (!node || node.type === "panel") return 0;
  return 1 + Math.max(...node.children.map(getTreeDepth));
}

const DEFAULT_DEMO_LAYOUT: WorkspaceLayoutNode<DemoPanelId> = {
  type: "split",
  direction: "horizontal",
  sizes: [1.05, 1.35, 0.95],
  children: [
    { type: "panel", id: "tasks" },
    {
      type: "split",
      direction: "vertical",
      sizes: [1.05, 0.95],
      children: [
        { type: "panel", id: "notes" },
        { type: "panel", id: "metrics" },
      ],
    },
    { type: "panel", id: "activity" },
  ],
};

const INITIAL_NOTE = `# Meridian Tiling Engine

Zero-dependency recursive tiling workspace built for React & Tailwind.

- [x] Drag any divider past threshold to snap-fold into a rail
- [x] Double-click any divider to equalize adjacent panes 50/50
- [ ] Drag a panel header over another tile to create nested splits
- [ ] Press F (fold), M (maximize), X (dock), or R (reset)`;

export default function App() {
  const commandsRef = useRef<WorkspaceCommands<DemoPanelId> | null>(null);
  const [themeId, setThemeId] = useState("obsidian");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [tasks, setTasks] = useState<DemoTask[]>([
    {
      id: 1,
      title: "Drag a divider inward to snap-fold a panel or nested column",
      priority: "High",
      done: false,
    },
    {
      id: 2,
      title: "Double-click any split divider to equalize panes 50 / 50",
      priority: "Normal",
      done: false,
    },
    {
      id: 3,
      title: "Drag a panel header onto any tile edge to create recursive splits",
      priority: "Normal",
      done: true,
    },
    {
      id: 4,
      title: "Switch palettes in Theme Studio or apply a preset in Layouts",
      priority: "Low",
      done: false,
    },
  ]);
  const [taskDraft, setTaskDraft] = useState("");
  const [taskPriority, setTaskPriority] = useState<DemoTask["priority"]>("Normal");
  const [taskFilter, setTaskFilter] = useState<"all" | "open" | "done">("all");
  const [note, setNote] = useState(INITIAL_NOTE);

  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([
    { id: 3, message: "Workspace initialized with recursive Studio Trio split", time: "12:00:04" },
    { id: 2, message: "Playground panel docked in top bar for quick restore", time: "12:00:02" },
    { id: 1, message: "Obsidian dark theme applied via CSS variables", time: "12:00:00" },
  ]);

  const [layoutMetrics, setLayoutMetrics] = useState({
    openCount: 4,
    splitDepth: 2,
    foldedCount: 0,
  });

  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeTheme = STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];
  const completedTasks = tasks.filter((task) => task.done).length;
  const openTasks = tasks.length - completedTasks;
  const completionPercent = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const recordActivity = useCallback((message: string) => {
    setActivityLog((previous) =>
      [{ id: Date.now() + Math.random(), message, time: formatClock() }, ...previous].slice(0, 14),
    );
  }, []);

  const notify = useCallback((msg: string) => {
    setStatusBanner(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function handleShortcutHelp(event: KeyboardEvent) {
      if (event.key === "?" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleShortcutHelp);
    return () => window.removeEventListener("keydown", handleShortcutHelp);
  }, []);

  const handleSelectTheme = useCallback(
    (nextTheme: ThemePreset) => {
      setThemeId(nextTheme.id);
      recordActivity(`Switched palette to ${nextTheme.label} (${nextTheme.mode})`);
      notify(`Theme · ${nextTheme.label}`);
    },
    [notify, recordActivity],
  );

  const handleLayoutChange = useCallback((next: WorkspaceLayoutState<DemoPanelId>) => {
    const ids = getPanelIds(next.tree);
    const foldedCount = ids.filter((id) => next.folds[id] === "folded").length;
    setLayoutMetrics({
      openCount: ids.length,
      splitDepth: getTreeDepth(next.tree),
      foldedCount,
    });
  }, []);

  const addTask = useCallback(
    (title = taskDraft) => {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) return;
      setTasks((previous) => [
        { id: Date.now(), title: trimmedTitle, priority: taskPriority, done: false },
        ...previous,
      ]);
      setTaskDraft("");
      recordActivity(`Added ${taskPriority.toLowerCase()} task: ${trimmedTitle}`);
      notify("Task added");
    },
    [notify, recordActivity, taskDraft, taskPriority],
  );

  const toggleTask = useCallback(
    (id: number) => {
      const target = tasks.find((item) => item.id === id);
      if (!target) return;
      setTasks((previous) =>
        previous.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
      );
      recordActivity(`${target.done ? "Reopened" : "Completed"} task: ${target.title}`);
    },
    [recordActivity, tasks],
  );

  const deleteTask = useCallback(
    (id: number) => {
      const target = tasks.find((item) => item.id === id);
      if (!target) return;
      setTasks((previous) => previous.filter((item) => item.id !== id));
      recordActivity(`Removed task: ${target.title}`);
    },
    [recordActivity, tasks],
  );

  const panels: WorkspacePanelDef<DemoPanelId>[] = [
    {
      id: "tasks",
      title: "Tasks",
      icon: <TasksIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <TasksPanel
          tasks={tasks}
          taskDraft={taskDraft}
          taskPriority={taskPriority}
          taskFilter={taskFilter}
          onDraftChange={setTaskDraft}
          onPriorityChange={setTaskPriority}
          onFilterChange={setTaskFilter}
          onAddTask={() => addTask()}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
        />
      ),
    },
    {
      id: "tasks2",
      title: "Tasks2",
      icon: <TasksIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <TasksPanel
          tasks={tasks}
          taskDraft={taskDraft}
          taskPriority={taskPriority}
          taskFilter={taskFilter}
          onDraftChange={setTaskDraft}
          onPriorityChange={setTaskPriority}
          onFilterChange={setTaskFilter}
          onAddTask={() => addTask()}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
        />
      ),
    },
    {
      id: "tasks3",
      title: "Tasks3",
      icon: <TasksIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <TasksPanel
          tasks={tasks}
          taskDraft={taskDraft}
          taskPriority={taskPriority}
          taskFilter={taskFilter}
          onDraftChange={setTaskDraft}
          onPriorityChange={setTaskPriority}
          onFilterChange={setTaskFilter}
          onAddTask={() => addTask()}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
        />
      ),
    },
    {
      id: "tasks4",
      title: "Tasks4",
      icon: <TasksIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <TasksPanel
          tasks={tasks}
          taskDraft={taskDraft}
          taskPriority={taskPriority}
          taskFilter={taskFilter}
          onDraftChange={setTaskDraft}
          onPriorityChange={setTaskPriority}
          onFilterChange={setTaskFilter}
          onAddTask={() => addTask()}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
        />
      ),
    },
    {
      id: "tasks5",
      title: "Tasks5",
      icon: <TasksIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <TasksPanel
          tasks={tasks}
          taskDraft={taskDraft}
          taskPriority={taskPriority}
          taskFilter={taskFilter}
          onDraftChange={setTaskDraft}
          onPriorityChange={setTaskPriority}
          onFilterChange={setTaskFilter}
          onAddTask={() => addTask()}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
        />
      ),
    },
    {
      id: "notes",
      title: "Scratchpad",
      shortTitle: "Notes",
      icon: <NotesIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <ScratchpadPanel
          note={note}
          onChange={setNote}
          onInsertSnippet={(snippet) => {
            setNote((prev) => `${prev}${snippet}`);
            recordActivity("Inserted checklist snippet in Scratchpad");
          }}
        />
      ),
    },
    {
      id: "metrics",
      title: "Metrics",
      icon: <MetricsIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <MetricsPanel
          openTasks={openTasks}
          completedTasks={completedTasks}
          completionPercent={completionPercent}
          activePanelCount={layoutMetrics.openCount}
          totalPanelCount={5}
          currentSplitDepth={layoutMetrics.splitDepth}
          foldedCount={layoutMetrics.foldedCount}
        />
      ),
    },
    {
      id: "activity",
      title: "Activity",
      icon: <ActivityIcon className="size-3.5" />,
      defaultOpen: true,
      content: (
        <ActivityPanel
          entries={activityLog}
          onClear={() => {
            setActivityLog([]);
            notify("Cleared activity log");
          }}
        />
      ),
    },
    {
      id: "roadmap",
      title: "Playground",
      shortTitle: "API",
      icon: <PlaygroundIcon className="size-3.5" />,
      defaultOpen: false,
      content: (
        <RoadmapPanel
          commandsRef={commandsRef}
          onActionLog={(msg) => {
            recordActivity(msg);
            notify(msg);
          }}
        />
      ),
    },
  ];

  return (
    <div
      data-theme={activeTheme.id}
      data-mode={activeTheme.mode}
      style={activeTheme.vars as CSSProperties}
      className="demo-shell min-h-dvh"
    >
      {statusBanner && (
        <div
          role="status"
          aria-live="polite"
          className="demo-toast fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-xl border border-(--rtw-border-strong) bg-(--rtw-surface) px-3.5 py-2 text-xs font-medium text-(--rtw-text-strong) shadow-[var(--rtw-shadow-dialog)] lg:bottom-4"
        >
          <span className="size-1.5 rounded-full bg-(--rtw-accent)" aria-hidden="true" />
          <span>{statusBanner}</span>
        </div>
      )}

      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <TilingWorkspace
        commandsRef={commandsRef}
        panels={panels}
        defaultLayout={DEFAULT_DEMO_LAYOUT}
        storageKey="meridian-rtw-demo.layout.v3"
        onLayoutChange={handleLayoutChange}
        renderTooltip={(props) => <DemoTooltip {...props} />}
        onSaveAsDefault={(tree) => {
          const msg = tree ? "Saved current split tree as default" : "No open panels to save";
          recordActivity(msg);
          notify(msg);
        }}
        renderTopBarActions={() => (
          <div className="flex items-center gap-1.5">
            <ThemePicker activeTheme={activeTheme} onSelectTheme={handleSelectTheme} />
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-(--rtw-text-muted) transition-colors hover:border-(--rtw-border) hover:bg-(--rtw-surface-subtle) hover:text-(--rtw-text-strong) lg:inline-flex"
            >
              <KeyboardIcon className="size-3.5" />
            </button>
          </div>
        )}
        mobileQuickActions={[
          {
            id: "add-task",
            label: "New Task",
            icon: <TasksIcon className="size-4" />,
            onSelect: () => {
              addTask(`Quick mobile task #${tasks.length + 1}`);
            },
          },
          {
            id: "theme-cycle",
            label: "Next Theme",
            icon: <PlaygroundIcon className="size-4" />,
            onSelect: () => {
              const nextIdx =
                (STUDIO_THEMES.findIndex((t) => t.id === themeId) + 1) % STUDIO_THEMES.length;
              handleSelectTheme(STUDIO_THEMES[nextIdx]);
            },
          },
        ]}
      />
    </div>
  );
}
