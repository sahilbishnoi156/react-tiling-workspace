import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function SvgIcon({
  children,
  className = "size-4",
  ...rest
}: IconProps) {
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
      {...rest}
    >
      {children}
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </SvgIcon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </SvgIcon>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M5 12h14" />
    </SvgIcon>
  );
}

export function ChevronUpIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m18 15-6-6-6 6" />
    </SvgIcon>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m6 9 6 6 6-6" />
    </SvgIcon>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m15 18-6-6 6-6" />
    </SvgIcon>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m9 18 6-6-6-6" />
    </SvgIcon>
  );
}

export function GripVerticalIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="9" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="18" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="18" r="1" fill="currentColor" stroke="none" />
    </SvgIcon>
  );
}

export function FoldHorizontalIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 3v18" />
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
    </SvgIcon>
  );
}

export function PanelFoldHorizontalIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M2 12h6" />
      <path d="M22 12h-6" />
      <path d="M12 3v18" />
      <path d="m5 9 3 3-3 3" />
      <path d="m19 9-3 3 3 3" />
    </SvgIcon>
  );
}

export function PanelFoldVerticalIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 2v6" />
      <path d="M12 22v-6" />
      <path d="M3 12h18" />
      <path d="m9 5 3 3 3-3" />
      <path d="m9 19 3-3 3 3" />
    </SvgIcon>
  );
}

export function PanelUnfoldHorizontalIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 3v18" />
      <path d="M8 12H2" />
      <path d="M16 12h6" />
      <path d="m5 9-3 3 3 3" />
      <path d="m19 9 3 3-3 3" />
    </SvgIcon>
  );
}

export function PanelUnfoldVerticalIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M3 12h18" />
      <path d="M12 8V2" />
      <path d="M12 16v6" />
      <path d="m9 5 3-3 3 3" />
      <path d="m9 19 3 3 3-3" />
    </SvgIcon>
  );
}

export function MaximizeIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <polyline points="15 3 21 3 21 9" />
      <polyline points="9 21 3 21 3 15" />
      <line x1="21" x2="14" y1="3" y2="10" />
      <line x1="3" x2="10" y1="21" y2="14" />
    </SvgIcon>
  );
}

export function MinimizeIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <polyline points="4 14 10 14 10 20" />
      <polyline points="20 10 14 10 14 4" />
      <line x1="14" x2="21" y1="10" y2="3" />
      <line x1="3" x2="10" y1="21" y2="14" />
    </SvgIcon>
  );
}

export function DockIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2.5" />
      <path d="M3 8h18" />
      <path d="m9 15 3-3 3 3" />
    </SvgIcon>
  );
}

export function LayoutIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2.5" />
      <path d="M3 9h18" />
      <path d="M9 21V9" />
    </SvgIcon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M20 6 9 17l-5-5" />
    </SvgIcon>
  );
}

export function BookmarkIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
    </SvgIcon>
  );
}

export function RotateCcwIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </SvgIcon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="6" y2="6" />
      <line x1="4" x2="20" y1="18" y2="18" />
    </SvgIcon>
  );
}

export function LoaderIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </SvgIcon>
  );
}
