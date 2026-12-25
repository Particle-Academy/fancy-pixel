import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

/** The integrity comes from published bytes, never an unpublished local build. */
export async function publishedScriptTag(version, fetchFile = globalThis.fetch) {
  if (typeof version !== "string" || version.trim() !== version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error("Pass one fixed release version, for example 0.6.0; ranges and tags are refused.");
  }
  const url = `https://cdn.jsdelivr.net/npm/@particle-academy/fancy-pixel@${version}/dist/fancy-pixel.global.min.js`;
  const timeout = Number(process.env.PIXEL_TAG_TIMEOUT_MS ?? 30000);
  const maxBytes = Number(process.env.PIXEL_TAG_MAX_BYTES ?? 2000000);
  if (!Number.isSafeInteger(timeout) || timeout < 1 || !Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error("Invalid tag download bounds.");
  const response = await fetchFile(url, { signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error(`Published file download failed: HTTP ${response.status}.`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error("Published file exceeds PIXEL_TAG_MAX_BYTES.");
    chunks.push(chunk);
  }
  if (size === 0) throw new Error("Published file is empty.");
  const integrity = `sha384-${createHash("sha384").update(Buffer.concat(chunks)).digest("base64")}`;
  return `<script src="${url}" integrity="${integrity}" crossorigin="anonymous" data-site="YOUR_SITE_KEY" data-endpoint="https://collector.example.com/heuristics"></script>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log(await publishedScriptTag(process.argv[2])); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
