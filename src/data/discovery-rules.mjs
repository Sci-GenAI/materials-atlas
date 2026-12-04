// Omit corrections, cover art, and off-topic records found in the initial screening pass.
export const outOfScope = /\b(?:corrigendum|erratum)\b|(?:^|\b)(?:editorial|retraction|correction|cover feature):|advanced electronic materials cover|adv\. electron\. mater\. \d+\/\d+|human health risk assessment|material synthesis prices prediction in agriculture|characterization of streptococcus mutans biofilms|electron temperature in a cascaded arc plasma|detonation|energetic materials|energetics corpora|high.energy molecular systems|ontology matching aligners|ontoaligner|^syndoc:|^collage:|^schema.driven information extraction from heterogeneous tables|physics knowledge graphs and direct preference|material replacement in interior scenes|k-12 science instructional|matpedia:|multi.modal material synthesis via hyperdiffusion|compositional material design for video|hydrated silicate ionic liquids|origin of the reaction temperature in solid.state materials synthesis|multifunctional graphene.based and amorphous magnetic materials|cvd diamond single crystals with nv centres/i;

export function classifySearch(questions, title) {
  const topics = new Set(questions);
  if (topics.has("experiments") && /active.learn/i.test(title) &&
      !/self.driving|laborator|experiment|robot|epitaxy|spectroscop|fabricat|measured/i.test(title)) {
    topics.delete("experiments");
    topics.add(/interatomic|potential.energy surface|cluster expansion|force field|atomistic simulation/i.test(title) ? "simulation" : "design");
  }
  return [...topics];
}

// Automatic labels are based on a work's contribution, not a mention in its abstract.
export function inferTypes(title) {
  if (/\b(?:a review|review of|systematic review|survey of|a survey|overview of|review study|methodologies, applications, and outlook)\b/i.test(title)) return ["Surveys"];
  if (/\b(?:benchmark|benchmarking|benchmarks|leaderboard|benchmark data ?set)\b/i.test(title) && !/\busing (?:a |an |the )?benchmark\b/i.test(title)) return ["Benchmarks"];
  if (/\b(?:data ?set|database|data repository)\b/i.test(title) && !/\b(?:on|in|using|pre.trained on) (?:a |an |the )?(?:small |experimental |large )?(?:data ?set|database)\b/i.test(title)) return ["Datasets"];
  if (/\b(?:toolkit|software package|web infrastructure|(?:an )?efficient .{0,24} library|an open.source library|an open.source platform)\b/i.test(title)) return ["Toolkits"];
  return ["Algorithms"];
}
