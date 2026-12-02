import http from "node:http";
import { query, write } from "./database.mjs";
import { createHash, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const password = process.env.ADMIN_PASSWORD;
const expected = digest("admin:" + password);
const featured = JSON.parse(readFileSync("content/projects.json", "utf8"));
const profile = JSON.parse(readFileSync("content/profile.json", "utf8"));
const projectList =
  "SELECT url,title,description,category FROM projects ORDER BY created DESC,url";
async function cards(q = query) {
  const original = [
    ...(await q(projectList)).map((p) => ({ ...p, id: "repo:" + p.url })),
    ...featured.map((p) => ({
      ...p,
      id: "featured:" + (p.id || p.kind || p.title),
    })),
  ];
  const edits = new Map(
    (await q("SELECT id,fields FROM card_edits")).map((r) => [
      r.id,
      JSON.parse(r.fields),
    ]),
  );
  const images = new Set(
    (await q("SELECT id FROM card_images")).map((r) => r.id),
  );
  return original.map((p) => ({
    ...p,
    ...edits.get(p.id),
    image: images.has(p.id) ? "/card-image?id=" + encodeURIComponent(p.id) : "",
  }));
}
async function socials() {
  const [row] = await query(
    "SELECT value FROM site_settings WHERE name='socials'",
  );
  return row
    ? JSON.parse(row.value)
    : [{ label: "GitHub", url: profile.github }];
}
function imageData(value) {
  if (!value) return null;
  const m =
    typeof value === "string" &&
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!m) throw Error("Choose a PNG, JPG, or WebP image.");
  const bytes = Buffer.from(m[2], "base64");
  const valid = {
    png: bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    jpeg: bytes.subarray(0, 3).toString("hex") === "ffd8ff",
    webp:
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP",
  };
  if (!valid[m[1]] || bytes.length > 2 * 1024 * 1024)
    throw Error("Choose a valid image under 2 MB.");
  return { bytes, mime: "image/" + m[1] };
}
async function saveImage(q, id, image, remove) {
  if (image)
    await q(
      "INSERT INTO card_images VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET bytes=excluded.bytes,mime=excluded.mime",
      [id, image.bytes, image.mime],
    );
  else if (remove) await q("DELETE FROM card_images WHERE id=?", [id]);
}
async function saveFields(q, id, fields) {
  await q(
    "INSERT INTO card_edits VALUES(?,?) ON CONFLICT(id) DO UPDATE SET fields=excluded.fields",
    [id, JSON.stringify(fields)],
  );
}
function duplicate(items, url, id) {
  return (
    url &&
    items.some((p) => p.id !== id && p.url.toLowerCase() === url.toLowerCase())
  );
}
function extraFields(form) {
  return {
    detail: String(form.detail || "").slice(0, 5000),
    tags: String(form.tags || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10),
    imageAlt: String(form.imageAlt || "").slice(0, 200),
  };
}
const assets = new Map([
  ["/", ["text/html; charset=utf-8", readFileSync("dist/index.html")]],
  ["/app.js", ["text/javascript; charset=utf-8", readFileSync("dist/app.js")]],
  ["/app.css", ["text/css; charset=utf-8", readFileSync("dist/app.css")]],
]);

function digest(value) {
  return createHash("sha256").update(value).digest();
}

function authorized(req) {
  const header = req.headers.authorization || "";
  if (!password || !header.startsWith("Basic ")) return false;
  const supplied = Buffer.from(header.slice(6), "base64").toString("utf8");
  return timingSafeEqual(digest(supplied), expected);
}

