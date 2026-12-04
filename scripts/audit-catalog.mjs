import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { classifySearch, inferTypes, outOfScope } from "../src/data/discovery-rules.mjs";
import { paperLinks } from "../src/data/paper-links.mjs";

const catalog = JSON.parse(await readFile(new URL("../public/data/catalog.json", import.meta.url), "utf8"));
const ids = new Set();
const topics = new Set(catalog.questions.map(({ id }) => id));
const materials = new Set(catalog.materials.map(({ id }) => id));
const origins = new Map(catalog.origins.map(({ id }) => [id, 0]));
const date = /^\d{4}-\d{2}-\d{2}$/;

for (const paper of catalog.papers) {
  assert(!ids.has(paper.id), "Repeated identifier: " + paper.id);
  ids.add(paper.id);
  assert(paper.title && /^https?:$/.test(new URL(paper.url).protocol), paper.id);
  assert(paper.questions.every((topic) => topics.has(topic)), paper.id);
  assert(paper.materials.every((material) => materials.has(material)), paper.id);
  assert(paper.types.length && paper.types.every((type) => catalog.formats.includes(type)), paper.id);
  assert(!paper.date || date.test(paper.date) && paper.date <= catalog.asOf, paper.id);
  assert(paper.origins.length, paper.id);
  for (const origin of paper.origins) {
    assert(origins.has(origin), "Unknown source: " + origin);
    origins.set(origin, origins.get(origin) + 1);
  }
}

assert(catalog.papers.length >= 650, "Expected a broad bibliography");
assert(catalog.papers.some(({ date }) => date?.startsWith("1988")), "Historical anchor missing");
assert(catalog.papers.some(({ date }) => date?.startsWith("2026")), "Recent records missing");
assert(origins.get("radar") >= 350 && origins.get("arxiv") >= 100 && origins.get("crossref") >= 100);
assert(origins.get("curated") >= 20 && origins.get("openreview") >= 3);
assert(catalog.showcase.length >= 6);
for (const scene of catalog.showcase) {
  assert(ids.has(scene.paperId));
  assert(scene.question.endsWith("?") && scene.caption && scene.color);
}
assert.deepEqual(inferTypes("Matbench: A benchmark for property prediction"), ["Benchmarks"]);
assert.deepEqual(inferTypes("A neural network for prediction on a small dataset"), ["Algorithms"]);
assert.deepEqual(inferTypes("A review of AI for materials"), ["Surveys"]);
assert.deepEqual(classifySearch(["experiments"], "Active learning of interatomic potentials"), ["simulation"]);
assert(outOfScope.test("Scientific Literature Information Extraction Using Text Mining Techniques for Human Health Risk Assessment"));
assert.deepEqual(paperLinks({ url: "https://arxiv.org/pdf/2302.14231v2", links: [
  { label: "Published version", type: "Paper", url: "https://doi.org/10.1038/s42256-023-00716-3" },
  { label: "arXiv", url: "https://doi.org/10.48550/arXiv.2302.14231" },
] }).map(({ label }) => label), ["Paper", "arXiv"]);
assert.deepEqual(paperLinks({ url: "https://www.biorxiv.org/content/10.1101/test" }).map(({ label }) => label), ["bioRxiv"]);
assert.deepEqual(paperLinks({ url: "https://doi.org/10.26434/chemrxiv.example" }).map(({ label }) => label), ["ChemRxiv"]);
assert.deepEqual(paperLinks({ url: "https://www.researchsquare.com/article/rs-123/v1" }).map(({ label }) => label), ["Research Square"]);
assert.deepEqual(paperLinks({ url: "https://arxiv.org/abs/2601.00001", links: [
  { label: "Example data", type: "Code", url: "https://huggingface.co/datasets/example/test" },
] }).map(({ label }) => label), ["arXiv", "Data"]);
assert.deepEqual(paperLinks(catalog.papers.find(({ id }) => id === "arxiv:2302.14231")).map(({ label }) => label),
  ["Paper", "arXiv", "Code", "Project Page"]);
assert.equal(paperLinks(catalog.papers.find(({ id }) => id === "arxiv:2610.27572"))
  .find(({ url }) => url.includes("23462699")).label, "Data");
console.log("Catalog OK:", catalog.papers.length, "distinct works;", catalog.asOf, "cutoff;", Object.fromEntries(origins));
