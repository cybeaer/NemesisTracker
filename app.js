const indexUrl = "data/index.json";

const state = {
  nemeses: [],
  selectedId: null,
  values: new Map(),
};

const fields = [
  { key: "hp", label: "LP" },
  { key: "activations", label: "Akt" },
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
    <div class="campaign-header p-3">
      <div class="d-flex justify-content-between align-items-start gap-2">
        <div>
          <p class="campaign-title">${escapeHtml(nemesis.name)}</p>
          <div class="campaign-subtitle">${escapeHtml([nemesis.faction, nemesis.role].filter(Boolean).join(" - "))}</div>
        </div>
        <button class="btn btn-outline-light btn-sm" data-reset="${escapeHtml(nemesis.id)}">Reset</button>
      </div>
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
    <article class="kt-card mb-3">
      <header class="kt-top">
        <div class="kt-title-wrap">
          <h3 class="kt-title">${escapeHtml(figure.name)}</h3>
        </div>
        <div class="kt-stats">
          ${renderTopStat(figure, "apg", "APG", true)}
          ${renderTopStat(figure, "activations", "AKT", true)}
          ${renderStaticTopStat("B", getProfileValue(figure, "Bew"))}
          ${renderStaticTopStat("RW", figure.protection?.save)}
          ${renderTopStat(figure, "hp", "LP", true)}
        </div>
      </header>

      <div class="kt-body">
        ${renderWeaponsTable(figure.weapons)}
        ${renderAbilities(figure.abilities)}
        ${renderProtectionAction(figure.protection)}
        ${renderNotes(figure)}
      </div>

      ${renderFooter(figure, type)}
    </article>
  `;
}

function renderTopStat(figure, key, label) {
  const value = getValue(figure, key);

  return `
    <div class="kt-stat">
      <span>${label}</span>
      <strong>${value}</strong>
      <div class="kt-stepper">
        <button type="button" data-id="${escapeHtml(figure.id)}" data-field="${key}" data-delta="-1">-</button>
        <button type="button" data-id="${escapeHtml(figure.id)}" data-field="${key}" data-delta="1">+</button>
      </div>
    </div>
  `;
}

function renderStaticTopStat(label, value) {
  return `
    <div class="kt-stat kt-stat-static">
      <span>${label}</span>
      <strong>${escapeHtml(value || "-")}</strong>
    </div>
  `;
}

function renderWeaponsTable(weapons) {
  if (!Array.isArray(weapons) || weapons.length === 0) {
    return "";
  }

  return `
    <section class="kt-table-wrap">
      <table class="kt-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>A</th>
            <th>TW</th>
            <th>SW</th>
            <th>WR</th>
          </tr>
        </thead>
        <tbody>
          ${weapons.map(renderWeaponRow).join("")}
        </tbody>
      </table>
    </section>
  `;
}

function renderWeaponRow(weapon) {
  const rules = Array.isArray(weapon.rules) && weapon.rules.length ? weapon.rules.join(", ") : "-";

  return `
    <tr>
      <td>
        <span class="weapon-kind">${escapeHtml(weapon.type || "-")}</span>
        ${escapeHtml(weapon.name)}
      </td>
      <td>${escapeHtml(weapon.attacks || "-")}</td>
      <td>${escapeHtml(weapon.hit || "-")}</td>
      <td>${escapeHtml(weapon.damage || "-")}</td>
      <td>${escapeHtml(rules)}</td>
    </tr>
  `;
}

function renderStatRow(figure, field) {
  const value = getValue(figure, field.key);

  return `
    <div class="stat-row">
      <strong>${field.label}</strong>
      <button class="btn btn-counter btn-sm" data-id="${escapeHtml(figure.id)}" data-field="${field.key}" data-delta="-1">-</button>
      <span class="stat-value">${value}</span>
      <button class="btn btn-counter btn-sm" data-id="${escapeHtml(figure.id)}" data-field="${field.key}" data-delta="1">+</button>
    </div>
  `;
}

function renderProfile(profile) {
  if (!profile) {
    return "";
  }

  return `
    <section class="card-section mb-2">
      <h4 class="section-title">Profil</h4>
      <div class="section-content profile-grid">
        ${Object.entries(profile)
          .map(([label, value]) => `
            <div class="profile-stat">
              <span class="profile-label">${escapeHtml(label)}</span>
              <span class="profile-value">${escapeHtml(value)}</span>
            </div>
          `)
          .join("")}
      </div>
    </section>
  `;
}

function renderProtection(protection) {
  if (!protection) {
    return "";
  }

  const rules = Array.isArray(protection.rules) ? protection.rules : [];

  return `
    <section class="card-section mb-2">
      <h4 class="section-title">Schutz</h4>
      <div class="section-content">
        <div class="profile-grid mb-2">
          ${renderProtectionStat("Def", protection.defense)}
          ${renderProtectionStat("Rettung", protection.save)}
          ${renderProtectionStat("ReW", protection.invulnerable)}
          ${renderProtectionStat("Ruestung", protection.armor)}
        </div>
        ${rules.length ? `<ul class="protection-list">${rules.map((rule) => `<li>${escapeHtml(rule)}</li>`).join("")}</ul>` : ""}
      </div>
    </section>
  `;
}

function renderProtectionStat(label, value) {
  if (!value) {
    return "";
  }

  return `
    <div class="profile-stat">
      <span class="profile-label">${escapeHtml(label)}</span>
      <span class="profile-value">${escapeHtml(value)}</span>
    </div>
  `;
}

function renderAbilities(abilities) {
  if (!Array.isArray(abilities) || abilities.length === 0) {
    return "";
  }

  return `
    ${abilities.map((ability) => `
      <section class="kt-rule">
        <header>
          <span>${escapeHtml(ability.name)}</span>
          ${ability.cost ? `<strong>${escapeHtml(ability.cost)}</strong>` : ""}
        </header>
        <div class="kt-rule-body">
          <p>${escapeHtml(ability.text)}</p>
        </div>
      </section>
    `).join("")}
  `;
}

function renderProtectionAction(protection) {
  if (!protection) {
    return "";
  }

  const parts = [
    protection.armor ? `Ruestung: ${protection.armor}` : "",
    protection.defense ? `Def: ${protection.defense}` : "",
    protection.invulnerable ? `ReW: ${protection.invulnerable}` : "",
    ...(Array.isArray(protection.rules) ? protection.rules : []),
  ].filter(Boolean);

  if (parts.length === 0) {
    return "";
  }

  return `
    <section class="kt-rule kt-rule-muted">
      <header>
        <span>Schutz</span>
      </header>
      <div class="kt-rule-body">
        <ul>
          ${parts.map((part) => `<li>${escapeHtml(part)}</li>`).join("")}
        </ul>
      </div>
    </section>
  `;
}

function renderFooter(figure, type) {
  const tags = [figure.faction, figure.role, type === "nemesis" ? "Nemesis" : "Begleiter"].filter(Boolean);

  return `
    <footer class="kt-footer">
      <span>${tags.map(escapeHtml).join(", ")}</span>
    </footer>
  `;
}

function renderNotes(figure) {
  const notes = Array.isArray(figure.notes) ? figure.notes.join("\n") : figure.notes;

  if (!notes) {
    return "";
  }

  return `
    <section class="kt-rule kt-rule-muted">
      <header>
        <span>Notizen</span>
      </header>
      <div class="kt-rule-body">
        <p class="figure-notes">${escapeHtml(notes)}</p>
      </div>
    </section>
  `;
}

function getProfileValue(figure, key) {
  return figure.profile?.[key] || figure.profile?.[key.toLowerCase()];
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
