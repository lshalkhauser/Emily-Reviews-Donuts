import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".avif": "image/avif",
    ".json": "application/json",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".woff2": "font/woff2",
};
const base = resolve("dist");
const server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const file = resolve(base, "." + url.pathname + (url.pathname.endsWith("/") ? "index.html" : ""));
    if (!file.startsWith(base + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
        res.writeHead(404).end("File not found");
        return;
    }
    res.setHeader("Content-Type", mime[extname(file)] || "application/octet-stream");
    createReadStream(file).pipe(res);
});
server.listen(8080, "127.0.0.1", () => console.log("Open http://127.0.0.1:8080/"));
