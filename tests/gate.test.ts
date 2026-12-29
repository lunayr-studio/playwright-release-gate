import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { runReleaseGate } from "../src/runner.js";

const GOOD_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Healthy Fixture</title>
  <meta name="description" content="Valid description for SEO gate." />
  <link rel="canonical" href="http://127.0.0.1/good" />
  <meta property="og:title" content="Healthy Fixture" />
  <meta property="og:description" content="Valid OG description." />
</head>
<body>
  <header>
    <nav style="display:flex; gap:16px;">
      <a href="/good">Home</a>
      <a href="/about">About</a>
    </nav>
  </header>
  <main>
    <h1>Welcome</h1>
    <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Pixel" />
  </main>
</body>
</html>`;

const BROKEN_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;">
  <header style="position:relative; height:40px;">
    <a href="/missing" style="position:absolute; left:10px; top:10px; width:120px;">Link One</a>
    <a href="/good" style="position:absolute; left:30px; top:10px; width:120px;">Link Two</a>
  </header>
  <div style="width:2000px;">Overflow block</div>
  <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
  <button></button>
</body>
</html>`;

function startFixtureServer(): Promise<{ server: http.Server; baseUrl: string }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url === "/good" || req.url === "/about") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(GOOD_HTML);
        return;
      }
      if (req.url === "/broken") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(BROKEN_HTML);
        return;
      }
      res.writeHead(404);
      res.end("Not Found");
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        throw new Error("Unexpected server address");
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test("passes on valid page and fails on layout/seo/a11y/link regressions", async () => {
  const { server, baseUrl } = await startFixtureServer();
  try {
    const passResult = await runReleaseGate({ url: `${baseUrl}/good` });
    assert.equal(passResult.passed, true);
    assert.equal(passResult.errorCount, 0);

    const failResult = await runReleaseGate({ url: `${baseUrl}/broken` });
    assert.equal(failResult.passed, false);
    assert.ok(failResult.issues.some((i) => i.category === "seo" && i.severity === "error"));
    assert.ok(failResult.issues.some((i) => i.category === "layout" && i.message.includes("Horizontal overflow")));
    assert.ok(failResult.issues.some((i) => i.category === "layout" && i.message.includes("overlaps")));
    assert.ok(failResult.issues.some((i) => i.category === "a11y" && i.severity === "error"));
    assert.ok(failResult.issues.some((i) => i.category === "links" && i.message.includes("404")));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
