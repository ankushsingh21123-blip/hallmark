import test from "node:test";
import assert from "node:assert/strict";
import { checks, count, readDraft, report } from "../model.js";

test("unfinished and skipped checks are distinct from passing checks", () => {
  const review = readDraft(null);
  review.rows.focus.status = "issue";
  review.rows.zoom.status = "na";
  review.rows.reach.status = "pass";
  assert.deepEqual(count(review), { pass: 1, issue: 1, unchecked: 2, na: 1 });
  const file = report(review);
  assert.match(file, /2 unchecked/);
  for (const { title } of checks) assert.ok(file.includes(title));
});

test("malformed session data never invents a finding", () => {
  for (const raw of ["{", "null", "[]", '{"rows":{"focus":{"status":"toString"}}}']) {
    assert.equal(count(readDraft(raw)).unchecked, checks.length);
  }
});

test("valid notes survive reload without truncating Unicode", () => {
  const review = readDraft(null);
  review.rows.zoom.note = "Repeated sighted check · తెలుగు · हिंदी";
  assert.deepEqual(readDraft(JSON.stringify(review)), review);
});

test("pasted fences and HTML remain literal in the export", () => {
  const review = readDraft(null);
  review.rows.focus.note = "```\n### title\n<b>keep me</b>";
  assert.ok(report(review).includes("\n````\n" + review.rows.focus.note + "\n````\n"));
});
