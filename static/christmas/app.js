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

function startTimeInput(value, onChange) {
  const input = document.createElement("input");
  input.type = "time";
  input.className = "start-time";
  input.value = value;
  input.required = true;
  input.title = "Change the start time to shift every time on the list";
  input.setAttribute("aria-label", "Start time");
  input.addEventListener("input", () => {
    if (input.validity.valid && input.value) onChange(input.value);
  });
  return input;
}

// Rows are built once; changing the start time only rewrites the time cells,
// so the start time input keeps focus while it is being edited.
function render(recipe) {
  titleEl.textContent = recipe.title;
  document.title = recipe.title;

  const timeCells = recipe.steps.map(() => {
    const cell = document.createElement("td");
    cell.className = "time-col";
    return cell;
  });

  function update(startTime) {
    const schedule = buildSchedule(recipe, startTime);
    serveTimeEl.textContent = schedule.serveTime;
    schedule.steps.forEach((step, index) => {
      if (index === 0) return;
      timeCells[index].textContent = step.time;
    });
  }

  timeCells[0].append(startTimeInput(recipe.startTime, update));
  stepsEl.replaceChildren(
    ...recipe.steps.map((step, index) => {
      const row = document.createElement("tr");
      row.append(timeCells[index], actionCell(step.action));
      return row;
    }),
  );
  update(recipe.startTime);
}

async function start() {
  try {
    const response = await fetch("/christmas/recipe.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const recipe = await response.json();
    render(recipe);
  } catch (error) {
    console.error(error);
    loadErrorEl.hidden = false;
  }
}

start();
