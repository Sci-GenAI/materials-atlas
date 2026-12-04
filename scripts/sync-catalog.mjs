import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { editorial, showcase } from "../src/data/editorial.mjs";
import { foundations } from "../src/data/foundations.mjs";
import { classifySearch, inferTypes, outOfScope } from "../src/data/discovery-rules.mjs";
import { formats, materials, questions } from "../src/data/topics.mjs";

const upstream = "https://github.com/yanliang3612/MatSci-Radar";
const upstreamRaw = "https://raw.githubusercontent.com/yanliang3612/MatSci-Radar/";
const fromSnapshot = async (name) => JSON.parse(await readFile(new URL("../src/data/" + name + ".json", import.meta.url), "utf8"));
const [crossref, arxiv] = await Promise.all([fromSnapshot("crossref"), fromSnapshot("arxiv")]);
const headingByFormat = new Set(formats.slice(1));
const config = process.argv.slice(2);
const useLocal = config[0] && config[0] !== "--remote";
// Pin both upstream files to one revision. Cached branch URLs can serve different commits.
const revision = useLocal ? null : await fetch("https://api.github.com/repos/yanliang3612/MatSci-Radar/git/ref/heads/main", {
  signal: AbortSignal.timeout(20_000),
}).then(async (response) => {
  if (!response.ok) throw new Error("Could not resolve MatSci Radar main: HTTP " + response.status);
  const sha = (await response.json()).object?.sha;
  if (!/^[a-f0-9]{40}$/.test(sha ?? "")) throw new Error("MatSci Radar returned an invalid commit ID");
  return sha;
});
async function fromRadar(path) {
  return useLocal
    ? readFile(path === "README.md" ? resolve(config[0]) : resolve(dirname(resolve(config[0])), path), "utf8")
    : fetch(upstreamRaw + revision + "/" + path, { signal: AbortSignal.timeout(20_000) }).then((response) => {
      if (!response.ok) throw new Error(`Upstream ${path} returned HTTP ${response.status}`);
      return response.text();
    });
}
const [input, linkMetadata] = await Promise.all([fromRadar("README.md"), fromRadar("catalog/verified-links.json")]);
const { additions: verified, omit } = JSON.parse(linkMetadata);

const upstreamAsOf = input.match(/^Last updated: (\d{4}-\d{2}-\d{2})\s*$/m)?.[1];
if (!upstreamAsOf || !Number.isFinite(Date.parse(upstreamAsOf))) throw new Error("Expected a dated upstream README");
const asOf = [upstreamAsOf, crossref.through, arxiv.through, ...foundations.map(({ date }) => date)].filter(Boolean).sort().at(-1);

function clean(value) {
  return value.replaceAll(/<[^>]+>/g, "").replaceAll("&#124;", "|").replaceAll("&amp;", "&")
    .replaceAll("&nbsp;", " ").replaceAll(/\\([|_*])/g, "$1").replaceAll(/\s+/g, " ").trim();
}

function safeUrl(href) {
  try {
    const url = new URL(href);
    if (url.protocol === "http:" || url.protocol === "https:") return url;
  } catch { /* A malformed or non-web link does not enter the public catalog. */ }
  return null;
}

