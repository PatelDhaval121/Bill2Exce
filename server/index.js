import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createAuthApi } from "./auth.js";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distDirectory = resolve(projectRoot, "dist");
const indexFile = resolve(distDirectory, "index.html");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const authApi = createAuthApi(process.env);

const sendText = (response, status, message) => {
  response.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(message);
};

const serveStatic = (request, response) => {
  if (!existsSync(indexFile)) {
    sendText(response, 503, "Production build not found. Run npm run build first.");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    sendText(response, 400, "Invalid request path.");
    return;
  }

  if (pathname.startsWith("/api/")) {
    sendText(response, 404, "API endpoint not found.");
    return;
  }

  let filePath = resolve(distDirectory, `.${pathname}`);
  const relativePath = relative(distDirectory, filePath);
  if (
    relativePath === ".." ||
    relativePath.startsWith(`..${sep}`) ||
    relativePath.startsWith(sep)
  ) {
    sendText(response, 400, "Invalid request path.");
    return;
  }

  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    filePath = indexFile;
  }

  response.writeHead(200, {
    "Cache-Control": filePath === indexFile ? "no-cache" : "public, max-age=3600",
    "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
  });

  if (request.method === "HEAD") {
    response.end();
    return;
  }

  createReadStream(filePath)
    .on("error", () => {
      if (!response.headersSent) {
        sendText(response, 500, "Could not read the requested file.");
      } else {
        response.destroy();
      }
    })
    .pipe(response);
};

const server = createServer((request, response) => {
  authApi(request, response, () => serveStatic(request, response));
});

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";

server.listen(port, host, () => {
  console.log(`Bill2Excel server listening on http://${host}:${port}`);
});