function json(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

async function readForm(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 3 * 1024 * 1024) throw Error("Project form is too large.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function publish(req, res) {
  let form;
  try {
    form = await readForm(req);
  } catch {
    return json(res, 400, { error: "Invalid project form." });
  }
  const match =
    typeof form?.url === "string" &&
    /^https:\/\/github\.com\/([a-z0-9-]+)\/([a-z0-9._-]+)\/?$/i.exec(
      form.url.trim(),
    );
  const repo = match && match[2].replace(/\.git$/i, "");
  if (
    !repo ||
    /^\.+$/.test(repo) ||
    !["FPGA", "Data Science", "Other"].includes(form.category)
  ) {
    return json(res, 400, {
      error: "Enter a GitHub repository URL and select a category.",
    });
  }
  const url = "https://github.com/" + match[1] + "/" + repo;
  if (duplicate(await cards(), url)) {
    return json(res, 409, {
      error: "This repository is already in the portfolio.",
    });
  }

  let summary = "";
  try {
    const result = await fetch(
      "https://api.github.com/repos/" + match[1] + "/" + repo,
      {
        headers: { "User-Agent": "engineering-portfolio" },
        signal: AbortSignal.timeout(4500),
      },
    );
    if (result.status === 404)
      return json(res, 400, {
        error: "GitHub could not find that public repository.",
      });
    if (result.ok) summary = (await result.json()).description || "";
  } catch {
    /* Manual entries still work when the GitHub API is unavailable. */
  }
  const title = (
    String(form.title || "").trim() || repo.replace(/[-_]+/g, " ")
  ).slice(0, 100);
  const description = (
    String(form.description || "").trim() ||
    summary ||
    "Explore the project on GitHub."
  ).slice(0, 500);
  let image;
  try {
    image = imageData(form.image);
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
  const inserted = await write(async (q) => {
    if (duplicate(await cards(q), url)) return false;
    const rows = await q(
      "INSERT INTO projects VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING url",
      [url, title, description, form.category, Date.now()],
    );
    if (!rows.length) return false;
    await saveFields(q, "repo:" + url, extraFields(form));
    await saveImage(q, "repo:" + url, image, false);
    return true;
  });
  if (!inserted)
    return json(res, 409, { error: "This repository is already published." });
  return json(res, 201, { url, title, description, category: form.category });
}

async function route(req, res) {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname.replace(/\/$/, "") || "/";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (url.pathname === "/admin" && req.method === "GET") {
    res.writeHead(308, { Location: "/admin/" });
    return res.end();
  }
  if (path === "/admin" || path.startsWith("/admin/")) {
    if (!password)
      return json(res, 503, {
        error: "Set ADMIN_PASSWORD and restart to enable admin.",
      });
    if (!authorized(req)) {
      res.setHeader(
        "WWW-Authenticate",
        'Basic realm="Portfolio admin", charset="UTF-8"',
      );
      return json(res, 401, { error: "Owner login required." });
    }
  }
  if (
    req.method === "GET" &&
    (path === "/api/projects" || path === "/admin/projects")
  ) {
    return json(res, 200, await query(projectList));
  }
  if (path === "/api/portfolio" && req.method === "GET")
    return json(res, 200, { cards: await cards(), socials: await socials() });
  if (path === "/card-image" && req.method === "GET") {
    const [row] = await query("SELECT bytes,mime FROM card_images WHERE id=?", [
      url.searchParams.get("id") || "",
    ]);
    if (!row) return json(res, 404, { error: "Image unavailable." });
    res.writeHead(200, { "Content-Type": row.mime });
    return res.end(Buffer.from(row.bytes));
  }
  if (
    path.startsWith("/admin/") &&
    ["POST", "PUT", "DELETE"].includes(req.method)
  ) {
    const origin =
      process.env.PUBLIC_ORIGIN ||
      process.env.RENDER_EXTERNAL_URL ||
      "http://" + req.headers.host;
    if (req.headers.origin !== origin)
      return json(res, 403, { error: "Origin mismatch. Check PUBLIC_ORIGIN." });
    if (path === "/admin/projects" && req.method === "POST")
      return publish(req, res);
    if (path === "/admin/projects" && req.method === "DELETE") {
      const original = url.searchParams.get("url") || "";
      await write(async (q) => {
        await q("DELETE FROM projects WHERE url=?", [original]);
        await q("DELETE FROM card_edits WHERE id=?", ["repo:" + original]);
        await saveImage(q, "repo:" + original, null, true);
      });
      return json(res, 200, { ok: true });
    }
    if (req.method === "PUT") {
      let form;
      try {
        form = await readForm(req);
      } catch {
        return json(res, 400, { error: "Invalid form or image too large." });
      }
      if (path === "/admin/socials") {
        const links = form?.links;
        if (
          !Array.isArray(links) ||
          links.length > 12 ||
          links.some(
            (l) =>
              !l ||
              typeof l.label !== "string" ||
              !l.label.trim() ||
              l.label.length > 50 ||
              typeof l.url !== "string" ||
              l.url.length > 2000 ||
              !URL.canParse(l.url) ||
              new URL(l.url).protocol !== "https:",
          )
        )
          return json(res, 400, {
            error: "Give every link a name and a full HTTPS URL.",
          });
        await write((q) =>
          q(
            "INSERT INTO site_settings VALUES('socials',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value",
            [JSON.stringify(links)],
          ),
        );
        return json(res, 200, { ok: true });
      }
      if (path === "/admin/projects") {
        const id = url.searchParams.get("id");
        const repo = String(form?.url || "")
          .trim()
          .replace(/\/$/, "");
        if (
          (repo &&
            !/^https:\/\/github\.com\/[a-z0-9-]+\/[a-z0-9._-]+$/i.test(repo)) ||
          !form?.title?.trim() ||
          !["FPGA", "Data Science", "Other"].includes(form.category)
        )
          return json(res, 400, {
            error: "Check the title, repository URL, and category.",
          });

        let image;
        try {
          image = imageData(form.image);
        } catch (e) {
          return json(res, 400, { error: e.message });
        }
        const status = await write(async (q) => {
          const items = await cards(q);
          if (!items.some((p) => p.id === id)) return 404;
          if (duplicate(items, repo, id)) return 409;
          await saveFields(q, id, {
            title: form.title.trim().slice(0, 100),
            url: repo,
            category: form.category,
            description: String(form.description || "").slice(0, 500),
            ...extraFields(form),
          });
          await saveImage(q, id, image, form.removeImage);
          return 200;
        });
        if (status !== 200)
          return json(res, status, {
            error:
              status === 404
                ? "Project no longer exists."
                : "That repository is already listed.",
          });
        return json(res, 200, { ok: true });
      }
    }
  }
  if (path === "/healthz" && req.method === "GET") {
    await query("SELECT 1");
    return json(res, 200, { ok: true });
  }
  const asset = assets.get(path === "/admin" ? "/" : path);
  if (req.method === "GET" && asset) {
    res.writeHead(200, { "Content-Type": asset[0] });
    return res.end(asset[1]);
  }
  return json(res, 404, { error: "Page not found." });
}

http
  .createServer((req, res) => {
    route(req, res).catch((err) => {
      console.error("Portfolio request failed:", err.message);
      if (!res.headersSent)
        json(res, 500, { error: "Could not complete the request." });
      else res.end();
    });
  })
  .listen(port, host, () =>
    console.log("Portfolio listening at http://" + host + ":" + port),
  );
