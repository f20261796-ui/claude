import { test } from "node:test";
import assert from "node:assert/strict";
import { cropBox, cropMatrix, defaultCrop, parseMixes, plainStyle, stampText } from "./edit.ts";
import { LOOKS } from "./looks.ts";
import { statSync } from "node:fs";

const at = (m: number[], u: number, v: number) => [m[0] * u + m[1] * v + m[2], m[3] * u + m[4] * v + m[5]].map((n) => +n.toFixed(6));

test("no crop keeps the whole photo", () => {
  const b = cropBox(defaultCrop(), 3000, 4000);
  assert.deepEqual([b.w, b.h], [3000, 4000]);
  assert.deepEqual(at(cropMatrix(defaultCrop(), 3000, 4000), 0.2, 0.7), [0.2, 0.7]);
});
test("ratio crops the long side only", () => {
  const b = cropBox({ ...defaultCrop(), ratio: 1 }, 3000, 4000);
  assert.deepEqual([b.w, b.h], [3000, 3000]);
});
test("turning swaps the sides, and the old bottom-left becomes top-left", () => {
  const c = { ...defaultCrop(), rot: 1 as const };
  assert.deepEqual([cropBox(c, 300, 400).w, cropBox(c, 300, 400).h], [400, 300]);
  assert.deepEqual(at(cropMatrix(c, 300, 400), 0, 0), [0, 1]);
  assert.deepEqual(at(cropMatrix(c, 300, 400), 1, 0), [0, 0]);
});
test("flip mirrors left and right", () => assert.deepEqual(at(cropMatrix({ ...defaultCrop(), flip: true }, 10, 10), 0, 0.3), [1, 0.3]));
test("panning can't leave the photo", () => {
  const m = cropMatrix({ ...defaultCrop(), zoom: 2, cx: -5, cy: 9 }, 100, 100);
  assert.deepEqual([at(m, 0, 0), at(m, 1, 1)], [[0, 0.5], [0.5, 1]]);
});
test("saved mixes survive a round trip, and bad data is dropped or repaired", () => {
  const good = { id: "a", name: "Mine", style: { ...plainStyle(), filter: "v2", lens: "dream", stamp: true } };
  assert.deepEqual(parseMixes(JSON.stringify([good])), [good]);
  for (const bad of [null, "{", "{}", "[null,1,{}]"]) assert.deepEqual(parseMixes(bad), []);
  const [m] = parseMixes(JSON.stringify([{ id: "b", name: "x", style: { filter: "nope", lens: "v2", filterAmt: 900, adjust: { grain: -5 } } }]));
  assert.deepEqual([m.style.filter, m.style.lens, m.style.filterAmt, m.style.adjust.grain], [null, null, 100, 0]);
});
test("date stamp", () => assert.equal(stampText(new Date(2026, 11, 3)), "12 03 '26"));
test("there is one colour table per look", () => assert.equal(statSync("public/rewind/looks.bin").size, LOOKS.length * 17 ** 3 * 3));
