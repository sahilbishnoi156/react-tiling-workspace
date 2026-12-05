import { type DragEvent, type ReactNode } from "react";
import type {
  LayoutPreset,
  RenderTooltip,
  WorkspaceLayoutTemplate,
  WorkspacePanelDef,
} from "../types";
import { PlusIcon, RotateCcwIcon } from "./icons";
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
  layoutSignature,
  isDropActive,
  isDraggingPanel = false,
  presets,
  renderTooltip,
  renderTopBarActions,
  renderLayoutFooterExtra,
  onDragOver,
  onDragLeave,
  onDrop,
  onPanelDragStart,
  onPanelDragEnd,
  onRestore,
  onApplyLayout,
  onSaveAsDefault,
  onResetLayout,
}: WorkspaceTopBarProps<Id>) {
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

  return null;
}
