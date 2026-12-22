import { buildSchedule, parseRuns } from "./schedule.js";

const titleEl = document.getElementById("title");
const serveTimeEl = document.getElementById("serveTime");
const stepsEl = document.getElementById("steps");
const loadErrorEl = document.getElementById("loadError");

function actionCell(action) {
  const cell = document.createElement("td");
  for (const run of parseRuns(action)) {
    if (run.bold) {
      const strong = document.createElement("strong");
      strong.textContent = run.text;
      cell.append(strong);
    } else {
      cell.append(run.text);
    }
  }
  return cell;
}

function render(recipe, startTime) {
  const schedule = buildSchedule(recipe, startTime);
  titleEl.textContent = recipe.title;
  serveTimeEl.textContent = schedule.serveTime;
  document.title = recipe.title;

  stepsEl.replaceChildren(
    ...schedule.steps.map((step) => {
      const row = document.createElement("tr");
      const time = document.createElement("td");
      time.className = "time-col";
      time.textContent = step.time;
      row.append(time, actionCell(step.action));
      return row;
    }),
  );
}

async function start() {
  try {
    const response = await fetch("/christmas/recipe.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const recipe = await response.json();
    render(recipe, recipe.startTime);
  } catch (error) {
    console.error(error);
    loadErrorEl.hidden = false;
  }
}

start();
