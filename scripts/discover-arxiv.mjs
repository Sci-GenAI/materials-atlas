import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const targets = [
  ["prediction", '(ti:"property prediction" OR ti:"stability prediction" OR ti:"materials properties") AND (ti:"machine learning" OR ti:materials OR ti:alloy OR ti:crystal)', /material|alloy|crystal|polymer|battery|metal|composit|ceramic/],
  ["simulation", '(ti:"interatomic potentials" OR ti:"interatomic potential" OR ti:"atomistic simulation") AND (cat:cond-mat.mtrl-sci OR cat:physics.chem-ph OR cat:cs.LG)', /interatomic|atomistic/],
  ["generation", '(ti:"crystal generation" OR ti:"materials generation" OR ti:"generative design") AND (cat:cond-mat.mtrl-sci OR cat:cs.LG OR cat:cs.AI)', /crystal|material|polymer|lattice|mof/],
  ["design", '(ti:"inverse design" OR ti:"bayesian optimization") AND (ti:material OR ti:materials OR ti:alloy OR ti:metamaterial OR ti:polymer OR ti:electrolyte)', /material|alloy|crystal|polymer|battery|metal|electrolyte/],
  ["synthesis", '(ti:"synthesis prediction" OR ti:"materials synthesis" OR ti:"synthesis planning") AND (ti:materials OR ti:inorganic OR ti:precursor OR abs:"solid-state synthesis")', /synthes|precursor/],
  ["experiments", '(ti:"self-driving laboratory" OR ti:"autonomous laboratory" OR ti:"active learning") AND (ti:materials OR ti:material OR ti:alloy OR ti:catalysis OR ti:electrolyte)', /laborator|active learning|experiment/],
  ["characterization", '(ti:microstructure OR ti:micrograph OR ti:microscopy OR ti:diffraction) AND (ti:"deep learning" OR ti:"machine learning" OR ti:segmentation) AND (cat:cond-mat.mtrl-sci OR cat:physics.app-ph)', /microscop|microstructur|micrograph|diffraction|segmentation/],
  ["knowledge", '(ti:"text mining" OR ti:"literature mining" OR ti:"knowledge graph" OR ti:"information extraction") AND (all:"materials science" OR all:"materials discovery" OR all:"inorganic materials")', /mining|knowledge graph|information extract|data extract/],
  ["evaluation", '(ti:benchmark OR ti:dataset OR ti:leaderboard) AND (ti:materials OR ti:material OR ti:crystal OR ti:microstructure) AND (cat:cond-mat.mtrl-sci OR cat:cs.LG OR cat:cs.AI)', /bench|dataset|leaderboard/],
];
const out = new URL("../src/data/arxiv.json", import.meta.url);
const cutoff = process.argv[2] ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(cutoff)) throw new Error("Pass a YYYY-MM-DD date");
const earlier = JSON.parse(await readFile(out, "utf8").catch((error) => error.code === "ENOENT" ? '{"works":[]}' : Promise.reject(error)));
const works = new Map(earlier.works.map((work) => [work.ref, work]));
const dec = (value) => value.replace(/&#x([\da-f]+);|&#(\d+);|&(amp|quot|apos|lt|gt);/gi, (_, h, d, text) => {
  if (text) return ({amp:"&",quot:'"',apos:"'",lt:"<",gt:">"})[text];
  return String.fromCodePoint(h ? parseInt(h, 16) : Number(d));
}).replace(/\s+/g, " ").trim();
const field = (xml, tag) => dec(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">").exec(xml)?.[1] ?? "");
const scientific = /material|polymer|crystal|cataly|zeolit|battery|lithium|metallic|alloy|steel|electrolyte|semiconductor|silicon|electrochem|microstructur|mof|solid.state|nanomaterial|interatomic|force field|additive manufacturing|microscop|diffraction|composite/i;
const irrelevant = /\bgarment|\bprotein|clinical|neuron|radiology|person re-identification|cancer|human health risk|phantom|pedestrian|human motion|satellite image|transmission risk|building energy|privacy attacks|vulnerability|tissue imaging/i;
const failures = [];
for (const [question, query, lane] of targets) {
  const url = new URL("https://export.arxiv.org/api/query");
  url.search = new URLSearchParams({ search_query: query, max_results: "36", sortBy: "submittedDate", sortOrder: "descending" });
  try {
    let response;
    for (let attempt = 0; attempt < 3; attempt++) {
      response = await fetch(url, { signal: AbortSignal.timeout(14000) });
      if (response.ok) break;
      if (attempt < 2) await sleep(3600 * (attempt + 1));
    }
    if (!response.ok) throw new Error("HTTP " + response.status);
    const feed = await response.text();
    if (!feed.includes("<feed") || !feed.includes("opensearch:totalResults")) throw new Error("Expected arXiv Atom feed");
    let imported = 0;
    for (const [, xml] of feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      const ref = /\/abs\/(\d{4}\.\d{4,5})(?:v\d+)?$/.exec(field(xml, "id"))?.[1];
      const title = field(xml, "title");
      const date = field(xml, "published").slice(0, 10);
      const description = field(xml, "summary");
      if (!ref || !date || date > cutoff || !lane.test(title.toLowerCase()) || !scientific.test(title + " " + description) || irrelevant.test(title)) continue;
      const previous = works.get(ref);
      if (previous && !previous.questions.includes(question)) previous.questions.push(question);
      if (!previous) works.set(ref, { ref, title, date, questions: [question] });
      imported++;
    }
    console.log(question, imported);
  } catch (error) { failures.push(question + " " + error.message); }
  await sleep(3300);
}
const valid = [...works.values()].filter((work) => work.date <= cutoff).sort((a, b) => b.date.localeCompare(a.date) || a.ref.localeCompare(b.ref));
if (!valid.length) throw new Error("No arXiv records retrieved: " + failures.join(", "));
for (const work of valid) work.questions.sort();
await writeFile(out, '{\n  "through": ' + JSON.stringify(cutoff) + ',\n  "works": [\n' + valid.map((work) => "    " + JSON.stringify(work)).join(",\n") + '\n  ]\n}\n');
console.log("Stored " + valid.length + " arXiv records.");
if (failures.length) throw new Error("Partial feed; retry these queries: " + failures.join(", "));
