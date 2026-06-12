#!/usr/bin/env node
"use strict";

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");

const PORT = Number(process.env.LINEAGE_CRM_PORT || 4173);
const HOST = process.env.LINEAGE_CRM_HOST || "127.0.0.1";
const ROOT = path.resolve(__dirname);
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(process.cwd(), "crm_data");
const CLIENTS_FILE = path.join(DATA_DIR, "clients.json");
const EVENTS_FILE = path.join(DATA_DIR, "events.jsonl");
const IMAGES_DIR = path.join(DATA_DIR, "images");

const sseClients = new Set();

function nowIso() {
  return new Date().toISOString();
}

function ensureDataFiles() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  if (!fs.existsSync(CLIENTS_FILE)) {
    fs.writeFileSync(CLIENTS_FILE, "[]\n");
  }
  if (!fs.existsSync(EVENTS_FILE)) {
    fs.writeFileSync(EVENTS_FILE, "");
  }
}

function readClients() {
  ensureDataFiles();
  return JSON.parse(fs.readFileSync(CLIENTS_FILE, "utf8"));
}

function writeClients(clients) {
  ensureDataFiles();
  fs.writeFileSync(CLIENTS_FILE, `${JSON.stringify(clients, null, 2)}\n`);
}

function appendEvent(type, payload) {
  const event = {
    id: crypto.randomUUID(),
    type,
    payload,
    created_at: nowIso(),
  };
  fs.appendFileSync(EVENTS_FILE, `${JSON.stringify(event)}\n`);
  broadcast(type, event);
  return event;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        req.destroy();
      reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function readLargeJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let rejected = false;
    req.on("data", (chunk) => {
      if (rejected) return;
      raw += chunk;
      if (raw.length > 100_000_000) {
        rejected = true;
        reject(new Error("Image upload is too large"));
      }
    });
    req.on("error", reject);
    req.on("end", () => {
      if (rejected) return;
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function readBufferBody(req, maxBytes = 250_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;
    req.on("data", (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        reject(new Error("Upload is too large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("error", reject);
    req.on("end", () => {
      if (!rejected) resolve(Buffer.concat(chunks));
    });
  });
}

function parseMultipartBody(buffer, contentType) {
  const boundaryMatch = String(contentType || "").match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch) {
    throw new Error("Missing multipart boundary");
  }

  const boundary = Buffer.from(`--${boundaryMatch[1] || boundaryMatch[2]}`);
  const parts = {};
  let cursor = 0;

  while (true) {
    const start = buffer.indexOf(boundary, cursor);
    if (start === -1) break;
    let partStart = start + boundary.length;
    if (buffer.slice(partStart, partStart + 2).toString() === "--") break;
    if (buffer.slice(partStart, partStart + 2).toString() === "\r\n") partStart += 2;

    const headerEnd = buffer.indexOf(Buffer.from("\r\n\r\n"), partStart);
    if (headerEnd === -1) break;
    const headerText = buffer.slice(partStart, headerEnd).toString("utf8");
    const bodyStart = headerEnd + 4;
    const next = buffer.indexOf(boundary, bodyStart);
    if (next === -1) break;
    let bodyEnd = next;
    if (buffer.slice(bodyEnd - 2, bodyEnd).toString() === "\r\n") bodyEnd -= 2;

    const disposition = headerText.match(/content-disposition:[^\r\n]+/i)?.[0] || "";
    const name = disposition.match(/name="([^"]+)"/)?.[1];
    const filename = disposition.match(/filename="([^"]*)"/)?.[1];
    const partContentType =
      headerText.match(/content-type:\s*([^\r\n]+)/i)?.[1]?.trim() || "text/plain";

    if (name) {
      parts[name] = {
        filename,
        contentType: partContentType,
        buffer: buffer.slice(bodyStart, bodyEnd),
      };
    }
    cursor = next + boundary.length;
  }

  return parts;
}

function normalizeString(value) {
  if (typeof value !== "string") return "";
  return value.trim();
}

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeString).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map(normalizeString)
      .filter(Boolean);
  }
  return [];
}

