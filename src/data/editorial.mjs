export const editorial = {
  "2609.26402": {
    summary: "An all-atom flow map generates inorganic crystals in fewer sampling steps, with evaluations on structure prediction and de novo generation.",
    materials: ["crystals"],
    questions: ["generation", "evaluation"],
  },
  "15008299": {
    summary: "A reconstructable graph-token language for polymer repeat units makes substructure constraints and property-guided generation possible.",
    materials: ["polymers"],
    questions: ["generation", "design"],
  },
  "2611.40689": {
    summary: "Experts and LLMs used experimental feedback to refine candidate selection for high-voltage lithium-metal battery electrolytes.",
    materials: ["energy"],
    questions: ["design", "experiments"],
  },
  "2611.28324": {
    summary: "A multi-agent system ran a weeks-long Cu–Zn catalysis study, recovered from failed calculations, and challenged one of its own claims.",
    materials: ["catalysis", "alloys"],
    questions: ["experiments"],
  },
  "2611.10380": {
    summary: "OPAL-Bench separates geometry, physical plausibility, and polymorphism-aware evaluation in crystal structure prediction.",
    materials: ["crystals"],
    questions: ["evaluation"],
  },
  "2611.00633": {
    summary: "An evidence-grounded language model proposed a contact material that the authors evaluated in perovskite solar cells.",
    materials: ["crystals", "energy"],
    questions: ["design", "experiments"],
  },
  "2610.32678": {
    summary: "MateriaViva links crystal structures and property measurements to their sources, with a downloadable open subset.",
    materials: ["crystals"],
    questions: ["evaluation", "design"],
  },
  "2612.00034": {
    summary: "A compact line notation connects kirigami designs with simulation tools and agent-assisted exploration.",
    materials: ["architected"],
    questions: ["design", "experiments"],
  },
  "2612.00425": {
    summary: "Goal-conditioned reinforcement learning proposes pair potentials that assemble into target binary colloidal crystal structures in simulation.",
    materials: ["architected", "crystals"],
    questions: ["generation", "design"],
  },
};

export const showcase = [
  { ref: "2609.26402", name: "Crystal generation", question: "How fast can we generate candidate crystals?", scene: "crystal", color: "#935120", caption: "Cubic perovskite · structural reference" },
  { ref: "15008299", name: "Polymer design", question: "Can a polymer generator follow the chemist’s constraints?", scene: "polymer", color: "#286d5a", caption: "Polymer backbone · illustrative geometry" },
  { ref: "2401.00096", name: "Atomistic simulation", question: "How far can a learned force field take us?", scene: "evaluate", color: "#28756a", caption: "Atomic neighborhood · schematic, not a simulation result" },
  { ref: "2611.40689", name: "Battery electrolytes", question: "Which additives are worth testing next?", scene: "electrolyte", color: "#31668d", caption: "Solvation shell · illustrative geometry" },
  { ref: "2611.28324", name: "Research agents", question: "Can an agent revisit its own scientific claims?", scene: "agents", color: "#84631c", caption: "Plan, compute, audit · workflow schematic" },
  { ref: "2611.10380", name: "Evaluation", question: "What counts as a good crystal prediction?", scene: "evaluate", color: "#694992", caption: "Geometry and physical plausibility · schematic" },
];
