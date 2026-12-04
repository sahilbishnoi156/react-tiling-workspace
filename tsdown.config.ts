import { copyFileSync, mkdirSync } from "node:fs";
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  deps: {
    neverBundle: ["react", "react-dom"],
  },
  banner: {
    js: '"use client";',
  },
  hooks: {
    "build:done": () => {
      mkdirSync("dist", { recursive: true });
      copyFileSync("src/styles/theme.css", "dist/theme.css");
    },
  },
});
