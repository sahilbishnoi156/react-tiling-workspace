import { useState, type DragEvent, type ReactNode } from "react";
import type {
  LayoutPreset,
  RenderTooltip,
  WorkspaceLayoutTemplate,
  WorkspacePanelDef,
} from "../types";
import { CloseIcon, LayoutIcon, MenuIcon, PlusIcon, RotateCcwIcon } from "./icons";
import { LayoutPickerDialog } from "./LayoutPickerDialog";
import { TooltipSlot } from "./TooltipSlot";

export type WorkspaceTopBarProps<Id extends string = string> = {
  isDesktop: boolean;
  allPanels: WorkspacePanelDef<Id>[];
  activePanels: WorkspacePanelDef<Id>[];
  minimizedPanels: WorkspacePanelDef<Id>[];
  mobileActivePanel: WorkspacePanelDef<Id> | null;
  layoutSignature: string;
  isDropActive: boolean;
  isDraggingPanel?: boolean;
  presets?: Record<number, LayoutPreset[]>;
  renderTooltip?: RenderTooltip;
  renderTopBarActions?: (ctx: { openCount: number; layoutSignature: string }) => ReactNode;
  renderMobileTopBarActions?: (ctx: {
    openLayoutPicker: () => void;
    resetLayout: () => void;
  }) => ReactNode;
  renderLayoutFooterExtra?: (ctx: { close: () => void }) => ReactNode;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
  onPanelDragStart?: (id: Id) => void;
  onPanelDragEnd?: () => void;
  onRestore: (id: Id) => void;
  onCloseMobilePanel: (id: Id) => void;
  onApplyLayout: (layout: WorkspaceLayoutTemplate) => void;
  onSaveAsDefault?: () => Promise<void> | void;
  onResetLayout: () => void;
};

