export type ThemePreset = {
  id: string;
  label: string;
  tagline: string;
  mode: "dark" | "light";
  preview: {
    bg: string;
    surface: string;
    header: string;
    border: string;
    accent: string;
  };
  vars: Record<string, string>;
};

type ThemePalette = {
  mode: "dark" | "light";
  tagline: string;
  accent: string;
  accentHover: string;
  accentRgb: [number, number, number];
  accentForeground: string;
  /** [bg, surface, header, muted, subtle, hover, drop] */
  surfaces: [string, string, string, string, string, string, string];
  /** [border, borderStrong, borderMuted, borderDashed] */
  borders: [string, string, string, string];
  /** [text, textStrong, textMuted, textSubtle, textFaint] */
  text: [string, string, string, string, string];
  panelShadow: string;
  dialogShadow: string;
};

function makeTheme(id: string, label: string, palette: ThemePalette): ThemePreset {
  const rgba = (opacity: number) => `rgba(${palette.accentRgb.join(", ")}, ${opacity})`;
  const [bg, surface, header, muted, subtle, hover, drop] = palette.surfaces;
  const [border, borderStrong, borderMuted, borderDashed] = palette.borders;
  const [text, textStrong, textMuted, textSubtle, textFaint] = palette.text;

  return {
    id,
    label,
    tagline: palette.tagline,
    mode: palette.mode,
    preview: {
      bg,
      surface,
      header,
      border,
      accent: palette.accent,
    },
    vars: {
      "--rtw-accent": palette.accent,
      "--rtw-accent-hover": palette.accentHover,
      "--rtw-accent-foreground": palette.accentForeground,
      "--rtw-accent-tint": rgba(palette.mode === "dark" ? 0.16 : 0.11),
      "--rtw-accent-tint-strong": rgba(palette.mode === "dark" ? 0.24 : 0.18),
      "--rtw-accent-ring": rgba(palette.mode === "dark" ? 0.55 : 0.45),
      "--rtw-accent-ring-subtle": rgba(palette.mode === "dark" ? 0.34 : 0.26),
      "--rtw-bg": bg,
      "--rtw-surface": surface,
      "--rtw-surface-header": header,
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

export const STUDIO_THEMES: ThemePreset[] = [
  makeTheme("obsidian", "Obsidian", {
    mode: "dark",
    tagline: "Carbon & Indigo",
    accent: "#818cf8",
    accentHover: "#6366f1",
    accentRgb: [129, 140, 248],
    accentForeground: "#0b1020",
    surfaces: [
      "#090b10",
      "#11141c",
      "#151924",
      "#131722",
      "#191f2d",
      "#21283a",
      "rgba(129, 140, 248, 0.12)",
    ],
    borders: ["#22293a", "#313b52", "#1b2130", "#424f6d"],
    text: ["#d5dce8", "#f4f7fc", "#9aa6be", "#8290ab", "#616e87"],
    panelShadow: "0 2px 10px rgba(0, 0, 0, 0.36)",
    dialogShadow: "0 28px 72px rgba(0, 0, 0, 0.65)",
  }),
  makeTheme("emerald-terminal", "Verdant", {
    mode: "dark",
    tagline: "Deep Pine & Mint",
    accent: "#34d399",
    accentHover: "#10b981",
    accentRgb: [52, 211, 153],
    accentForeground: "#052016",
    surfaces: [
      "#070d0b",
      "#0e1714",
      "#121e1a",
      "#101a16",
      "#172520",
      "#1f312b",
      "rgba(52, 211, 153, 0.12)",
    ],
    borders: ["#1d3029", "#2c463d", "#172620", "#3d5e52"],
    text: ["#d3e5dd", "#f2faf6", "#95b2a6", "#7a988b", "#5c786c"],
    panelShadow: "0 2px 10px rgba(0, 0, 0, 0.38)",
    dialogShadow: "0 28px 72px rgba(0, 0, 0, 0.65)",
  }),
  makeTheme("arctic-night", "Arctic", {
    mode: "dark",
    tagline: "Midnight & Sky",
    accent: "#38bdf8",
    accentHover: "#0ea5e9",
    accentRgb: [56, 189, 248],
    accentForeground: "#061b29",
    surfaces: [
      "#070c14",
      "#0e1623",
      "#121d2d",
      "#101928",
      "#162336",
      "#1e2f47",
      "rgba(56, 189, 248, 0.12)",
    ],
    borders: ["#1e2e44", "#2d4360", "#172436", "#3d597e"],
    text: ["#d2e2f2", "#f2f8fd", "#92aec9", "#7997b4", "#5c7894"],
    panelShadow: "0 2px 10px rgba(0, 0, 0, 0.38)",
    dialogShadow: "0 28px 72px rgba(0, 0, 0, 0.65)",
  }),
  makeTheme("amber-noir", "Amber Noir", {
    mode: "dark",
    tagline: "Espresso & Gold",
    accent: "#fbbf24",
    accentHover: "#f59e0b",
    accentRgb: [251, 191, 36],
    accentForeground: "#1e1304",
    surfaces: [
      "#0d0a08",
      "#16120f",
      "#1c1713",
      "#181410",
      "#231d17",
      "#2e261f",
      "rgba(251, 191, 36, 0.12)",
    ],
    borders: ["#2e251e", "#43362c", "#241d17", "#59483b"],
    text: ["#e6ddd4", "#fbf7f2", "#b7a798", "#9b8a7a", "#78695c"],
    panelShadow: "0 2px 10px rgba(0, 0, 0, 0.4)",
    dialogShadow: "0 28px 72px rgba(0, 0, 0, 0.68)",
  }),
  makeTheme("alabaster", "Alabaster", {
    mode: "light",
    tagline: "Crisp Studio Cobalt",
    accent: "#4f46e5",
    accentHover: "#4338ca",
    accentRgb: [79, 70, 229],
    accentForeground: "#ffffff",
    surfaces: [
      "#eef2f7",
      "#ffffff",
      "#f8fafd",
      "#f4f7fb",
      "#ebf0f7",
      "#e2e8f2",
      "rgba(79, 70, 229, 0.08)",
    ],
    borders: ["#dce3ee", "#c5d0e1", "#e9eef5", "#b2c0d6"],
    text: ["#1e293b", "#0f172a", "#475569", "#5c6d85", "#8393a8"],
    panelShadow: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)",
    dialogShadow: "0 24px 64px rgba(15, 23, 42, 0.18)",
  }),
  makeTheme("paper-ink", "Paper & Ink", {
    mode: "light",
    tagline: "Editorial Crimson",
    accent: "#9f1239",
    accentHover: "#881337",
    accentRgb: [159, 18, 57],
    accentForeground: "#ffffff",
    surfaces: [
      "#f2efe9",
      "#fdfcfa",
      "#f8f5f0",
      "#f5f1eb",
      "#ede8e0",
      "#e5dfd5",
      "rgba(159, 18, 57, 0.08)",
    ],
    borders: ["#e2dbd0", "#cfc5b7", "#ece6dc", "#bfb3a3"],
    text: ["#2b2522", "#1a1513", "#5c524c", "#70655e", "#8f837b"],
    panelShadow: "0 1px 2px rgba(40, 28, 22, 0.05), 0 4px 12px rgba(40, 28, 22, 0.03)",
    dialogShadow: "0 24px 64px rgba(40, 28, 22, 0.18)",
  }),
  makeTheme("sage-studio", "Sage Studio", {
    mode: "light",
    tagline: "Botanical Forest",
    accent: "#15803d",
    accentHover: "#166534",
    accentRgb: [21, 128, 61],
    accentForeground: "#ffffff",
    surfaces: [
      "#edf3ee",
      "#ffffff",
      "#f6faf7",
      "#f2f7f3",
      "#e8f0ea",
      "#dde8e0",
      "rgba(21, 128, 61, 0.08)",
    ],
    borders: ["#d3e1d6", "#bacfbe", "#e5eee7", "#a6bfa9"],
    text: ["#1c3024", "#0f2016", "#425c4c", "#567060", "#768f80"],
    panelShadow: "0 1px 2px rgba(18, 42, 26, 0.05), 0 4px 12px rgba(18, 42, 26, 0.03)",
    dialogShadow: "0 24px 64px rgba(18, 42, 26, 0.18)",
  }),
  makeTheme("nordic-frost", "Nordic Frost", {
    mode: "light",
    tagline: "Ice Slate & Ocean",
    accent: "#0284c7",
    accentHover: "#0369a1",
    accentRgb: [2, 132, 199],
    accentForeground: "#ffffff",
    surfaces: [
      "#edf3f8",
      "#ffffff",
      "#f6fafe",
      "#f1f7fc",
      "#e7f0f8",
      "#dce8f3",
      "rgba(2, 132, 199, 0.08)",
    ],
    borders: ["#d4e2ee", "#bbd0e2", "#e5eef6", "#a4bed6"],
    text: ["#1a2d3d", "#0c1b29", "#445e73", "#587388", "#7992a6"],
    panelShadow: "0 1px 2px rgba(12, 32, 54, 0.05), 0 4px 12px rgba(12, 32, 54, 0.03)",
    dialogShadow: "0 24px 64px rgba(12, 32, 54, 0.18)",
  }),
];
