import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { haptics } from "../src/game/haptics.ts";

describe("haptics feedback engine", () => {
  test("executes safely in non-browser Node environments without throwing", () => {
    assert.doesNotThrow(() => {
      haptics.slice();
      haptics.perfect();
      haptics.perfect(3);
      haptics.perfect(6);
      haptics.milestone();
      haptics.fumble();
    });
  });

  test("correctly formats vibration patterns when navigator.vibrate is available", () => {
    const calls: (number | number[])[] = [];
    const origDescriptor = Object.getOwnPropertyDescriptor(globalThis.navigator, "vibrate");

    try {
      Object.defineProperty(globalThis.navigator, "vibrate", {
        value: (pattern: number | number[]) => {
          calls.push(pattern);
          return true;
        },
        configurable: true,
        writable: true,
      });

      // Slice should vibrate with a crisp 12ms tap
      haptics.slice();
      assert.deepEqual(calls.at(-1), 12);

      // Perfect drop with low combo (< 5)
      haptics.perfect(2);
      assert.deepEqual(calls.at(-1), [14, 30, 16]);

      // Perfect drop with high combo (>= 5)
      haptics.perfect(5);
      assert.deepEqual(calls.at(-1), [18, 25, 22, 25, 25]);

      // Milestone
      haptics.milestone();
      assert.deepEqual(calls.at(-1), [20, 30, 25, 30, 35]);

      // Fumble (tower collapse)
      haptics.fumble();
      assert.deepEqual(calls.at(-1), [50, 40, 75]);
    } finally {
      if (origDescriptor) {
        Object.defineProperty(globalThis.navigator, "vibrate", origDescriptor);
      } else {
        delete (globalThis.navigator as unknown as { vibrate?: unknown }).vibrate;
      }
    }
  });

  test("safely handles throwing navigator.vibrate exceptions", () => {
    const origDescriptor = Object.getOwnPropertyDescriptor(globalThis.navigator, "vibrate");

    try {
      Object.defineProperty(globalThis.navigator, "vibrate", {
        value: () => {
          throw new Error("Hardware vibration rejected");
        },
        configurable: true,
        writable: true,
      });

      assert.doesNotThrow(() => {
        haptics.slice();
        haptics.perfect();
        haptics.milestone();
        haptics.fumble();
      });
    } finally {
      if (origDescriptor) {
        Object.defineProperty(globalThis.navigator, "vibrate", origDescriptor);
      } else {
        delete (globalThis.navigator as unknown as { vibrate?: unknown }).vibrate;
      }
    }
  });
});
