import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GAME_ROOT = path.resolve(__dirname, "../..");

const MIME: Record<string, string> = {
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

function serveGameFilesPlugin(): Plugin {
  const attach = (middlewares: { use: (fn: (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b?: Buffer | string) => void }, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      const urlPath = (req.url || "").split("?")[0];
      let relRoot = "";
      let subPath = "";
      if (urlPath.startsWith("/game-js/")) {
        relRoot = "js";
        subPath = urlPath.slice("/game-js/".length);
      } else if (urlPath.startsWith("/game-assets/")) {
        relRoot = "assets";
        subPath = urlPath.slice("/game-assets/".length);
      } else {
        next();
        return;
      }
      const target = path.resolve(GAME_ROOT, relRoot, subPath);
      const base = path.resolve(GAME_ROOT, relRoot);
      if (!target.startsWith(base) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
      res.setHeader("Cache-Control", "no-store");
      res.end(fs.readFileSync(target));
    });
  };
  return {
    name: "serve-vovinam-game-files",
    configureServer(server) { attach(server.middlewares); },
    configurePreviewServer(server) { attach(server.middlewares); },
  };
}

export default defineConfig({
  plugins: [serveGameFilesPlugin(), react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
