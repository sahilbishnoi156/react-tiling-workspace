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
  presets?: Record<number, LayoutPreset[]>;
  renderTooltip?: RenderTooltip;
  renderTopBarActions?: (ctx: { openCount: number; layoutSignature: string }) => ReactNode;
  renderMobileTopBarActions?: (ctx: {
    openLayoutPicker: () => void;
    resetLayout: () => void;
  }) => ReactNode;
  renderLayoutFooterExtra?: (ctx: { close: () => void }) => ReactNode;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent) => void;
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
  presets,
  renderTooltip,
  renderTopBarActions,
  renderMobileTopBarActions,
  renderLayoutFooterExtra,
  onDragOver,
  onDragLeave,
  onDrop,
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
        className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--rtw-border,#e7dfd8)] px-3 py-2 transition-colors sm:px-4 ${
          isDropActive
            ? "bg-[var(--rtw-surface-drop,#f7ecea)] ring-1 ring-inset ring-[var(--rtw-accent,#602329)]/35"
            : "bg-[var(--rtw-surface,#fffdfb)]"
        }`}
      >
        <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-2">
          {minimizedPanels.length === 0 ? (
            <span className="text-[11px] font-medium text-[var(--rtw-text-faint,#8b7a72)]">
              Drag a panel here to minimize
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
                    onClick={() => onRestore(panel.id)}
                    title={renderTooltip ? undefined : `Restore ${panel.title}`}
                    className="inline-flex h-7 min-h-7 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-[var(--rtw-border-dashed,#d8cec7)] bg-transparent px-2.5 text-xs font-medium text-[var(--rtw-text-muted,#665b56)] transition-colors hover:border-[var(--rtw-accent,#602329)]/50 hover:bg-[var(--rtw-surface-subtle,#f4efe9)] hover:text-[var(--rtw-accent,#602329)]"
                  >
                    <PlusIcon className="size-3" />
                    <span aria-hidden="true" className="flex size-3.5 items-center justify-center">
                      {panel.icon}
                    </span>
                    <span>{panel.title}</span>
                  </button>
                </TooltipSlot>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            <TooltipSlot renderTooltip={renderTooltip} label="Reset layout" shortcut={["R"]} side="bottom">
              <button
                type="button"
                onClick={onResetLayout}
                aria-label="Reset layout"
                title={renderTooltip ? undefined : "Reset layout (R)"}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-muted,#665b56)] transition-colors hover:bg-[var(--rtw-surface-subtle,#f4efe9)] hover:text-[var(--rtw-text,#352c29)]"
              >
                <RotateCcwIcon className="size-3.5" />
              </button>
            </TooltipSlot>
            <LayoutPickerDialog
              iconOnly
              maxPanels={allPanels.length}
              presets={presets}
              currentOpenCount={activePanels.length}
              currentSignature={layoutSignature}
              onApplyLayout={onApplyLayout}
              onSaveAsDefault={onSaveAsDefault}
              renderFooterExtra={renderLayoutFooterExtra}
              renderTooltip={renderTooltip}
            />
          </div>

          {renderTopBarActions?.({
            openCount: activePanels.length,
            layoutSignature,
          })}
        </div>
      </header>
    );
  }

  return (
    <>
      <div className="relative flex shrink-0 items-center justify-between gap-2 border-b border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] px-3 py-2">
        {mobileActivePanel && mobileActivePanel.icon ? (
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="flex size-4 shrink-0 items-center text-[var(--rtw-accent,#602329)]">
              {mobileActivePanel.icon}
            </span>
            <span className="truncate text-sm font-semibold text-[var(--rtw-text,#352c29)]">
              {mobileActivePanel.title}
            </span>
            <button
              type="button"
              onClick={() => onCloseMobilePanel(mobileActivePanel.id)}
              aria-label={`Close ${mobileActivePanel.title}`}
              className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#71655f)] transition-colors hover:bg-[var(--rtw-surface-subtle,#f4efe9)] hover:text-[var(--rtw-text,#352c29)]"
            >
              <CloseIcon className="size-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-xs font-medium text-[var(--rtw-text-subtle,#71655f)]">
            Workspace
          </span>
        )}

        <div className="flex items-center gap-1">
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
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-muted,#665b56)] transition-colors hover:bg-[var(--rtw-surface-subtle,#f4efe9)] hover:text-[var(--rtw-text,#352c29)]"
              >
                <MenuIcon className="size-4" />
              </button>

              {mobileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-10 z-40 w-44 rounded-lg border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] p-1 shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileLayoutOpen(true);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[var(--rtw-text,#352c29)] hover:bg-[var(--rtw-surface-subtle,#f4efe9)]"
                  >
                    <LayoutIcon className="size-3.5 text-[var(--rtw-accent,#602329)]" />
                    <span>Choose layout</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onResetLayout();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[var(--rtw-text,#352c29)] hover:bg-[var(--rtw-surface-subtle,#f4efe9)]"
                  >
                    <RotateCcwIcon className="size-3.5 text-[var(--rtw-accent,#602329)]" />
                    <span>Reset layout</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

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
