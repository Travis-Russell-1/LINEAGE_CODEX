#!/usr/bin/env node
"use strict";

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");

const HOST = process.env.LINEAGE_API_HOST || "127.0.0.1";
const PORT = Number(process.env.LINEAGE_API_PORT || 2120);
const ROOT = process.cwd();
const LAKE_ROOT = path.join(ROOT, "data_lake");
const RECORDS_DIR = path.join(LAKE_ROOT, "records");
const MANIFESTS_DIR = path.join(LAKE_ROOT, "manifests");
const API_INGEST_DIR = path.join(LAKE_ROOT, "api_ingest");
const API_QUEUE_DIR = path.join(API_INGEST_DIR, "queued");
const API_EVENTS_FILE = path.join(API_INGEST_DIR, "events.jsonl");

function nowIso() {
  return new Date().toISOString();
}

function ensureDirs() {
  for (const dir of [RECORDS_DIR, MANIFESTS_DIR, API_INGEST_DIR, API_QUEUE_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(API_EVENTS_FILE)) {
    fs.writeFileSync(API_EVENTS_FILE, "");
  }
}

function sendJson(res, status, payload) {
  const body = `${JSON.stringify(payload, null, 2)}\n`;
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 10_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;

    req.on("data", (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        reject(new Error("Request body too large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("error", reject);
    req.on("end", () => {
      if (rejected) return;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error(`Invalid JSON: ${error.message}`));
      }
    });
  });
}

function stableHash(input, algorithm = "sha256") {
  return crypto.createHash(algorithm).update(input).digest("hex");
}

function parseImageContext(payload) {
  const context = payload.image_context;
  if (!context) return {};
  if (typeof context === "object") return context;
  if (typeof context !== "string") {
    throw new Error("image_context must be a JSON string or object");
  }
  try {
    return JSON.parse(context);
  } catch (error) {
    throw new Error(`image_context is not valid JSON: ${error.message}`);
  }
}

function normalizeTags(payload, context) {
  if (Array.isArray(context.ontology?.tags)) {
    return context.ontology.tags.filter(Boolean).map(String);
  }
  if (Array.isArray(payload.tags)) {
    return payload.tags.filter(Boolean).map(String);
  }
  if (typeof payload.ingest_tag === "string" && payload.ingest_tag.trim()) {
    return payload.ingest_tag
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return [];
}

function buildRecord(payload) {
  const context = parseImageContext(payload);
  const sourceUrl = payload.image_url || context.source?.source_url || context.source?.uri || null;
  const seed = JSON.stringify({ payload, context, sourceUrl });
  const fallbackMd5 = stableHash(seed, "md5");
  const imageId = String(context.image_id || context.md5 || payload.image_id || fallbackMd5);
  const storagePath = context.storage_path || payload.storage_path || null;
  const originalPath = context.original_path || sourceUrl || "";
  const tags = normalizeTags(payload, context);
  const bytes = Number(context.bytes || payload.bytes || 0);
  const extension = context.extension || path.extname(sourceUrl || storagePath || "") || "";

  return {
    image_id: imageId,
    md5: context.md5 || imageId,
    sha256: context.sha256 || stableHash(seed),
    storage_path: storagePath || "",
    original_path: originalPath,
    bytes,
    extension,
    source: {
      kind: context.source?.kind || (sourceUrl ? "remote" : "api"),
      uri: context.source?.uri || sourceUrl || "",
      brand: context.source?.brand ?? payload.brand ?? null,
      collection: context.source?.collection ?? payload.collection ?? null,
      season: context.source?.season ?? payload.season ?? null,
      source_url: context.source?.source_url ?? sourceUrl,
    },
    metadata: {
      ...(context.metadata || {}),
      ingest: {
        set: payload.ingest_set || null,
        tag: payload.ingest_tag || null,
        received_at: nowIso(),
      },
    },
    ontology: {
      ...(context.ontology || {}),
      tags,
      status: context.ontology?.status || "unclassified",
    },
    embeddings: {
      ...(context.embeddings || {}),
      status: context.embeddings?.status || "pending",
    },
    api_payload: payload,
  };
}

function appendJsonl(filePath, item) {
  fs.appendFileSync(filePath, `${JSON.stringify(item)}\n`);
}

function storageObjectExists(record) {
  if (!record.storage_path) return false;
  return fs.existsSync(path.resolve(ROOT, record.storage_path));
}

function persistRecord(record) {
  ensureDirs();
  const complete = storageObjectExists(record);
  const recordPath = complete
    ? path.join(RECORDS_DIR, `${record.image_id}.json`)
    : path.join(API_QUEUE_DIR, `${record.image_id}.json`);

  fs.writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`);

  const event = {
    image_id: record.image_id,
    status: complete ? "accepted" : "queued",
    record_path: path.relative(ROOT, recordPath),
    storage_path: record.storage_path,
    received_at: nowIso(),
  };

  appendJsonl(API_EVENTS_FILE, event);

  if (complete) {
    const manifestPath = path.join(
      MANIFESTS_DIR,
      `api-ingest-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}.jsonl`,
    );
    appendJsonl(manifestPath, {
      image_id: record.image_id,
      record_path: event.record_path,
      storage_path: record.storage_path,
    });
  }

  return event;
}

async function handleIngestImages(req, res) {
  try {
    const payload = await readJsonBody(req);
    const record = buildRecord(payload);
    if (!record.image_id || !/^[a-fA-F0-9]{32}$/.test(record.image_id)) {
      sendJson(res, 422, {
        error: "image_id must be a 32-character hex string",
      });
      return;
    }

    const event = persistRecord(record);
    sendJson(res, event.status === "accepted" ? 201 : 202, {
      ok: true,
      ...event,
    });
  } catch (error) {
    sendJson(res, 400, {
      ok: false,
      error: error.message,
    });
  }
}

function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);

  if (req.method === "GET" && url.pathname === "/healthz") {
    sendJson(res, 200, {
      ok: true,
      service: "lineage-api",
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/v1/ingest/images") {
    handleIngestImages(req, res);
    return;
  }

  sendJson(res, 404, {
    ok: false,
    error: "not found",
  });
}

ensureDirs();

const server = http.createServer(handleRequest);
server.listen(PORT, HOST, () => {
  console.log(`LINEAGE API listening on http://${HOST}:${PORT}`);
  console.log(`Ingest endpoint: http://${HOST}:${PORT}/v1/ingest/images`);
});

