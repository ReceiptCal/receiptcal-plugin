import assert from "node:assert/strict";
import test from "node:test";
import { CAPABILITIES, LOCAL_CAPABILITIES } from "../src/capabilities.js";
import {
  MAX_UPLOADED_IMAGE_BYTES,
  UPLOADED_IMAGE_SCHEMA,
  UploadedImageError,
  fetchUploadedImage,
  uploadedImageRequest,
} from "../src/uploaded-image.js";

// Synthetic bytes only: a PNG signature followed by padding.
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const okFetch = (body: BodyInit, headers: Record<string, string> = {}) =>
  (async () => new Response(body, { status: 200, headers })) as typeof fetch;

test("attached photos are downloaded and typed by their bytes, not their header", async () => {
  const image = await fetchUploadedImage(
    { download_url: "https://files.example.test/a", file_id: "file_1" },
    okFetch(png, { "content-type": "application/octet-stream" }),
  );
  assert.equal(image.contentType, "image/png");
  assert.equal(image.name, "photo.png");
  assert.equal(image.bytes.byteLength, png.byteLength);
});

test("only https photo links are accepted", async () => {
  for (const download_url of ["http://files.example.test/a", "file:///etc/hosts", "https://u:p@files.example.test/a", "not a url"]) {
    await assert.rejects(fetchUploadedImage({ download_url }, okFetch(png)), UploadedImageError);
  }
  await assert.rejects(fetchUploadedImage(undefined, okFetch(png)), /Attach a photo/);
});

test("oversized, empty, non-image and expired photos are refused", async () => {
  await assert.rejects(
    fetchUploadedImage({ download_url: "https://x.test/a" }, okFetch(new Uint8Array(MAX_UPLOADED_IMAGE_BYTES + 1))),
    (error: UploadedImageError) => error.status === 413,
  );
  await assert.rejects(
    fetchUploadedImage({ download_url: "https://x.test/a" }, okFetch(png, { "content-length": String(MAX_UPLOADED_IMAGE_BYTES + 1) })),
    (error: UploadedImageError) => error.status === 413,
  );
  await assert.rejects(fetchUploadedImage({ download_url: "https://x.test/a" }, okFetch(new Uint8Array())), /empty/);
  await assert.rejects(fetchUploadedImage({ download_url: "https://x.test/a" }, okFetch("<html>")), (error: UploadedImageError) => error.status === 415);
  await assert.rejects(
    fetchUploadedImage({ download_url: "https://x.test/a" }, (async () => new Response("", { status: 403 })) as typeof fetch),
    /expired/,
  );
});

test("receipt photos go to the receipt route as the multipart image field", async () => {
  const upload = await uploadedImageRequest({ kind: "uploaded_image", target: "receipt" },
    { bytes: new Uint8Array(png), contentType: "image/png", name: "photo.png" }, {});
  assert.equal(upload.api, "v1");
  assert.equal(upload.path, "/receipts/analyze");
  assert.match(upload.headers["Content-Type"]!, /^multipart\/form-data; boundary=/);
  const form = await new Response(upload.body, { headers: { "content-type": upload.headers["Content-Type"]! } }).formData();
  assert.ok(form.get("image") instanceof File);
});

test("meal photos carry a matching scan id in header and form, with an exact body", async () => {
  const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
  const upload = await uploadedImageRequest({ kind: "uploaded_image", target: "meal" },
    { bytes: new Uint8Array(png), contentType: "image/png", name: "photo.png" },
    { captured_at: "2026-12-09T12:00:00Z" }, () => id);
  assert.equal(upload.api, "v2");
  assert.equal(upload.path, "/scans/meal/log");
  assert.equal(upload.headers["X-ReceiptCal-Scan-Id"], id);
  const form = await new Response(upload.body, { headers: { "content-type": upload.headers["Content-Type"]! } }).formData();
  assert.equal(form.get("scan_id"), id);
  assert.equal(form.get("captured_at"), "2026-12-09T12:00:00Z");
  assert.ok(upload.body.byteLength > png.byteLength);
});

test("photo tools are staged writes that declare their file field, and stay off the local connector", () => {
  for (const name of ["analyze_receipt_image", "log_meal_photo"]) {
    const capability = CAPABILITIES.find((candidate) => candidate.name === name);
    assert.ok(capability, name);
    assert.equal(capability.execution, "prepare");
    assert.deepEqual(capability.fileParams, ["image"]);
    assert.ok(!LOCAL_CAPABILITIES.includes(capability));
  }
});

test("every tool states all three hints with a title and a short name", () => {
  for (const capability of CAPABILITIES) {
    for (const hint of ["readOnlyHint", "destructiveHint", "openWorldHint"] as const) {
      assert.equal(typeof capability.annotations[hint], "boolean", `${capability.name}.${hint}`);
    }
    if (capability.annotations.readOnlyHint) assert.equal(capability.annotations.destructiveHint, false, capability.name);
    assert.ok(capability.title.length > 0 && capability.name.length <= 64, capability.name);
  }
});

test("file params follow OpenAI's documented file schema", () => {
  const properties = UPLOADED_IMAGE_SCHEMA.properties as Record<string, unknown>;
  assert.deepEqual(Object.keys(properties).sort(), ["download_url", "file_id", "file_name", "mime_type"]);
  assert.deepEqual([...(UPLOADED_IMAGE_SCHEMA.required as string[])].sort(), ["download_url", "file_id"]);
});
