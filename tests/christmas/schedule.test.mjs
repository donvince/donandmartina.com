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

test("the default start time reproduces the printed checklist", () => {
  const { serveTime, steps } = buildSchedule(recipe, recipe.startTime);
  assert.equal(serveTime, "13:00");
  assert.equal(steps.length, 50);
  assert.deepEqual(steps.slice(0, 3).map((s) => s.time), ["10:00", "10:00", "10:30"]);
  assert.equal(steps[49].time, "13:05");
  assert.equal(steps[49].action, "Mum and Lisa cutting meats");
});

test("a later start shifts every time and the serve time", () => {
  const { serveTime, steps } = buildSchedule(recipe, "10:15");
  assert.equal(serveTime, "13:15");
  assert.equal(steps[0].time, "10:15");
  assert.equal(steps[49].time, "13:20");
});

test("an invalid start time falls back to the recipe's", () => {
  assert.equal(buildSchedule(recipe, "").steps[0].time, "10:00");
});

test("splits bold markers into runs", () => {
  assert.deepEqual(parseRuns("Preheat **main oven** to 180°C"), [
    { text: "Preheat ", bold: false },
    { text: "main oven", bold: true },
    { text: " to 180°C", bold: false },
  ]);
  assert.deepEqual(parseRuns("Plain"), [{ text: "Plain", bold: false }]);
});
