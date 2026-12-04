import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/mobile.ts", "src/layout-picker.ts", "src/topbar.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: false,
  outDir: "dist/components",
  deps: {
    neverBundle: ["react", "react-dom"],
  },
  banner: {
    js: '"use client";',
  },
});