function key(url) {
  const arxivID = /^(?:\/(?:abs|pdf|html)\/)(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?\/?$/.exec(url.pathname)?.[1];
  if (/(^|\.)arxiv\.org$/.test(url.hostname) && arxivID) return `arxiv:${arxivID}`;
  const arxivDOI = /^\/10\.48550\/arxiv\.(\d{4}\.\d{4,5})/i.exec(url.pathname)?.[1];
  if (url.hostname === "doi.org" && arxivDOI) return `arxiv:${arxivDOI}`;
  const chemID = /10\.26434\/chemrxiv\.([\w-]+)(?:\/v\d+)?/i.exec(url.pathname)?.[1];
  if (chemID) return `chemrxiv:${chemID.toLowerCase()}`;
  return `${url.hostname.replace(/^www\./, "").toLowerCase()}${url.pathname.replace(/\/$/, "")}${url.hostname === "openreview.net" ? url.search : ""}`;
}

function paperDate(text) {
  if (!/^\d{4}\.\d{2}\.\d{2}$/.test(text)) return null;
  const iso = text.replaceAll(".", "-");
  const parsed = new Date(iso);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(iso) ? iso : null;
}

function links(text, slot, format) {
  return Array.from(text.matchAll(/(?<!!)\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g), ([, label, link]) => {
    const url = safeUrl(link);
    const value = label.toLowerCase();
    let type = slot === 0 ? "Code" : "Project";
    if (format === "Datasets" && slot === 0 || /data(set)?\b/.test(value) && !value.includes("code")) type = "Data";
    if (format === "Toolkits" && slot === 0) type = "Toolkit";
    if (/bench|leaderboard/.test(value)) type = "Benchmark";
    if (/docs|guide/.test(value)) type = "Docs";
    if (/weights|checkpoint|^models?$/.test(value)) type = "Models";
    return url ? { label: clean(label), url: url.href, type } : null;
  }).filter(Boolean);
}

const rows = [];
let section, category;
for (const line of input.split(/\r?\n/)) {
  if (line.startsWith("## ")) {
    section = line.startsWith("## Awesome Algorithms") ? "algorithms"
      : line.startsWith("## Awesome Surveys, Datasets, Benchmarks & Toolkits") ? "resources" : null;
    category = null;
  } else if (line.startsWith("### ")) {
    category = line.slice(4).trim();
  } else if (line.startsWith("| ") && section && category) {
    const columns = line.slice(1, -1).split(/(?<!\\)\|/).map((column) => column.trim());
    const match = /\[\*\*(.+?)\*\*\]\((https?:\/\/[^)]+)\)/.exec(columns[0]);
    if (!match) continue;
    if (columns.length !== 5) throw new Error(`Unexpected number of columns for ${match[1]}`);
    const url = safeUrl(match[2]);
    if (!url) throw new Error(`Invalid paper link for ${match[1]}`);
    const format = section === "algorithms" ? "Algorithms" : category;
    if (format !== "Algorithms" && !headingByFormat.has(format)) throw new Error(`Unexpected resource group: ${format}`);
    rows.push({
      id: key(url),
      title: clean(match[1]),
      url: url.href,
      venue: clean(columns[1]),
      date: paperDate(columns[2]),
      origins: ["radar"],
      categories: [category],
      types: [format],
      links: [...links(columns[3], 0, format), ...links(columns[4], 1, format)],
    });
  }
}
if (rows.length < 300) throw new Error(`Only ${rows.length} entries found. Review the upstream format.`);

const upstreamRows = rows.length;
const validQuestions = new Set(questions.map((item) => item.id));
for (const work of foundations) {
  const isWorkshop = work.url.startsWith("https://openreview.net/");
  const hasOpenReview = isWorkshop || work.links.some((link) => link.type === "OpenReview");
  rows.push({ ...work, id: key(new URL(work.url)), origins: hasOpenReview ? ["curated", "openreview"] : ["curated"], datePrecision: work.datePrecision ?? (isWorkshop ? "year" : "day") });
}
for (const work of crossref.works) {
  if (outOfScope.test(work.title)) continue;
  const url = new URL("https://doi.org/" + work.doi);
  if (!work.questions.every((q) => validQuestions.has(q))) throw new Error("Unknown Crossref topic for " + work.doi);
  if (work.date > crossref.through) throw new Error("Future Crossref date: " + work.doi);
  const types = inferTypes(work.title);
  rows.push({
    id: key(url), url: url.href,
    title: work.title, venue: work.venue,
    date: work.date, datePrecision: work.datePrecision,
    categories: [], types, links: [],
    questions: classifySearch(work.questions, work.title), origins: ["crossref"],
  });
}
for (const work of arxiv.works) {
  if (outOfScope.test(work.title)) continue;
  if (!work.questions.every((q) => validQuestions.has(q)) || work.date > arxiv.through) throw new Error("Invalid arXiv snapshot record " + work.ref);
  const url = new URL("https://arxiv.org/abs/" + work.ref);
  rows.push({ id: key(url), url: url.href, title: work.title, venue: "arXiv", date: work.date, datePrecision: "day",
    categories: [], types: inferTypes(work.title), links: [], questions: classifySearch(work.questions, work.title), origins: ["arxiv"] });
}

const papers = [];
const byKey = new Map();
const byTitle = new Map();
for (const row of rows) {
  const titleKey = row.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const duplicate = byKey.get(row.id) ?? (titleKey.length >= 36 ? byTitle.get(titleKey) : undefined);
  if (duplicate) {
    duplicate.categories = [...new Set([...duplicate.categories, ...row.categories])];
    if (row.origins.includes("radar") || row.origins.includes("curated") || !duplicate.origins.some((o) => o === "radar" || o === "curated")) {
      duplicate.types = [...new Set([...duplicate.types, ...row.types])];
    }
    duplicate.links = [...new Map([...duplicate.links, ...row.links].map((link) => [link.url, link])).values()];
    if (row.url !== duplicate.url && !duplicate.links.some((link) => link.url === row.url)) {
      duplicate.links.push({ label: "Other version", type: "Paper", url: row.url });
    }
    duplicate.origins = [...new Set([...duplicate.origins, ...row.origins])];
    if (row.summary && !duplicate.summary) duplicate.summary = row.summary;
    if (row.materials) duplicate.materials = [...new Set([...(duplicate.materials ?? []), ...row.materials])];
    if (row.questions) duplicate.questions = [...new Set([...(duplicate.questions ?? []), ...row.questions])];
    if (row.date && (!duplicate.date || ((row.datePrecision ?? "day") === "day" &&
      (row.date < duplicate.date || ![undefined, "day"].includes(duplicate.datePrecision))))) {
      duplicate.date = row.date;
      duplicate.datePrecision = row.datePrecision ?? "day";
    }
  } else {
    papers.push(row);
  }
  byTitle.set(titleKey, duplicate ?? row);
  byKey.set(row.id, duplicate ?? row);
}

