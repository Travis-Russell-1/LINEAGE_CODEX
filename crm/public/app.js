"use strict";

const state = {
  clients: [],
  selectedId: null,
  query: "",
  status: "",
};

const els = {
  liveDot: document.querySelector("#liveDot"),
  liveText: document.querySelector("#liveText"),
  clientCount: document.querySelector("#clientCount"),
  activeCount: document.querySelector("#activeCount"),
  followupCount: document.querySelector("#followupCount"),
  clientList: document.querySelector("#clientList"),
  clientForm: document.querySelector("#clientForm"),
  noteForm: document.querySelector("#noteForm"),
  notesList: document.querySelector("#notesList"),
  imageUpload: document.querySelector("#imageUpload"),
  imageStatus: document.querySelector("#imageStatus"),
  imageGrid: document.querySelector("#imageGrid"),
  formTitle: document.querySelector("#formTitle"),
  searchInput: document.querySelector("#searchInput"),
  statusFilter: document.querySelector("#statusFilter"),
  newClientButton: document.querySelector("#newClientButton"),
  exportButton: document.querySelector("#exportButton"),
};

function get(obj, path, fallback = "") {
  return path.split(".").reduce((acc, key) => acc?.[key], obj) ?? fallback;
}

function set(obj, path, value) {
  const parts = path.split(".");
  let cursor = obj;
  for (const part of parts.slice(0, -1)) {
    cursor[part] = cursor[part] || {};
    cursor = cursor[part];
  }
  cursor[parts.at(-1)] = value;
}

function listText(value) {
  return Array.isArray(value) ? value.join(", ") : value || "";
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB"];
  let size = bytes;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }
  return payload;
}

async function loadClients() {
  const payload = await request("/api/clients");
  state.clients = payload.clients;
  if (state.selectedId && !state.clients.some((client) => client.id === state.selectedId)) {
    state.selectedId = null;
  }
  if (!state.selectedId && state.clients.length > 0) {
    state.selectedId = state.clients[0].id;
  }
  render();
}

function selectedClient() {
  return state.clients.find((client) => client.id === state.selectedId) || null;
}

