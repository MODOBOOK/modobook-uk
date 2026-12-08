import { test } from "node:test";
import assert from "node:assert/strict";
import { uploadFileBatch } from "./upload-file-batch";

test("uploads every photo selected in one batch exactly once", async () => {
  const seen: string[] = [];
  const result = await uploadFileBatch(["one.jpg", "two.jpg", "three.jpg"], async file => { seen.push(file); });
  assert.deepEqual(seen, ["one.jpg", "two.jpg", "three.jpg"]);
  assert.equal(result.uploaded, 3);
  assert.deepEqual(result.failures, []);
});

test("one failed photo does not stop the remaining photos", async () => {
  const seen: string[] = [];
  const result = await uploadFileBatch(["one.jpg", "two.jpg", "three.jpg"], async file => {
    seen.push(file);
    if (file === "two.jpg") throw new Error("Upload failed");
  });
  assert.deepEqual(seen, ["one.jpg", "two.jpg", "three.jpg"]);
  assert.equal(result.uploaded, 2);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0]?.file, "two.jpg");
});