export const materials = [
  { id: "crystals", label: "Inorganic solids", short: "Inorganic solids", terms: /crystal|wyckoff|inorganic|perovskite|amorphous|superconduct|thermoelectr|quantum materials|solid.state/i },
  { id: "polymers", label: "Polymers & soft matter", short: "Polymers", terms: /polymer|elastomer|terpolymer|surfactant|soft materials|gelatin|hydrogel/i },
  { id: "porous", label: "MOFs & porous materials", short: "MOFs & porous", terms: /\b(?:mofs?|cofs?|zif)\b|metal.organic framework|covalent.organic|porous|zeolite|reticular|nanoporous/i },
  { id: "energy", label: "Energy materials", short: "Energy materials", terms: /batter|electrolyte|photovolta|solar cell|electrode|energy material|energy storage|oxygen evolution|hydrogen evolution|fuel cell|redox|sodium storage|lithium|fluoride.ion/i },
  { id: "catalysis", label: "Catalysts & surfaces", short: "Catalysis", terms: /cataly|adsorba|adsorption|surface segregation|heterogeneous reaction/i },
  { id: "architected", label: "Architected materials", short: "Architected matter", terms: /metamaterial|kirigami|phononic|photonic|meta.surface|metasurface|mechanical lattice|nanophotoni|architect(?:ed|ured)|colloidal/i },
  { id: "alloys", label: "Alloys & metals", short: "Alloys & metals", terms: /alloy|metal additive|steel|metallic|crystal plasticity|intermetallic|permanent magnet/i },
  { id: "molecular", label: "Molecular materials", short: "Molecular matter", terms: /molecular|molecule|chemical space|liquid organic|chromophore|ligated nanocluster/i },
  { id: "ceramics", label: "Ceramics, glasses & cements", short: "Ceramics & glasses", terms: /cerami|glass materials|(?:silicate|oxide|metallic|inorganic) glass|crystallization of glass|glass-forming|cement|concrete|zirconia|hydroxyapatite|tobermorite/i },
  { id: "electronic", label: "Electronic & low-dimensional materials", short: "Electronics & 2D", terms: /semiconduct|graphene|boron nitride|\b2d materials|two.dimensional materials|mxene|monolayer|van der waals|moiré|ferroelectric|silicon|electronic material|quantum materials|qubits|superconduct|piezoelectric|thermoelectric|band.?gap|thin.film/i },
  { id: "composites", label: "Composites & structural materials", short: "Composites", terms: /composit|laminate|fiber.reinforced|fibre.reinforced|carbon.fiber|cfrp|functionally graded/i },
  { id: "biomaterial", label: "Biomedical & bioinspired materials", short: "Biomaterials", terms: /biomaterial|bio.inspired material|tissue scaffold|biocompatib|resorbable.{0,25}(?:alloy|implant)|hydroxyapatite|biodegradable (?:material|polymer)/i },
];

export const questions = [
  { id: "prediction", label: "Property & stability prediction", short: "Predict", prompt: "Which properties can we predict?", terms: /property predict|properties predict|prediction of (?:material|mechanical|electronic|thermodynamic) properties|formation energ|band.?gap|stability predict|composition.based/i },
  { id: "simulation", label: "Atomistic modeling & simulation", short: "Simulate", prompt: "Can we simulate matter at larger scales?", terms: /interatomic potential|machine.learned potential|force field|atomistic simulation|molecular dynamics|potential.energy surface|coarse.grain|\bmlips?\b/i },
  { id: "generation", label: "Structure generation", short: "Generate", prompt: "Which structures can we generate?", terms: /structure generation|material[s]? generation|crystal generation|polymer generation|generative model|generative design|crystal structure prediction|\bcsp\b|diffusion model|flow.matching|autoregress|atom substitu/i },
  { id: "design", label: "Property-guided design", short: "Design", prompt: "Can we design for a target property?", terms: /inverse design|condition|property.guid|property.target|targeted|controllab|steer|optimization|design space|design of|materials design|bandgap|tunable|multi.objective/i },
  { id: "synthesis", label: "Synthesis & feasibility", short: "Synthesize", prompt: "Can the proposed material be made?", terms: /synthes|precursor|synthesiz|synthetic route|experimental feasib|reaction path|reaction condition/i },
  { id: "experiments", label: "Agents & experiments", short: "Automate", prompt: "What can agents do in a research workflow?", terms: /agent\b|agents\b|agentic|closed.loop|self.driving|autonomous|experiment|lab assistant|workflow/i },
  { id: "characterization", label: "Imaging & characterization", short: "Analyze", prompt: "What can AI read from measurements?", terms: /microscop|micrograph|segmentation|spectroscop|tomograph|diffraction|characteriz|microstructur.*classif/i },
  { id: "knowledge", label: "Literature & knowledge extraction", short: "Extract", prompt: "What can we learn from existing evidence?", terms: /knowledge graph|literature mining|materials informatics|scientific text|text mining|information extract|word embedding|data mining|evidence retrieval/i },
  { id: "evaluation", label: "Evaluation & novelty", short: "Evaluate", prompt: "How do we measure progress?", terms: /benchmark|evaluat|metric|novelty|reproducib|comparative|model assessment|model reliability/i },
];

export const formats = ["Algorithms", "Surveys", "Datasets", "Benchmarks", "Toolkits"];