function filteredClients() {
  const query = state.query.toLowerCase();
  return state.clients.filter((client) => {
    const haystack = [
      client.full_name,
      client.email,
      client.city,
      client.status,
      client.priority,
      listText(client.style_profile?.archetypes),
      listText(client.style_profile?.preferred_brands),
      client.style_profile?.visual_character_index,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (!state.status || client.status === state.status) && (!query || haystack.includes(query));
  });
}

function renderMetrics() {
  const today = new Date().toISOString().slice(0, 10);
  els.clientCount.textContent = state.clients.length;
  els.activeCount.textContent = state.clients.filter((client) => client.status === "active").length;
  els.followupCount.textContent = state.clients.filter(
    (client) => client.next_action_at && client.next_action_at <= today
  ).length;
}

function renderClientList() {
  const clients = filteredClients();
  if (!clients.length) {
    els.clientList.innerHTML = '<div class="empty">No clients match this view.</div>';
    return;
  }

  els.clientList.innerHTML = clients
    .map((client) => {
      const archetypes = client.style_profile?.archetypes || [];
      const tags = archetypes
        .slice(0, 3)
        .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
        .join("");
      return `
        <button class="client-row ${client.id === state.selectedId ? "active" : ""}" data-id="${client.id}">
          <strong>${escapeHtml(client.full_name)}</strong>
          <span>${escapeHtml([client.status, client.priority, client.city].filter(Boolean).join(" · "))}</span>
          <span>${escapeHtml(client.next_action || "No next action")}</span>
          <div class="tags">${tags}</div>
        </button>
      `;
    })
    .join("");
}

function renderImages(client) {
  if (!client) {
    els.imageStatus.textContent = "Select a client before uploading images.";
    els.imageGrid.innerHTML = "";
    return;
  }

  const images = client.images || [];
  els.imageStatus.textContent = images.length
    ? `${images.length} image${images.length === 1 ? "" : "s"} attached.`
    : "No images attached yet.";

  els.imageGrid.innerHTML = images
    .map((image) => {
      const analysis = image.analysis || {};
      const colors = (analysis.palette || [])
        .slice(0, 5)
        .map((color) => `<span class="swatch" style="background:${escapeHtml(color.hex)}" title="${escapeHtml(color.hex)}"></span>`)
        .join("");
      return `
        <article class="image-card">
          <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.filename)}" />
          <div class="image-card-body">
            <strong>${escapeHtml(analysis.summary || image.filename)}</strong>
            <span>${escapeHtml([analysis.dimensions, formatBytes(image.bytes)].filter(Boolean).join(" · "))}</span>
            <div class="swatches">${colors}</div>
            <dl>
              <div><dt>Contrast</dt><dd>${escapeHtml(analysis.contrast_index || "unknown")}</dd></div>
              <div><dt>Tone</dt><dd>${escapeHtml(analysis.temperature || "unknown")}</dd></div>
              <div><dt>Brightness</dt><dd>${escapeHtml(analysis.brightness || "unknown")}</dd></div>
            </dl>
          </div>
        </article>
      `;
    })
    .join("");
}

function clearForm() {
  state.selectedId = null;
  els.clientForm.reset();
  els.notesList.innerHTML = '<div class="empty">Save a client before adding notes.</div>';
  renderImages(null);
  els.formTitle.textContent = "New Client";
  renderClientList();
}

function fillForm(client) {
  els.clientForm.reset();
  els.formTitle.textContent = client ? client.full_name : "New Client";
  for (const field of els.clientForm.elements) {
    if (!field.name) continue;
    const value = get(client, field.name, "");
    field.value = Array.isArray(value) ? value.join(", ") : value;
  }
}

function renderNotes(client) {
  if (!client) {
    els.notesList.innerHTML = '<div class="empty">Select a client to view notes.</div>';
    return;
  }
  const notes = client.notes || [];
  if (!notes.length) {
    els.notesList.innerHTML = '<div class="empty">No notes yet.</div>';
    return;
  }
  els.notesList.innerHTML = notes
    .map(
      (note) => `
      <article class="note">
        <div class="note-meta">
          <strong>${escapeHtml(note.kind)}</strong>
          <span>${new Date(note.created_at).toLocaleString()}</span>
        </div>
        <div>${escapeHtml(note.body)}</div>
      </article>
    `
    )
    .join("");
}

function render() {
  renderMetrics();
  renderClientList();
  const client = selectedClient();
  fillForm(client);
  renderNotes(client);
  renderImages(client);
}

function formPayload(form) {
  const payload = {};
  for (const field of form.elements) {
    if (!field.name) continue;
    set(payload, field.name, field.value);
  }
  return payload;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read image"));
    image.src = dataUrl;
  });
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function bucketColor(r, g, b) {
  const step = 32;
  return [
    Math.round(r / step) * step,
    Math.round(g / step) * step,
    Math.round(b / step) * step,
  ].map((value) => Math.max(0, Math.min(255, value)));
}

function classifyContrast(range) {
  if (range >= 145) return "high";
  if (range >= 85) return "medium";
  return "low";
}

function classifyBrightness(avg) {
  if (avg >= 170) return "bright";
  if (avg >= 95) return "balanced";
  return "dark";
}

function classifyTemperature(avgR, avgB) {
  const delta = avgR - avgB;
  if (delta > 12) return "warm";
  if (delta < -12) return "cool";
  return "neutral";
}

async function analyzeImage(dataUrl) {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  const maxSide = 240;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const buckets = new Map();
  let minLum = 255;
  let maxLum = 0;
  let sumLum = 0;
  let sumR = 0;
  let sumB = 0;
  let count = 0;

  for (let i = 0; i < pixels.length; i += 16) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const alpha = pixels[i + 3];
    if (alpha < 180) continue;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    minLum = Math.min(minLum, lum);
    maxLum = Math.max(maxLum, lum);
    sumLum += lum;
    sumR += r;
    sumB += b;
    count += 1;

    const bucket = bucketColor(r, g, b);
    const key = bucket.join(",");
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }

  const palette = [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key, amount]) => {
      const [r, g, b] = key.split(",").map(Number);
      return {
        hex: rgbToHex(r, g, b),
        weight: Number((amount / Math.max(1, count)).toFixed(3)),
      };
    });

  const avgLum = sumLum / Math.max(1, count);
  const contrast = maxLum - minLum;
  const contrastIndex = classifyContrast(contrast);
  const brightness = classifyBrightness(avgLum);
  const temperature = classifyTemperature(sumR / Math.max(1, count), sumB / Math.max(1, count));
  const dimensions = `${image.naturalWidth}x${image.naturalHeight}`;

  return {
    dimensions,
    width: image.naturalWidth,
    height: image.naturalHeight,
    palette,
    contrast_index: contrastIndex,
    contrast_range: Number(contrast.toFixed(1)),
    brightness,
    average_luminance: Number(avgLum.toFixed(1)),
    temperature,
    summary: `${contrastIndex} contrast, ${brightness}, ${temperature} palette`,
    generated_by: "browser_canvas_v1",
  };
}

