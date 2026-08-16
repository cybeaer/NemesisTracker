const indexUrl = "data/index.json";

const state = {
  nemeses: [],
  selectedId: null,
  values: new Map(),
};

const fields = [
  { key: "hp", label: "LP" },
  { key: "activations", label: "Aktivierungen" },
  { key: "apg", label: "APG" },
];

const $ = (selector) => document.querySelector(selector);

document.addEventListener("DOMContentLoaded", init);

async function init() {
  try {
    const index = await fetchJson(indexUrl);
    const files = Array.isArray(index.files) ? index.files : [];

    if (files.length === 0) {
      throw new Error("data/index.json enthaelt keine Dateien.");
    }

    state.nemeses = await Promise.all(files.map((file) => fetchJson(`data/${file}`)));
    state.selectedId = state.nemeses[0]?.id;

    $("#nemesisSelect").addEventListener("change", (event) => {
      state.selectedId = event.target.value;
      render();
    });

    document.body.addEventListener("click", handleStatClick);
    render();
  } catch (error) {
    showError(error.message);
  }
}

async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`${url} konnte nicht geladen werden.`);
  }

  return response.json();
}

function render() {
  const nemesis = getSelectedNemesis();

  renderSelect();
  renderHeader(nemesis);
  $("#nemesisContent").innerHTML = renderFigureCard(nemesis, "nemesis");
  $("#companionsContent").innerHTML = renderCompanions(nemesis.companions || []);
}

function renderSelect() {
  $("#nemesisSelect").innerHTML = state.nemeses
    .map((nemesis) => `<option value="${escapeHtml(nemesis.id)}">${escapeHtml(nemesis.name)}</option>`)
    .join("");
  $("#nemesisSelect").value = state.selectedId;
}

function renderHeader(nemesis) {
  $("#nemesisHeader").innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
      <div>
        <h2 class="h4 mb-1">${escapeHtml(nemesis.name)}</h2>
        <div class="text-body-secondary">${escapeHtml([nemesis.faction, nemesis.role].filter(Boolean).join(" - "))}</div>
      </div>
      <button class="btn btn-outline-secondary btn-sm" data-reset="${escapeHtml(nemesis.id)}">Reset</button>
    </div>
  `;
}

function renderCompanions(companions) {
  if (companions.length === 0) {
    return `<div class="alert alert-secondary mb-0">Keine Begleiter definiert.</div>`;
  }

  return companions.map((companion) => renderFigureCard(companion, "companion")).join("");
}

function renderFigureCard(figure, type) {
  return `
    <article class="card figure-card mb-3">
      <div class="card-body">
        <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
          <div>
            <h3 class="h5 mb-1">${escapeHtml(figure.name)}</h3>
            <div class="text-body-secondary">${escapeHtml([figure.faction, figure.role].filter(Boolean).join(" - "))}</div>
          </div>
          <span class="badge text-bg-light align-self-start">${escapeHtml(type === "nemesis" ? "Nemesis" : "Begleiter")}</span>
        </div>

        <div class="vstack gap-2 mb-3">
          ${fields.map((field) => renderStatRow(figure, field)).join("")}
        </div>

        ${renderNotes(figure)}
      </div>
    </article>
  `;
}

function renderStatRow(figure, field) {
  const value = getValue(figure, field.key);

  return `
    <div class="stat-row">
      <strong>${field.label}</strong>
      <button class="btn btn-outline-secondary btn-sm" data-id="${escapeHtml(figure.id)}" data-field="${field.key}" data-delta="-1">-</button>
      <span class="stat-value">${value}</span>
      <button class="btn btn-outline-secondary btn-sm" data-id="${escapeHtml(figure.id)}" data-field="${field.key}" data-delta="1">+</button>
    </div>
  `;
}

function renderNotes(figure) {
  const notes = Array.isArray(figure.notes) ? figure.notes.join("\n") : figure.notes;

  if (!notes) {
    return "";
  }

  return `<p class="figure-notes text-body-secondary mb-0">${escapeHtml(notes)}</p>`;
}

function handleStatClick(event) {
  const statButton = event.target.closest("[data-id][data-field][data-delta]");
  const resetButton = event.target.closest("[data-reset]");

  if (statButton) {
    const figure = findFigure(statButton.dataset.id);
    const field = statButton.dataset.field;
    const delta = Number(statButton.dataset.delta);
    const currentValue = getValue(figure, field);

    setValue(figure.id, field, Math.max(0, currentValue + delta));
    render();
  }

  if (resetButton) {
    resetNemesis(resetButton.dataset.reset);
    render();
  }
}

function getSelectedNemesis() {
  return state.nemeses.find((nemesis) => nemesis.id === state.selectedId) || state.nemeses[0];
}

function findFigure(id) {
  const nemesis = getSelectedNemesis();
  const figures = [nemesis, ...(nemesis.companions || [])];
  return figures.find((figure) => figure.id === id);
}

function getValue(figure, field) {
  const values = state.values.get(getStateKey(figure.id)) || {};
  return values[field] ?? figure[field] ?? 0;
}

function setValue(id, field, value) {
  const key = getStateKey(id);
  const values = state.values.get(key) || {};
  values[field] = value;
  state.values.set(key, values);
}

function resetNemesis(nemesisId) {
  const nemesis = state.nemeses.find((item) => item.id === nemesisId);
  const ids = [nemesis.id, ...(nemesis.companions || []).map((companion) => companion.id)];

  ids.forEach((id) => state.values.delete(getStateKey(id, nemesisId)));
}

function getStateKey(figureId, nemesisId = state.selectedId) {
  return `${nemesisId}:${figureId}`;
}

function showError(message) {
  const errorElement = $("#error");
  errorElement.textContent = message;
  errorElement.classList.remove("d-none");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
