import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { buildSchedule, formatTime, parseRuns, parseTime } from "../../static/christmas/schedule.js";

const recipe = JSON.parse(readFileSync(new URL("../../static/christmas/recipe.json", import.meta.url)));

test("parses and formats clock times", () => {
  assert.equal(parseTime("09:05"), 545);
  assert.equal(parseTime("24:00"), null);
  assert.equal(parseTime("nonsense"), null);
  assert.equal(formatTime(545), "09:05");
  assert.equal(formatTime(24 * 60 + 5), "00:05");
  assert.equal(formatTime(-5), "23:55");
});

const small = {
  serveTime: "13:00",
  steps: [
    { offset: -180, action: "Start" },
    { offset: 0, action: "Serve" },
    { offset: 15, action: "Finish" },
  ],
};

test("offsets are relative to the serve time", () => {
  assert.deepEqual(buildSchedule(small, "13:00").map((s) => s.time), ["10:00", "13:00", "13:15"]);
  assert.deepEqual(buildSchedule(small, "15:30").map((s) => s.time), ["12:30", "15:30", "15:45"]);
});

test("an invalid serve time falls back to the recipe's", () => {
  assert.equal(buildSchedule(small, "")[0].time, "10:00");
});

test("the recipe starts at 10:00 and serves at 13:00 by default", () => {
  const steps = buildSchedule(recipe, recipe.serveTime);
  assert.equal(steps.length, recipe.steps.length);
  assert.equal(steps[0].time, "10:00");
  assert.equal(steps.find((s) => s.action.startsWith("Plate and serve")).time, "13:00");
});

test("splits bold markers into runs", () => {
  assert.deepEqual(parseRuns("Preheat **main oven** to 180°C"), [
    { text: "Preheat ", bold: false },
    { text: "main oven", bold: true },
    { text: " to 180°C", bold: false },
  ]);
  assert.deepEqual(parseRuns("Plain"), [{ text: "Plain", bold: false }]);
});
