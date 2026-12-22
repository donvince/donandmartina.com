import { buildSchedule, formatTime, parseRuns, parseTime } from "./schedule.js";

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

const SERVE_PARAM = "serve_at";

function serveTimeFromUrl() {
  const minutes = parseTime(new URLSearchParams(location.search).get(SERVE_PARAM));
  return minutes === null ? null : formatTime(minutes);
}

function saveServeTimeToUrl(serveTime) {
  const url = new URL(location.href);
  url.searchParams.set(SERVE_PARAM, serveTime);
  url.search = url.searchParams.toString().replaceAll("%3A", ":");
  history.replaceState(null, "", url);
}

function checkCell(action) {
  const cell = document.createElement("td");
  cell.className = "check-col";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.setAttribute("aria-label", `Done: ${action.replaceAll("**", "")}`);
  cell.append(box);
  return cell;
}

function serveTimeInput(value, onChange) {
  const input = document.createElement("input");
  input.type = "time";
  input.className = "serve-time";
  input.value = value;
  input.required = true;
  input.title = "Change the serve time to shift every time on the list";
  input.setAttribute("aria-label", "Serve time");
  input.addEventListener("input", () => {
    if (input.validity.valid && input.value) onChange(input.value);
  });
  return input;
}

// Rows are built once; changing the serve time only rewrites the time cells,
// so the serve time input keeps focus while it is being edited.
function render(recipe) {
  titleEl.textContent = recipe.title;
  document.title = recipe.title;

  const timeCells = recipe.steps.map(() => {
    const cell = document.createElement("td");
    cell.className = "time-col";
    return cell;
  });

  const initialServeTime = serveTimeFromUrl() ?? recipe.serveTime;

  function update(serveTime) {
    buildSchedule(recipe, serveTime).forEach((step, index) => {
      timeCells[index].textContent = step.time;
    });
  }

  serveTimeEl.replaceChildren(
    serveTimeInput(initialServeTime, (serveTime) => {
      update(serveTime);
      saveServeTimeToUrl(serveTime);
    }),
  );
  stepsEl.replaceChildren(
    ...recipe.steps.map((step, index) => {
      const row = document.createElement("tr");
      row.append(checkCell(step.action), timeCells[index], actionCell(step.action));
      return row;
    }),
  );
  update(initialServeTime);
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
