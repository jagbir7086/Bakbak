import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      // Enable polyfills for Node.js globals & modules needed by simple-peer
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }),
  ],
});
