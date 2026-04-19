import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    // @monaco-editor/react must use the same React instance as the app or hooks throw
    // ("Invalid hook call" / Cannot read properties of null (reading 'useState')).
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: ["@monaco-editor/react", "monaco-editor"],
  },
}));