for (const [id, resources] of Object.entries(verified)) {
  const paper = byKey.get(id) ?? byKey.get(id.replace(/^doi:/, "doi.org/"));
  // Radar can have additions that this Atlas snapshot has not picked up yet.
  if (!paper) continue;
  for (const resource of resources) {
    const url = safeUrl(resource.url);
    if (!url || !resource.label || !resource.type) throw new Error("Invalid verified link for " + id);
    paper.links = [...new Map([...paper.links, { ...resource, url: url.href }].map((link) => [link.url, link])).values()];
  }
}
for (const paper of papers) {
  paper.links = paper.links.filter((link) => !Object.hasOwn(omit, link.url));
}

const refById = new Map();
for (const [alias, paper] of byKey) {
  const ref = alias.split(":").at(-1);
  if (editorial[ref]) refById.set(paper.id, ref);
}
for (const paper of papers) {
  const meta = editorial[refById.get(paper.id)];
  const materialText = paper.title + (paper.categories.includes("MOF & Porous Materials") ? " MOF" : "");
  if (meta) paper.summary = meta.summary;
  paper.materials = meta?.materials ?? paper.materials ?? materials.filter(({ terms }) => terms.test(materialText)).map(({ id }) => id);
  const inferredQuestions = questions.filter(({ terms }) => terms.test(paper.title)).map(({ id }) => id);
  paper.questions = meta?.questions ?? (paper.origins.includes("curated") ? paper.questions : [...new Set([...(paper.questions ?? []), ...inferredQuestions])]) ?? [];
  if (paper.types.includes("Benchmarks") && !paper.questions.includes("evaluation")) paper.questions.push("evaluation");
  paper.taggedBy = meta || paper.origins.includes("curated") ? "curated" : "title";
}
papers.sort((left, right) => (right.date ?? "").localeCompare(left.date ?? "") || left.title.localeCompare(right.title));
const scenes = showcase.map((scene) => {
  const paper = byKey.get(`arxiv:${scene.ref}`) ?? byKey.get(`chemrxiv:${scene.ref}`);
  if (!paper) throw new Error("Missing showcase paper " + scene.ref + ". Review editorial.mjs.");
  const { ref, ...rest } = scene;
  return { ...rest, paperId: paper.id };
});

function definitions(items) {
  return items.map(({ terms, ...item }) => item);
}

const dir = fileURLToPath(new URL("../public/data/", import.meta.url));
await mkdir(dir, { recursive: true });
const data = {
  asOf,
  upstream,
  rows: upstreamRows,
  upstreamAsOf,
  crossrefThrough: crossref.through ?? null,
  arxivThrough: arxiv.through,
  origins: [
    { id: "radar", label: "MatSci Radar", url: upstream },
    { id: "curated", label: "Atlas selections", url: "https://github.com/Sci-GenAI/materials-atlas/blob/main/src/data/foundations.mjs" },
    { id: "crossref", label: "Crossref discovery", url: "https://www.crossref.org/documentation/retrieve-metadata/rest-api/" },
    { id: "arxiv", label: "arXiv discovery", url: "https://info.arxiv.org/help/api/index.html" },
    { id: "openreview", label: "OpenReview", url: "https://openreview.net/group?id=ICLR.cc/2026/Workshop/AI4Mat" },
  ],
  materials: definitions(materials),
  questions: definitions(questions),
  formats,
  papers,
  showcase: scenes,
};
const metadata = JSON.stringify({ ...data, papers: undefined }, null, 2).trimEnd().slice(0, -2);
await writeFile(resolve(dir, "catalog.json"), metadata + ',\n  "papers": [\n' + papers.map((paper) => "    " + JSON.stringify(paper)).join(",\n") + "\n  ]\n}\n");
console.log(`${papers.length} works from ${rows.length} rows, catalog through ${asOf}.`);