export function WorkspaceTopBar<Id extends string = string>({
  isDesktop,
  allPanels,
  activePanels,
  minimizedPanels,
  mobileActivePanel,
  layoutSignature,
  isDropActive,
  isDraggingPanel = false,
  presets,
  renderTooltip,
  renderTopBarActions,
  renderMobileTopBarActions,
  renderLayoutFooterExtra,
  onDragOver,
  onDragLeave,
  onDrop,
  onPanelDragStart,
  onPanelDragEnd,
  onRestore,
  onCloseMobilePanel,
  onApplyLayout,
  onSaveAsDefault,
  onResetLayout,
}: WorkspaceTopBarProps<Id>) {
  const [mobileLayoutOpen, setMobileLayoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (isDesktop) {
    return (
      <header
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`flex min-h-13 shrink-0 flex-wrap items-center justify-between gap-3 border-b px-3.5 py-2 transition-all duration-150 sm:px-4 ${
          isDropActive
            ? "border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-surface-drop,rgba(99,102,241,0.08))] ring-1 ring-inset ring-[var(--rtw-accent,#6366f1)]/40"
            : "border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)]"
        }`}
      >
        {/* Left Zone: Docked / Minimized Panels or Drop Zone */}
        <div className="flex min-h-8 min-w-0 flex-1 flex-wrap items-center gap-2">
          {isDraggingPanel && (
            <div
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed px-3 text-xs font-medium transition-colors ${
                isDropActive
                  ? "border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-accent-tint)] text-[var(--rtw-accent,#6366f1)]"
                  : "border-[var(--rtw-border-dashed,#b9c5d6)] text-[var(--rtw-text-muted,#475569)]"
              }`}
            >
              <span>{isDropActive ? "Release to dock panel" : "Drop here to dock panel"}</span>
            </div>
          )}

          {!isDraggingPanel && minimizedPanels.length === 0 ? (
            <span className="text-xs font-medium text-[var(--rtw-text-faint,#94a3b8)]">
              Drag any panel header here to dock · Double-click dividers to equalize
            </span>
          ) : (
            minimizedPanels.map((panel) => {
              const panelNumber = allPanels.findIndex((p) => p.id === panel.id) + 1;
              return (
                <TooltipSlot
                  key={panel.id}
                  renderTooltip={renderTooltip}
                  label={`Restore ${panel.title}`}
                  shortcut={panelNumber > 0 ? [String(panelNumber)] : undefined}
                  side="bottom"
                >
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      try {
                        event.dataTransfer.setData("text/plain", panel.id);
                      } catch {
                        // Ignore restricted drag dataTransfer contexts.
                      }
                      onPanelDragStart?.(panel.id);
                    }}
                    onDragEnd={onPanelDragEnd}
                    onClick={() => onRestore(panel.id)}
                    title={renderTooltip ? undefined : `Restore ${panel.title}`}
                    className="group/dock inline-flex h-8 cursor-grab items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface-header,#f8fafc)] px-2.5 text-xs font-medium text-[var(--rtw-text,#1e293b)] transition-all duration-150 hover:border-[var(--rtw-accent,#6366f1)]/55 hover:bg-[var(--rtw-accent-tint)] hover:text-[var(--rtw-accent,#6366f1)] active:cursor-grabbing"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-3.5 items-center justify-center text-[var(--rtw-text-subtle,#64748b)] transition-colors group-hover/dock:text-[var(--rtw-accent,#6366f1)]"
                    >
                      {panel.icon}
                    </span>
                    <span>{panel.title}</span>
                    <PlusIcon className="size-3 opacity-60 transition-transform duration-150 group-hover/dock:rotate-90 group-hover/dock:opacity-100" />
                  </button>
                </TooltipSlot>
              );
            })
          )}
        </div>

        {/* Right Zone: Layout Picker, Reset, and Custom Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1">
            <LayoutPickerDialog
              maxPanels={allPanels.length}
              presets={presets}
              currentOpenCount={activePanels.length}
              currentSignature={layoutSignature}
              onApplyLayout={onApplyLayout}
              onSaveAsDefault={onSaveAsDefault}
              renderFooterExtra={renderLayoutFooterExtra}
              renderTooltip={renderTooltip}
            />
            <TooltipSlot renderTooltip={renderTooltip} label="Reset layout" shortcut={["R"]} side="bottom">
              <button
                type="button"
                onClick={onResetLayout}
                aria-label="Reset layout"
                title={renderTooltip ? undefined : "Reset layout (R)"}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-[var(--rtw-text-muted,#475569)] transition-colors hover:border-[var(--rtw-border,#dfe5ef)] hover:bg-[var(--rtw-surface-subtle,#edf1f7)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <RotateCcwIcon className="size-3.5" />
              </button>
            </TooltipSlot>
          </div>

          {renderTopBarActions && (
            <>
              <span aria-hidden="true" className="h-4 w-px bg-[var(--rtw-border,#dfe5ef)]" />
              {renderTopBarActions({
                openCount: activePanels.length,
                layoutSignature,
              })}
            </>
          )}
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="relative flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)] px-3">
        {mobileActivePanel ? (
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[var(--rtw-accent-tint)] text-[var(--rtw-accent,#6366f1)]"
            >
              {mobileActivePanel.icon}
            </span>
            <span className="truncate text-sm font-semibold tracking-[-0.01em] text-[var(--rtw-text-strong,#0f172a)]">
              {mobileActivePanel.title}
            </span>
            <button
              type="button"
              onClick={() => onCloseMobilePanel(mobileActivePanel.id)}
              aria-label={`Close ${mobileActivePanel.title}`}
              className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-subtle,#edf1f7)] hover:text-[var(--rtw-text-strong,#0f172a)]"
            >
              <CloseIcon className="size-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-xs font-medium text-[var(--rtw-text-subtle,#64748b)]">
            Workspace
          </span>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          {renderTopBarActions?.({
            openCount: activePanels.length,
            layoutSignature,
          })}
          {renderMobileTopBarActions ? (
            renderMobileTopBarActions({
              openLayoutPicker: () => setMobileLayoutOpen(true),
              resetLayout: onResetLayout,
            })
          ) : (
            <div className="relative">
              <button
                type="button"
                aria-label="Workspace options"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--rtw-text-muted,#475569)] transition-colors hover:bg-[var(--rtw-surface-subtle,#edf1f7)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <MenuIcon className="size-4" />
              </button>

              {mobileMenuOpen && (
                <div
                  role="menu"
                  className="rtw-animate-modal absolute right-0 top-10 z-40 w-44 rounded-xl border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)] p-1 shadow-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileLayoutOpen(true);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--rtw-text,#1e293b)] hover:bg-[var(--rtw-surface-subtle,#edf1f7)]"
                  >
                    <LayoutIcon className="size-3.5 text-[var(--rtw-accent,#6366f1)]" />
                    <span>Choose layout</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onResetLayout();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--rtw-text,#1e293b)] hover:bg-[var(--rtw-surface-subtle,#edf1f7)]"
                  >
                    <RotateCcwIcon className="size-3.5 text-[var(--rtw-accent,#6366f1)]" />
                    <span>Reset layout</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {mobileLayoutOpen && (
        <LayoutPickerDialog
          open
          onOpenChange={setMobileLayoutOpen}
          maxPanels={allPanels.length}
          presets={presets}
          currentOpenCount={activePanels.length}
          currentSignature={layoutSignature}
          onApplyLayout={onApplyLayout}
          onSaveAsDefault={onSaveAsDefault}
          renderFooterExtra={renderLayoutFooterExtra}
          renderTooltip={renderTooltip}
          trigger={null}
        />
      )}
    </>
  );
}