function buildClient(input, existing = {}) {
  const now = nowIso();
  const fullName = normalizeString(input.full_name ?? existing.full_name);

  return {
    id: existing.id || crypto.randomUUID(),
    full_name: fullName,
    email: normalizeString(input.email ?? existing.email),
    phone: normalizeString(input.phone ?? existing.phone),
    city: normalizeString(input.city ?? existing.city),
    status: normalizeString(input.status ?? existing.status) || "lead",
    priority: normalizeString(input.priority ?? existing.priority) || "medium",
    consent_status: normalizeString(input.consent_status ?? existing.consent_status) || "unknown",
    source: normalizeString(input.source ?? existing.source),
    budget_range: normalizeString(input.budget_range ?? existing.budget_range),
    next_action: normalizeString(input.next_action ?? existing.next_action),
    next_action_at: normalizeString(input.next_action_at ?? existing.next_action_at),
    physical_profile: {
      visual_contrast_index: normalizeString(
        input.physical_profile?.visual_contrast_index ??
          existing.physical_profile?.visual_contrast_index
      ),
      skin_tone_notes: normalizeString(
        input.physical_profile?.skin_tone_notes ?? existing.physical_profile?.skin_tone_notes
      ),
      hair_eye_notes: normalizeString(
        input.physical_profile?.hair_eye_notes ?? existing.physical_profile?.hair_eye_notes
      ),
      body_geometry_notes: normalizeString(
        input.physical_profile?.body_geometry_notes ??
          existing.physical_profile?.body_geometry_notes
      ),
    },
    style_profile: {
      archetypes: normalizeList(
        input.style_profile?.archetypes ?? existing.style_profile?.archetypes
      ),
      preferred_brands: normalizeList(
        input.style_profile?.preferred_brands ?? existing.style_profile?.preferred_brands
      ),
      avoided_items: normalizeList(
        input.style_profile?.avoided_items ?? existing.style_profile?.avoided_items
      ),
      palette_notes: normalizeString(
        input.style_profile?.palette_notes ?? existing.style_profile?.palette_notes
      ),
      silhouette_notes: normalizeString(
        input.style_profile?.silhouette_notes ?? existing.style_profile?.silhouette_notes
      ),
      fabric_notes: normalizeString(
        input.style_profile?.fabric_notes ?? existing.style_profile?.fabric_notes
      ),
      visual_character_index: normalizeString(
        input.style_profile?.visual_character_index ??
          existing.style_profile?.visual_character_index
      ),
    },
    measurements: {
      height: normalizeString(input.measurements?.height ?? existing.measurements?.height),
      jacket: normalizeString(input.measurements?.jacket ?? existing.measurements?.jacket),
      trouser: normalizeString(input.measurements?.trouser ?? existing.measurements?.trouser),
      shoe: normalizeString(input.measurements?.shoe ?? existing.measurements?.shoe),
      notes: normalizeString(input.measurements?.notes ?? existing.measurements?.notes),
    },
    notes: Array.isArray(existing.notes) ? existing.notes : [],
    images: Array.isArray(existing.images) ? existing.images : [],
    created_at: existing.created_at || now,
    updated_at: now,
  };
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl || "").match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("image_data must be a base64 data URL");
  }
  return {
    mimeType: match[1],
    buffer: Buffer.from(match[2], "base64"),
  };
}

function parsedImageFromInput(input) {
  const parsed = parseDataUrl(input.image_data);
  return {
    filename: normalizeString(input.filename),
    mimeType: parsed.mimeType,
    buffer: parsed.buffer,
    analysis: input.analysis || {},
  };
}

async function parsedImageFromMultipart(req) {
  const buffer = await readBufferBody(req);
  const parts = parseMultipartBody(buffer, req.headers["content-type"]);
  const image = parts.image;
  if (!image || !image.buffer.length) {
    throw new Error("image file is required");
  }

  let analysis = {};
  if (parts.analysis?.buffer?.length) {
    analysis = JSON.parse(parts.analysis.buffer.toString("utf8"));
  }

  return {
    filename: normalizeString(parts.filename?.buffer?.toString("utf8")) || image.filename,
    mimeType: image.contentType,
    buffer: image.buffer,
    analysis,
  };
}

function extensionForMime(mimeType) {
  return (
    {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
      "image/avif": ".avif",
      "image/gif": ".gif",
    }[mimeType] || ".img"
  );
}

function publicFilePath(urlPath) {
  const cleanPath = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, cleanPath));
  if (!filePath.startsWith(PUBLIC_DIR)) return null;
  return filePath;
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "application/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".svg": "image/svg+xml",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".avif": "image/avif",
      ".gif": "image/gif",
    }[ext] || "application/octet-stream"
  );
}

function serveStatic(req, res, pathname) {
  const filePath = publicFilePath(pathname);
  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    sendJson(res, 404, { error: "not found" });
    return;
  }
  res.writeHead(200, { "Content-Type": contentType(filePath) });
  fs.createReadStream(filePath).pipe(res);
}

