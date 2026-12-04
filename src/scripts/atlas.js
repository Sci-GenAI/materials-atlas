import { mountSpecimen } from "./specimens.js";

const $ = (id) => document.getElementById(id);
const els = (selector) => [...document.querySelectorAll(selector)];
const el = (tag, className, content) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = content;
  return node;
};
const button = (className, label) => Object.assign(el("button", className, label), { type: "button" });
const press = (node, active) => node.setAttribute("aria-pressed", String(active));
const link = (label, href) => Object.assign(el("a", "", label), { href, target: "_blank", rel: "noopener noreferrer" });
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const hero = mountSpecimen($("hero-canvas"), { rotating: !reduced.matches, interactive: true });
let heroPlaying = !reduced.matches;

function updateHero() {
  const node = $("spin");
  hero.setPlaying(heroPlaying);
  node.setAttribute("aria-label", heroPlaying ? "Pause crystal rotation" : "Resume crystal rotation");
  node.firstElementChild.textContent = heroPlaying ? "Ⅱ" : "▶";
}
updateHero();
$("spin").addEventListener("click", () => { heroPlaying = !heroPlaying; updateHero(); });
reduced.addEventListener("change", (e) => { if (e.matches) { heroPlaying = false; updateHero(); } });

function buildAtlas(catalog) {
  const all = catalog.papers;
  const day = 86400000;
  const asOf = Date.parse(catalog.asOf);
  const number = new Intl.NumberFormat("en");
  const dateLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const materialLabels = new Map(catalog.materials.map((item) => [item.id, item.label]));
  const topicLabels = new Map(catalog.questions.map((item) => [item.id, item.label]));
  const originLabels = new Map(catalog.origins.map((item) => [item.id, item.label]));
  const dates = new Map(all.map((paper) => [paper.id, Date.parse(paper.date ?? "")]));
  const methods = [...new Set(all.filter((p) => p.types.includes("Algorithms")).flatMap((p) => p.categories))]
    .filter((category) => !catalog.formats.includes(category)).sort((a, b) => a.localeCompare(b));
  const normalize = (s) => s.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const searchText = new Map(all.map((p) => [p.id, normalize([p.title, p.venue, p.summary, p.date, ...p.categories, ...p.types,
    ...p.materials.map((m) => materialLabels.get(m)), ...p.questions.map((t) => topicLabels.get(t))].filter(Boolean).join(" "))]));
  const decade = (date) => date ? String(Math.floor(Number(date.slice(0, 4)) / 10) * 10) : "";
  const dateMatches = (paper, period) => period === "all" ||
    ((!paper.datePrecision || paper.datePrecision === "day") && dates.get(paper.id) >= asOf - (Number(period) - 1) * day && dates.get(paper.id) <= asOf);
  const printedDate = (paper) => paper.datePrecision === "year" ? paper.date.slice(0, 4) :
    paper.datePrecision === "month" ? new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(dates.get(paper.id)) :
      dateLabel.format(dates.get(paper.id));
  $("recent-total").textContent = number.format(all.filter((p) => dateMatches(p, "90")).length);
  for (const method of methods) $("method-filter").append(new Option(method, method));
  for (const era of [...new Set(all.map((p) => decade(p.date)).filter(Boolean))].sort().reverse()) $("era-filter").append(new Option(era + "s", era));

  const state = { window: "90", selection: null, format: "", limit: 12, focusCard: false };
  const input = $("search");
  const material = $("material-filter");
  const question = $("question-filter");
  const method = $("method-filter");
  const origins = $("origin-filter");
  const era = $("era-filter");
  const libraryWindow = $("library-window");
  const formatButtons = els("[data-format]");
  const periods = els("[data-window]");
  const matrixRows = [];
  const signalRows = new Map();
  const shades = ["#1a2322", "#283d3b", "#365552", "#4c7468", "#6c9d8b", "#a4d1bd"];
  for (const family of catalog.materials) {
    const row = el("tr");
    const label = el("th", "", family.short);
    label.scope = "row";
    row.append(label);
    const cells = [];
    for (const topic of catalog.questions) {
      const td = el("td");
      const cell = button("heat-cell", "0");
      cell.addEventListener("click", () => selectMap(family.id, topic.id));
      td.append(cell);
      row.append(td);
      cells.push({ node: cell, topic });
    }
    $("matrix-body").append(row);
    matrixRows.push({ family, cells });
  }
  for (const topic of catalog.questions) {
    const signal = button("signal");
    const count = el("strong");
    const bar = el("i");
    bar.setAttribute("aria-hidden", "true");
    signal.append(el("span", "", topic.label), count, bar);
    signal.addEventListener("click", () => selectMap("", topic.id));
    signalRows.set(topic.id, { signal, count });
  }

  function drawMap() {
    const papers = all.filter((p) => dateMatches(p, state.window));
    const currentFocus = document.activeElement;
    const max = Math.max(1, ...matrixRows.flatMap(({ family, cells }) => cells.map(({ topic }) =>
      papers.filter((p) => p.materials.includes(family.id) && p.questions.includes(topic.id)).length)));
    let mapped = 0;
    for (const paper of papers) if (paper.materials.length && paper.questions.length) mapped++;
    for (const { family, cells } of matrixRows) for (const { node, topic } of cells) {
      const value = papers.filter((p) => p.materials.includes(family.id) && p.questions.includes(topic.id)).length;
      const swatch = value === 0 ? 0 : Math.min(5, Math.ceil(Math.sqrt(value / max) * 5));
      node.style.setProperty("--heat", shades[swatch]);
      node.style.setProperty("--ink", swatch >= 4 ? "#111c17" : "#f3efe5");
      node.classList.toggle("is-zero", value === 0);
      node.textContent = number.format(value);
      node.setAttribute("aria-label", family.label + " · " + topic.label + ": " + value + (value === 1 ? " work" : " works"));
      press(node, state.selection?.material === family.id && state.selection?.question === topic.id);
    }
    const topics = catalog.questions.map((topic) => ({ id: topic.id, total: papers.filter((p) => p.questions.includes(topic.id)).length }))
      .sort((a, b) => b.total - a.total);
    for (const { id, total } of topics) {
      const { signal, count } = signalRows.get(id);
      const percent = papers.length ? Math.round(total / papers.length * 100) : 0;
      count.textContent = percent + "%";
      signal.style.setProperty("--share", percent + "%");
      press(signal, state.selection?.material === "" && state.selection?.question === id);
      $("signals").append(signal);
    }
    if (topics.some(({ id }) => signalRows.get(id).signal === currentFocus)) currentFocus.focus({ preventScroll: true });
    const totalLabel = number.format(papers.length) + (papers.length === 1 ? " work" : " works");
    $("map-note").textContent = number.format(mapped) + " of " + totalLabel + " mapped · tags can overlap";
    $("signal-subtitle").textContent = "Share of " + totalLabel + " in this period.";
    for (const element of periods) press(element, element.dataset.window === state.window);
    $("signal-selected").hidden = !state.selection;
    $("selected-label").textContent = state.selection
      ? [materialLabels.get(state.selection.material), topicLabels.get(state.selection.question)].filter(Boolean).join(" · ")
      : "";
  }

  function selectMap(family, topic) {
    if (state.selection?.material === family && state.selection?.question === topic) {
      clearMap();
      return;
    }
    state.selection = { material: family, question: topic };
    material.value = family;
    question.value = topic;
    libraryWindow.value = state.window;
    input.value = method.value = state.format = origins.value = era.value = "";
    state.limit = 12;
    drawMap();
    drawLibrary();
  }

  function clearMap() {
    state.selection = null;
    material.value = question.value = "";
    libraryWindow.value = "all";
    state.limit = 12;
    drawMap();
    drawLibrary();
  }

  function paperCard(paper) {
    const card = el("article", "paper-card");
    const metadata = [paper.venue, paper.date && printedDate(paper)].filter(Boolean);
    card.append(el("span", "paper-meta", metadata.join(" / ") || paper.types.join(" · ")));
    const title = el("h3");
    title.append(link(paper.title, paper.url));
    card.append(title);
    if (paper.summary) card.append(el("p", "", paper.summary));
    const footer = el("div", "paper-card-footer");
    const categories = paper.categories.filter((cat) => !catalog.formats.includes(cat));
    const labels = [...new Set([...categories.slice(0, 1), ...paper.types.filter((type) => type !== "Algorithms" || !categories.length)])];
    if (labels.length) footer.append(el("span", "", labels.join(" · ")));
    for (const resource of paper.links.slice(0, 4)) footer.append(link(resource.type, resource.url));
    card.append(footer);
    const sources = el("div", "paper-sources");
    for (const origin of paper.origins) sources.append(el("span", "", originLabels.get(origin)));
    card.append(sources);
    return card;
  }

  function drawLibrary() {
    const tokens = normalize(input.value).split(" ").filter(Boolean);
    const filtered = all.filter((paper) => {
      return (!material.value || paper.materials.includes(material.value)) &&
        (!question.value || paper.questions.includes(question.value)) &&
        (!method.value || paper.categories.includes(method.value)) &&
        (!origins.value || paper.origins.includes(origins.value)) &&
        (!era.value || decade(paper.date) === era.value) &&
        (!state.format || paper.types.includes(state.format)) &&
        dateMatches(paper, libraryWindow.value) &&
        tokens.every((token) => searchText.get(paper.id).includes(token));
    });
    const grid = $("paper-grid");
    const previousCount = grid.childElementCount;
    const results = filtered.slice(0, state.limit).map(paperCard);
    grid.replaceChildren(...(results.length ? results : [el("p", "empty", "No works match these filters. Try a shorter search or clear a filter.")]));
    const visible = Math.min(filtered.length, state.limit);
    $("results-status").textContent = number.format(filtered.length) + (filtered.length === 1 ? " work" : " works") +
      (visible < filtered.length ? " · showing " + visible : "");
    $("load-more").hidden = visible === filtered.length;
    $("reset-library").hidden = !(input.value || material.value || question.value || method.value || origins.value || era.value || state.format || libraryWindow.value !== "all");
    for (const element of formatButtons) press(element, element.dataset.format === state.format);
    if (state.focusCard) results[previousCount]?.querySelector("a")?.focus({ preventScroll: true });
    state.focusCard = false;
  }

  for (const item of periods) item.addEventListener("click", () => {
    state.window = item.dataset.window;
    if (state.selection) { libraryWindow.value = state.window; state.limit = 12; drawLibrary(); }
    drawMap();
  });
  $("clear-map").addEventListener("click", () => { clearMap(); periods.find((b) => b.dataset.window === state.window)?.focus(); });
  function searchChanged() {
    if (state.selection && (state.selection.material !== material.value || state.selection.question !== question.value || state.window !== libraryWindow.value)) {
      state.selection = null;
      drawMap();
    }
    state.limit = 12;
    drawLibrary();
  }
  for (const select of [material, question, method, origins, era, libraryWindow]) select.addEventListener("change", searchChanged);
  input.addEventListener("input", searchChanged);
  for (const item of formatButtons) item.addEventListener("click", () => { state.format = item.dataset.format; searchChanged(); });
  $("reset-library").addEventListener("click", () => { input.value = method.value = state.format = origins.value = era.value = ""; clearMap(); input.focus(); });
  $("load-more").addEventListener("click", () => { state.limit += 12; state.focusCard = true; drawLibrary(); });

  drawMap();
  drawLibrary();
  buildShowcase(catalog);
}

