// Turns the recipe's offsets (minutes after the start time) into clock times.

const DAY = 24 * 60;

export function parseTime(text) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text ?? "");
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatTime(totalMinutes) {
  const wrapped = ((totalMinutes % DAY) + DAY) % DAY;
  const hours = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const minutes = String(wrapped % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function buildSchedule(recipe, startTime) {
  const start = parseTime(startTime) ?? parseTime(recipe.startTime);
  return {
    serveTime: formatTime(start + recipe.serveOffset),
    steps: recipe.steps.map((step) => ({
      time: formatTime(start + step.offset),
      action: step.action,
    })),
  };
}

// Splits "Preheat **main oven** to 180°C" into plain and bold runs.
export function parseRuns(action) {
  return action
    .split("**")
    .map((text, index) => ({ text, bold: index % 2 === 1 }))
    .filter((run) => run.text !== "");
}