function serveImage(req, res, pathname) {
  const relativePath = pathname.replace(/^\/client-images\//, "");
  const filePath = path.normalize(path.join(IMAGES_DIR, relativePath));
  if (!filePath.startsWith(IMAGES_DIR) || !fs.existsSync(filePath)) {
    sendJson(res, 404, { error: "image not found" });
    return;
  }
  res.writeHead(200, { "Content-Type": contentType(filePath) });
  fs.createReadStream(filePath).pipe(res);
}

function broadcast(type, event) {
  const payload = `event: ${type}\ndata: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

function handleEvents(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(`event: connected\ndata: ${JSON.stringify({ created_at: nowIso() })}\n\n`);
  sseClients.add(res);
  req.on("close", () => sseClients.delete(res));
}

async function handleApi(req, res, pathname) {
  if (req.method === "GET" && pathname === "/api/clients") {
    sendJson(res, 200, { clients: readClients() });
    return;
  }

  if (req.method === "POST" && pathname === "/api/clients") {
    const input = await readJsonBody(req);
    const client = buildClient(input);
    if (!client.full_name) {
      sendJson(res, 400, { error: "full_name is required" });
      return;
    }
    const clients = readClients();
    clients.unshift(client);
    writeClients(clients);
    appendEvent("client.created", { client });
    sendJson(res, 201, { client });
    return;
  }

  const clientMatch = pathname.match(/^\/api\/clients\/([^/]+)$/);
  if (clientMatch && req.method === "PUT") {
    const id = clientMatch[1];
    const input = await readJsonBody(req);
    const clients = readClients();
    const index = clients.findIndex((client) => client.id === id);
    if (index === -1) {
      sendJson(res, 404, { error: "client not found" });
      return;
    }
    const client = buildClient(input, clients[index]);
    clients[index] = client;
    writeClients(clients);
    appendEvent("client.updated", { client });
    sendJson(res, 200, { client });
    return;
  }

  const noteMatch = pathname.match(/^\/api\/clients\/([^/]+)\/notes$/);
  if (noteMatch && req.method === "POST") {
    const id = noteMatch[1];
    const input = await readJsonBody(req);
    const body = normalizeString(input.body);
    if (!body) {
      sendJson(res, 400, { error: "body is required" });
      return;
    }
    const clients = readClients();
    const client = clients.find((item) => item.id === id);
    if (!client) {
      sendJson(res, 404, { error: "client not found" });
      return;
    }
    const note = {
      id: crypto.randomUUID(),
      body,
      kind: normalizeString(input.kind) || "note",
      created_at: nowIso(),
    };
    client.notes = Array.isArray(client.notes) ? client.notes : [];
    client.notes.unshift(note);
    client.updated_at = nowIso();
    writeClients(clients);
    appendEvent("client.note.created", { client_id: id, note });
    sendJson(res, 201, { note });
    return;
  }

  const imageMatch = pathname.match(/^\/api\/clients\/([^/]+)\/images$/);
  if (imageMatch && req.method === "POST") {
    const id = imageMatch[1];
    const isMultipart = String(req.headers["content-type"] || "").startsWith("multipart/form-data");
    const clients = readClients();
    const client = clients.find((item) => item.id === id);
    if (!client) {
      sendJson(res, 404, { error: "client not found" });
      return;
    }

    let uploaded;
    try {
      uploaded = isMultipart
        ? await parsedImageFromMultipart(req)
        : parsedImageFromInput(await readLargeJsonBody(req));
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
    if (!uploaded.mimeType.startsWith("image/")) {
      sendJson(res, 400, { error: "file must be an image" });
      return;
    }
    if (uploaded.buffer.length > 200_000_000) {
      sendJson(res, 413, { error: "image file is too large" });
      return;
    }

    const md5 = crypto.createHash("md5").update(uploaded.buffer).digest("hex");
    const sha256 = crypto.createHash("sha256").update(uploaded.buffer).digest("hex");
    const imageId = md5;
    const ext = extensionForMime(uploaded.mimeType);
    const clientImageDir = path.join(IMAGES_DIR, id);
    const filePath = path.join(clientImageDir, `${imageId}${ext}`);
    fs.mkdirSync(clientImageDir, { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, uploaded.buffer);
    }

    const asset = {
      id: imageId,
      filename: uploaded.filename || `${imageId}${ext}`,
      mime_type: uploaded.mimeType,
      bytes: uploaded.buffer.length,
      md5,
      sha256,
      url: `/client-images/${id}/${imageId}${ext}`,
      uploaded_at: nowIso(),
      analysis: uploaded.analysis || {},
    };

    client.images = Array.isArray(client.images) ? client.images : [];
    const existingIndex = client.images.findIndex((image) => image.id === imageId);
    if (existingIndex === -1) {
      client.images.unshift(asset);
    } else {
      client.images[existingIndex] = asset;
    }

    client.notes = Array.isArray(client.notes) ? client.notes : [];
    client.notes.unshift({
      id: crypto.randomUUID(),
      kind: "image",
      body: `Uploaded image: ${asset.analysis?.summary || asset.filename}`,
      created_at: nowIso(),
    });
    client.updated_at = nowIso();
    writeClients(clients);
    appendEvent("client.image.created", { client_id: id, image: asset });
    sendJson(res, 201, { image: asset });
    return;
  }

  if (req.method === "GET" && pathname === "/api/export") {
    sendJson(res, 200, {
      exported_at: nowIso(),
      clients: readClients(),
    });
    return;
  }

  sendJson(res, 404, { error: "not found" });
}

ensureDataFiles();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === "/events") {
      handleEvents(req, res);
      return;
    }
    if (url.pathname.startsWith("/client-images/")) {
      serveImage(req, res, url.pathname);
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url.pathname);
      return;
    }
    serveStatic(req, res, url.pathname);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`LINEAGE CRM listening on http://${HOST}:${PORT}`);
  console.log(`Client data: ${CLIENTS_FILE}`);
});