function buildShowcase(catalog) {
  const dialog = $("showcase");
  const scenes = catalog.showcase;
  if (!scenes.length) return;
  const byId = new Map(catalog.papers.map((paper) => [paper.id, paper]));
  const specimen = mountSpecimen($("showcase-canvas"), { rotating: false });
  specimen.setActive(false);
  const progress = $("showcase-progress");
  const duration = 14000;
  const toggle = $("toggle-showcase");
  const fullscreen = $("fullscreen");
  let index = 0, played = 0, previousTime = 0, playing = false, raf = 0;
  const tabs = scenes.map((scene, i) => {
    const node = button("", String(i + 1).padStart(2, "0"));
    node.setAttribute("aria-label", scene.name);
    node.title = scene.name;
    node.addEventListener("click", () => change(i));
    $("scene-tabs").append(node);
    return node;
  });

  function change(i) {
    index = (i + scenes.length) % scenes.length;
    const scene = scenes[index];
    const paper = byId.get(scene.paperId);
    dialog.style.setProperty("--scene-color", scene.color);
    $("showcase-topic").textContent = String(index + 1).padStart(2, "0") + " / " + scene.name.toUpperCase();
    $("showcase-question").textContent = scene.question;
    $("showcase-summary").textContent = paper.summary ?? paper.title;
    $("showcase-paper").href = paper.url;
    $("showcase-paper").setAttribute("aria-label", "Read the paper: " + paper.title);
    $("showcase-caption").textContent = scene.caption;
    $("showcase-canvas").setAttribute("aria-label", scene.caption);
    tabs.forEach((tab, j) => tab.setAttribute("aria-current", String(index === j)));
    specimen.setScene(scene.scene, scene.color);
    played = previousTime = 0;
    progress.style.transform = "scaleX(0)";
  }

  function animate(now) {
    raf = 0;
    if (!playing || !dialog.open) return;
    played += Math.min(120, now - (previousTime || now));
    previousTime = now;
    if (played >= duration) change(index + 1);
    progress.style.transform = "scaleX(" + played / duration + ")";
    raf = requestAnimationFrame(animate);
  }
  function play(value) {
    playing = value;
    toggle.textContent = value ? "Pause" : "Play";
    specimen.setPlaying(value && !reduced.matches);
    previousTime = 0;
    if (value && !raf) raf = requestAnimationFrame(animate);
  }
  function close() {
    if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
    dialog.close();
  }
  for (const control of els("[data-play]")) control.addEventListener("click", () => {
    change(index);
    dialog.showModal();
    specimen.setActive(true);
    play(!reduced.matches);
  });
  $("close-showcase").addEventListener("click", close);
  dialog.addEventListener("close", () => {
    play(false);
    specimen.setActive(false);
  });
  $("prev-scene").addEventListener("click", () => change(index - 1));
  $("next-scene").addEventListener("click", () => change(index + 1));
  toggle.addEventListener("click", () => play(!playing));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      change(index + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  reduced.addEventListener("change", (e) => { if (e.matches) play(false); });
  fullscreen.hidden = !dialog.requestFullscreen || !document.fullscreenEnabled;
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await dialog.requestFullscreen();
    } catch {
      fullscreen.hidden = true; // The viewport-sized dialog remains usable in embedded browsers.
    }
  });
  document.addEventListener("fullscreenchange", () => { fullscreen.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; });
  change(0);
}

fetch(document.body.dataset.catalog).then((response) => {
  if (!response.ok) throw new Error("Catalog HTTP " + response.status);
  return response.json();
}).then(buildAtlas).catch((error) => {
  console.error("Failed to load Materials Atlas", error);
  $("map-note").textContent = "Could not load research coverage.";
  $("results-status").textContent = "The catalog could not load. Refresh or open the source repository.";
  for (const control of els("[data-play]")) control.disabled = true;
});
