import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/server.ts", "src/shortcuts.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: false,
  outDir: "dist/server",
  deps: {
    neverBundle: ["react", "react-dom"],
  },
});
