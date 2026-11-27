import test from "node:test";
import assert from "node:assert/strict";
import {
  clamp,
  hslToRgb,
  rgbOf,
  lerp3,
  batchForBlocks,
  speedForBlocks,
  perfectToleranceForBlocks,
  COMBO_WORDS,
  PERFECT_EPS,
  BASE,
  BLOCK_H,
  BEST_KEY,
} from "../src/game/engine.ts";

test("clamp constraints", () => {
  assert.equal(clamp(5, 0, 10), 5, "in-range value remains unchanged");
  assert.equal(clamp(-5, 0, 10), 0, "under-range value clamps to lower bound");
  assert.equal(clamp(15, 0, 10), 10, "over-range value clamps to upper bound");
  assert.equal(clamp(0, 0, 0), 0, "identical bounds clamp to the single value");
  assert.equal(clamp(-100, -50, -10), -50, "negative range lower bound clamp");
  assert.equal(clamp(0, -50, -10), -10, "negative range upper bound clamp");
});

test("hslToRgb color calculations", () => {
  // Pure Black (L = 0%)
  const black = hslToRgb(0, 0, 0);
  assert.deepEqual(black.map((v) => Math.round(v)), [0, 0, 0]);

  // Pure White (L = 100%)
  const white = hslToRgb(0, 0, 100);
  assert.deepEqual(white.map((v) => Math.round(v)), [255, 255, 255]);

  // Pure Red (H = 0, S = 100%, L = 50%)
  const red = hslToRgb(0, 100, 50);
  assert.deepEqual(red.map((v) => Math.round(v)), [255, 0, 0]);

  // Pure Green (H = 120, S = 100%, L = 50%)
  const green = hslToRgb(120, 100, 50);
  assert.deepEqual(green.map((v) => Math.round(v)), [0, 255, 0]);

  // Pure Blue (H = 240, S = 100%, L = 50%)
  const blue = hslToRgb(240, 100, 50);
  assert.deepEqual(blue.map((v) => Math.round(v)), [0, 0, 255]);
});

test("rgbOf string formatting", () => {
  assert.equal(rgbOf([255, 128, 64]), "rgba(255,128,64,1)");
  assert.equal(rgbOf([255, 128, 64], 0.5), "rgba(255,128,64,0.5)");
  assert.equal(rgbOf([0, 0, 0], 0), "rgba(0,0,0,0)");
  // Handles fractional numbers by bitwise OR truncate
  assert.equal(rgbOf([255.9, 128.1, 64.7], 0.8), "rgba(255,128,64,0.8)");
});

test("lerp3 3-channel linear interpolation", () => {
  const c1: [number, number, number] = [0, 100, 200];
  const c2: [number, number, number] = [100, 200, 0];

  assert.deepEqual(lerp3(c1, c2, 0), [0, 100, 200]);
  assert.deepEqual(lerp3(c1, c2, 1), [100, 200, 0]);
  assert.deepEqual(lerp3(c1, c2, 0.5), [50, 150, 100]);
});

test("engine configuration constants & combo words", () => {
  assert.equal(BASE, 240, "base block size matches spec");
  assert.equal(BLOCK_H, 46, "block height matches spec");
  assert.equal(PERFECT_EPS, 11, "perfect drop tolerance matches spec");
  assert.equal(BEST_KEY, "stackr.best.v1", "storage key matches spec");

  assert.ok(COMBO_WORDS.length >= 6, "has rich combo feedback tiers");
  // Verify combo words are sorted in strictly ascending order by threshold
  for (let i = 1; i < COMBO_WORDS.length; i++) {
    assert.ok(
      COMBO_WORDS[i][0] > COMBO_WORDS[i - 1][0],
      `combo threshold ${COMBO_WORDS[i][0]} is greater than previous ${COMBO_WORDS[i - 1][0]}`
    );
    assert.ok(COMBO_WORDS[i][1].length > 0, "combo word is non-empty");
  }
});

test("batch difficulty escalation increases speed and tightens precision per 10-block batch", () => {
  assert.equal(batchForBlocks(0), 1);
  assert.equal(batchForBlocks(9), 1);
  assert.equal(batchForBlocks(10), 2);
  assert.equal(batchForBlocks(25), 3);

  assert.ok(speedForBlocks(10) > speedForBlocks(9), "crossing into batch 2 steps up speed");
  assert.ok(speedForBlocks(20) > speedForBlocks(10), "batch 3 is faster than batch 2");
  assert.equal(speedForBlocks(200), 8.6, "speed caps cleanly at 8.6");

  assert.equal(perfectToleranceForBlocks(0), PERFECT_EPS);
  assert.equal(perfectToleranceForBlocks(10), PERFECT_EPS - 1);
  assert.equal(perfectToleranceForBlocks(20), PERFECT_EPS - 2);
  assert.equal(perfectToleranceForBlocks(100), 6, "perfect tolerance floors at 6px");
});
