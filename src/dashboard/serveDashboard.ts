import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AppError } from "../errors/AppError.js";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export function serveDashboard(port: number): Promise<void> {
  const cwdRoot = resolve(process.cwd(), "dashboard", "dist");
  const cliFile = fileURLToPath(import.meta.url);
  const cliDir = dirname(cliFile);
  const packagedRoot = resolve(cliDir, "..", "dashboard", "dist");
  const root = existsSync(cwdRoot) ? cwdRoot : packagedRoot;
  if (!existsSync(root)) {
    throw new AppError(
      "Dashboard build not found. Reinstall mergecost package or run dashboard build in source repo.",
    );
  }
  return new Promise((resolvePromise) => {
    const server = createServer((req, res) => {
      const rawPath = req.url?.split("?")[0] || "/";
      const requestPath = rawPath === "/" ? "/index.html" : rawPath;
      const fullPath = resolve(join(root, requestPath));
      const safePath = fullPath.startsWith(root) ? fullPath : join(root, "index.html");
      const target = existsSync(safePath) && statSync(safePath).isFile() ? safePath : join(root, "index.html");
      const contentType = MIME[extname(target)] ?? "application/octet-stream";
      res.setHeader("Content-Type", contentType);
      createReadStream(target).pipe(res);
    });
    server.listen(port, () => resolvePromise());
  });
}
