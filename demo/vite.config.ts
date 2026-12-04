import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    host: "0.0.0.0",
    hmr: false,
  },
  resolve: {
    alias: {
      "react-tiling-workspace/theme.css": path.resolve(__dirname, "../src/styles/theme.css"),
      "react-tiling-workspace": path.resolve(__dirname, "../src/index.ts"),
    },
  },
});
