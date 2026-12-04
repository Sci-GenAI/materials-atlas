import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

// Bibliographic discovery only: never download full text or guess an abstract.
const targets = [
  ["prediction", "machine learning materials property prediction composition alloys", /property|properties|strength|hardness|conductiv|modulus|band.?gap|stability/],
  ["simulation", "machine learning interatomic potentials neural network molecular dynamics materials", /interatomic potential|force field|potential energy surface|atomistic simulation|molecular dynamics/],
  ["generation", "generative artificial intelligence crystal materials generation diffusion solid framework", /crystal generat|generat.*material|material.*generat|diffusion model/],
  ["design", "materials discovery inverse design artificial intelligence alloy Bayesian optimization", /inverse design|alloy design|material.*design|design.*material|optimization|optimisation|materials discovery/],
  ["synthesis", "machine learning materials synthesis prediction solid state precursors neural networks", /synthes|precursor|processing parameter|fabricat/],
  ["experiments", "autonomous experiments materials discovery active learning characterization self-driving lab", /experiment|self.driving|autonomous lab|robot|high.throughput/],
  ["characterization", "materials characterization machine learning microstructure electron microscopy spectroscopy segmentation", /microscop|micrograph|microstructur|diffraction|spectroscop|tomograph/],
  ["knowledge", "materials literature mining machine learning materials informatics knowledge extraction", /text mining|literature|knowledge graph|materials informatics|information extraction|data mining|expert system/],
  ["evaluation", "materials machine learning benchmark property dataset prediction interatomic", /benchmark|data ?set|database|evaluation|comparison|comparative/],
];
const epochs = [[1970, 1999], [2000, 2009], [2010, 2016], [2017, 2020], [2021, 2023], [2024, 2025], [2026, 2026]];
const academic = /nature|science advances|materials|acta materialia|scripta materialia|physical review|applied physics|chemical physics|chemical science|chemical society|chemical information|acs |chemistry of|journal of chemical theory|nanoscale|nano letters|npj|catalysis|energy|steel|metallur|computational mechanics|engineering|artificial intelligence|computer vision|ieee|j phys|journal of physics/i;
const ai = /machine.learn|deep.learn|active.learn|reinforcement.learn|supervised.learn|unsupervised.learn|transfer.learn|learning based|neural.network|foundation.model|artificial.intelligence|large.language.model|graph.network|graph.transformer|kernel.ridge|support.vector|random.forest|expert.system|knowledge.based.system|bayesian.optim|data.mining|materials.informatics|generative.model|diffusion.model|atomistic.machine|gaussian.approximation.potential|gaussian.process|equivariant.network|text.mining|self.driving.lab/i;
const matter = /material|alloy|steel|microstructur|polymer|cataly|battery|electrolyte|perovskit|crystal|phonon|thin.film|composit|porous|zeolit|oxide|glass|semiconductor|magnet|interatomic|atomistic|molecular.dynamics|potential.energy.surface|microscop|spectroscop|cerami|graphene|metal.organic|solid.state|chemical.compound/i;
const unrelated = /brain|tumou?r|farm|plant leaf|crop yield|construction.safety|breast|concrete (?:beam|bridge|column)|cancer|leukemia|gene.expression|disease.diagnosis|protei[nc]|clinical|employee|classroom|marine traffic|cyberattack|cryptograph|remote.sensing|wind.turbine|journal editorial/i;
const scopeNoise = /correction:|retraction:|editorial:|erratum:|preface|annual.report|copyright.page/i;
const today = process.argv[2] ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || !Number.isFinite(Date.parse(today))) throw new Error("Pass a YYYY-MM-DD cutoff");
const out = new URL("../src/data/crossref.json", import.meta.url);
const old = JSON.parse(await readFile(out, "utf8").catch((e) => e.code === "ENOENT" ? '{"works":[]}' : Promise.reject(e)));
const known = new Map(old.works.map((work) => [work.doi, work]));
const tasks = targets.flatMap((target) => epochs.filter(([start]) => start <= Number(today.slice(0,4))).map((epoch) => ({ target, epoch })));

function issued(item) {
  const parts = (item["published-online"] ?? item.published ?? item.issued)?.["date-parts"]?.[0];
  if (!parts?.[0]) return null;
  const [y, m, d] = parts;
  return { value: [y, m ?? 1, d ?? 1].map((n, i) => String(n).padStart(i ? 2 : 4, "0")).join("-"), precision: parts.length >= 3 ? "day" : parts.length === 2 ? "month" : "year" };
}
function clean(text) {
  return text.replace(/<\/?[a-z][^>]*>/gi, "").replaceAll("&amp;", "&").replaceAll("&nbsp;", " ").replace(/\s+/g, " ").trim();
}
async function query(target, [start, end]) {
  const [question, phrase, lane] = target;
  const url = new URL("https://api.crossref.org/works");
  const until = Math.min(end, Number(today.slice(0,4))) === Number(today.slice(0,4)) ? today : end + "-12-31";
  url.search = new URLSearchParams({
    "query.bibliographic": phrase,
    filter: "type:journal-article,from-pub-date:" + start + "-01-01,until-pub-date:" + until,
    select: "DOI,title,container-title,published,published-online,issued,author",
    rows: "52",
  });
  let response;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "SciGenAI-MaterialsAtlas/1.0 (https://github.com/Sci-GenAI/materials-atlas)" } });
      if (response.ok) break;
    } catch (error) {
      if (attempt === 3) throw error;
    }
    await delay(Math.max(2500 * (attempt + 1), Math.min(15000, (Number(response?.headers.get("retry-after")) || 0) * 1000)));
  }
  if (!response?.ok) throw new Error("Crossref HTTP " + response?.status);
  const { message } = await response.json();
  let found = 0;
  for (const entry of message.items) {
    const title = clean(entry.title?.[0] ?? "");
    const venue = clean(entry["container-title"]?.[0] ?? "");
    const date = issued(entry);
    const doi = entry.DOI?.toLowerCase();
    if (!date || date.value > today || !doi || !/^10\.\d{4,9}\/\S+$/u.test(doi) || !entry.author?.length ||
      !academic.test(venue) || unrelated.test(title) || scopeNoise.test(title) || !ai.test(title) ||
      !lane.test(title.toLowerCase()) || !matter.test(title)) continue;
    const existing = known.get(doi);
    if (existing && !existing.questions.includes(question)) existing.questions.push(question);
    if (!existing) known.set(doi, { doi, title, venue, date: date.value, datePrecision: date.precision, questions: [question] });
    if (++found >= (start === 2026 ? 10 : 7)) break;
  }
  return found;
}
let cursor = 0;
const failures = [];
await Promise.all(Array.from({ length: 1 }, async () => {
  while (cursor < tasks.length) {
    const { target, epoch } = tasks[cursor++];
    try {
      const n = await query(target, epoch);
      console.log(target[0], epoch.join("–"), n);
    } catch (error) { failures.push(target[0] + " " + epoch.join("–") + ": " + error.message); }
    await delay(520);
  }
}));
const works = [...known.values()].sort((a, b) => b.date.localeCompare(a.date) || a.doi.localeCompare(b.doi));
for (const work of works) work.questions.sort();
await writeFile(out, '{\n  "through": ' + JSON.stringify(today) + ',\n  "works": [\n' + works.map((work) => "    " + JSON.stringify(work)).join(",\n") + '\n  ]\n}\n');
console.log("Stored " + works.length + " title-screened Crossref records through " + today + ".");
if (failures.length) throw new Error("Partial snapshot saved; review these requests:\n" + failures.join("\n"));
