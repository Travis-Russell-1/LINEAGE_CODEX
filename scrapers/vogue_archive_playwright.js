#!/usr/bin/env node
"use strict";

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const fetch = global.fetch;

const CONFIG = {
  startUrl: process.env.VOGUE_START_URL || "https://www.vogue.com/fashion-shows/image-archive",
  apiEndpoint: process.env.LINEAGE_API_ENDPOINT || "http://localhost:2120/v1/ingest/images",
  outDir:
    process.env.LINEAGE_SCRAPER_OUT_DIR ||
    path.join(process.cwd(), "downloads", "vogue_menswear_metadata"),
  ingestSet: process.env.LINEAGE_INGEST_SET || "lineage",
  ingestTag: process.env.LINEAGE_INGEST_TAG || "vogue_menswear_archive",
  maxImages: Number(process.env.LINEAGE_MAX_IMAGES || 5000),
  scrollRounds: Number(process.env.LINEAGE_SCROLL_ROUNDS || 20),
  manualFilterMs: Number(process.env.LINEAGE_MANUAL_FILTER_MS || 25000),
  headless: process.env.HEADLESS === "1",
  postToApi: process.env.LINEAGE_POST_TO_API !== "0",
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function writeJson(filePath, payload) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`);
}

function normalizeImageUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete("width");
    parsed.searchParams.delete("quality");
    parsed.searchParams.delete("auto");
    return parsed.toString();
  } catch {
    return url;
  }
}

function isVogueImage(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    (lower.includes("vogue") || lower.includes("condenast")) &&
    (lower.includes(".jpg") ||
      lower.includes(".jpeg") ||
      lower.includes(".png") ||
      lower.includes(".webp"))
  );
}

async function extractImageData(page) {
  return page.$$eval("img", (imgs) => {
    const seen = new Map();

    for (const img of imgs) {
      const src = img.currentSrc || img.src || img.dataset.src;
      const srcset = img.srcset || img.dataset.srcset || null;
      const sourceUrl = src || srcset?.split(",").at(-1)?.trim().split(/\s+/)[0];
      if (!sourceUrl) continue;

      const key = sourceUrl;
      if (seen.has(key)) continue;

      seen.set(key, {
        image_url: sourceUrl,
        alt: img.alt || null,
        width: img.naturalWidth || img.width || null,
        height: img.naturalHeight || img.height || null,
        loading: img.loading || null,
        class_name: img.className || null,
      });
    }

    return [...seen.values()];
  });
}

function buildPayload(images, pageMetadata) {
  return images.map((img) => ({
    ingest_set: CONFIG.ingestSet,
    ingest_tag: CONFIG.ingestTag,
    image_url: img.image_url,
    image_context: img.alt || pageMetadata.title || "Vogue menswear runway image",
    image_width: img.width || 0,
    image_height: img.height || 0,
  }));
}

function buildLineageSidecars(images, pageMetadata) {
  return images.map((img) => ({
    source: {
      kind: "vogue_runway_archive",
      uri: img.image_url,
      source_url: img.image_url,
      page_url: pageMetadata.url,
      brand: null,
      collection: null,
      season: null,
    },
    metadata: {
      alt: img.alt,
      page_title: pageMetadata.title,
      page_h1: pageMetadata.h1,
      image_width: img.width || 0,
      image_height: img.height || 0,
      loading: img.loading,
      class_name: img.class_name,
    },
    ontology: {
      tags: [CONFIG.ingestTag],
      status: "unclassified",
    },
    embeddings: {
      status: "pending",
      models: {},
    },
  }));
}

async function postPayload(payload) {
  const response = await fetch(CONFIG.apiEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return {
    status: response.status,
    text: await response.text(),
  };
}

(async () => {
  fs.mkdirSync(CONFIG.outDir, { recursive: true });

  const browser = await chromium.launch({
    headless: CONFIG.headless,
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  });

  const page = await browser.newPage({
    viewport: {
      width: 1440,
      height: 1200,
    },
    userAgent:
      process.env.LINEAGE_USER_AGENT ||
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136 Safari/537.36",
  });

  console.log(`\nOpening Vogue Runway Image Archive:\n${CONFIG.startUrl}\n`);

  await page.goto(CONFIG.startUrl, {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });

  console.log(
    "\nIMPORTANT:\n" +
      "1. Search/filter for Menswear in the browser.\n" +
      "2. Wait for results to load.\n" +
      "3. Leave browser open while extraction continues.\n"
  );

  await sleep(CONFIG.manualFilterMs);

  console.log("\nScrolling archive...\n");
  for (let i = 0; i < CONFIG.scrollRounds; i += 1) {
    await page.mouse.wheel(0, 4000);
    await sleep(1200 + Math.random() * 1500);
    console.log(`Scroll ${i + 1}/${CONFIG.scrollRounds}`);
  }

  console.log("\nExtracting image metadata...\n");

  const rawImages = await extractImageData(page);
  const imageData = rawImages
    .map((img) => ({
      ...img,
      image_url: normalizeImageUrl(img.image_url),
    }))
    .filter((img) => isVogueImage(img.image_url));

  const deduped = [...new Map(imageData.map((img) => [img.image_url, img])).values()];
  const limited = deduped.slice(0, CONFIG.maxImages);

  console.log(`\nFound ${limited.length} images\n`);

  const pageMetadata = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector("h1")?.innerText || null,
    url: window.location.href,
  }));

  const ingestPayload = buildPayload(limited, pageMetadata);
  const sidecars = buildLineageSidecars(limited, pageMetadata);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  const payloadPath = path.join(CONFIG.outDir, `menswear_ingest_payload-${timestamp}.json`);
  const latestPayloadPath = path.join(CONFIG.outDir, "menswear_ingest_payload.json");
  const sidecarPath = path.join(CONFIG.outDir, `lineage_sidecars-${timestamp}.json`);
  const pageMetadataPath = path.join(CONFIG.outDir, `page_metadata-${timestamp}.json`);

  writeJson(payloadPath, ingestPayload);
  writeJson(latestPayloadPath, ingestPayload);
  writeJson(sidecarPath, sidecars);
  writeJson(pageMetadataPath, pageMetadata);

  console.log(`Saved Alex ingest payload:\n${payloadPath}`);
  console.log(`Saved latest payload alias:\n${latestPayloadPath}`);
  console.log(`Saved LINEAGE sidecars:\n${sidecarPath}`);

  if (CONFIG.postToApi) {
    console.log(`\nSending ${ingestPayload.length} records to API:\n${CONFIG.apiEndpoint}\n`);
    try {
      const result = await postPayload(ingestPayload);
      console.log(`API Status: ${result.status}`);
      console.log("\nAPI Response:\n");
      console.log(result.text);
    } catch (err) {
      console.log("\nAPI POST FAILED\n");
      console.log(err.message);
    }
  } else {
    console.log("\nSkipping API POST because LINEAGE_POST_TO_API=0\n");
  }

  console.log("\nDONE\n");
  await browser.close();
})();