async function prepareImageForUpload(dataUrl, file) {
  const image = await loadImage(dataUrl);
  const maxSide = 2200;
  const largestSide = Math.max(image.naturalWidth, image.naturalHeight);
  const shouldCompress = file.size > 2_500_000 || largestSide > maxSide;

  if (!shouldCompress) {
    return {
      dataUrl,
      filename: file.name,
      mimeType: file.type || "image/jpeg",
      compressed: false,
      originalBytes: file.size,
    };
  }

  const scale = Math.min(1, maxSide / largestSide);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const uploadDataUrl = canvas.toDataURL("image/jpeg", 0.88);
  const baseName = file.name.replace(/\.[^.]+$/, "");
  return {
    dataUrl: uploadDataUrl,
    filename: `${baseName || "client-image"}.jpg`,
    mimeType: "image/jpeg",
    compressed: true,
    originalBytes: file.size,
    uploadWidth: canvas.width,
    uploadHeight: canvas.height,
  };
}

els.clientList.addEventListener("click", (event) => {
  const row = event.target.closest(".client-row");
  if (!row) return;
  state.selectedId = row.dataset.id;
  render();
});

els.clientForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = formPayload(els.clientForm);
  const id = state.selectedId;
  const result = await request(id ? `/api/clients/${id}` : "/api/clients", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  state.selectedId = result.client.id;
  await loadClients();
});

els.noteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const client = selectedClient();
  if (!client) return;
  const payload = formPayload(els.noteForm);
  await request(`/api/clients/${client.id}/notes`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  els.noteForm.reset();
  await loadClients();
});

els.searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderClientList();
});

els.statusFilter.addEventListener("change", (event) => {
  state.status = event.target.value;
  renderClientList();
});

els.newClientButton.addEventListener("click", clearForm);

els.exportButton.addEventListener("click", () => {
  window.open("/api/export", "_blank", "noopener");
});

els.imageUpload.addEventListener("change", async (event) => {
  const client = selectedClient();
  const file = event.target.files?.[0];
  if (!file) return;
  if (!client) {
    els.imageStatus.textContent = "Save or select a client before uploading an image.";
    event.target.value = "";
    return;
  }

  const previewUrl = URL.createObjectURL(file);
  try {
    els.imageStatus.textContent = `Reading ${file.name}...`;
    const analysis = await analyzeImage(previewUrl);
    analysis.original_filename = file.name;
    analysis.original_bytes = file.size;
    analysis.upload_mime_type = file.type || "application/octet-stream";
    analysis.upload_compressed = false;

    const formData = new FormData();
    formData.append("image", file, file.name);
    formData.append("filename", file.name);
    formData.append("analysis", JSON.stringify(analysis));

    els.imageStatus.textContent = `Uploading ${formatBytes(file.size)} image...`;
    const response = await fetch(`/api/clients/${client.id}/images`, {
      method: "POST",
      body: formData,
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Image upload failed");
    }

    event.target.value = "";
    els.imageStatus.textContent = "Image uploaded.";
    await loadClients();
  } catch (error) {
    els.imageStatus.textContent = error.message;
  } finally {
    URL.revokeObjectURL(previewUrl);
  }
});

function connectEvents() {
  const events = new EventSource("/events");
  const markLive = (live) => {
    els.liveDot.classList.toggle("live", live);
    els.liveText.textContent = live ? "Live" : "Reconnecting";
  };

  events.addEventListener("connected", () => markLive(true));
  events.addEventListener("client.created", loadClients);
  events.addEventListener("client.updated", loadClients);
  events.addEventListener("client.note.created", loadClients);
  events.addEventListener("client.image.created", loadClients);
  events.onerror = () => markLive(false);
}

connectEvents();
loadClients();
