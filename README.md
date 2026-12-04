# SciGenAI Materials Discovery Atlas

[Explore the atlas](https://sci-genai.github.io/materials-atlas/) · [MatSci Radar](https://github.com/yanliang3612/MatSci-Radar)

An interactive research map, filterable literature library, and rotating showcase for AI in materials science.

## Local development

Use Node.js 24. Install dependencies with `npm ci` and run `npm run dev`. Open the Astro URL at `/materials-atlas/`.

`npm run sync` regenerates the catalog. Pass a path after `--` to use a local MatSci Radar README instead. The checked-in snapshot makes a local build possible without fetching the bibliography. Site builds fetch the current MatSci Radar catalog every day, on pushes to `main`, and on manual dispatch via GitHub Actions. The publishing source in repository Settings → Pages is **GitHub Actions**.

## Catalog sources

- **[MatSci Radar](https://github.com/yanliang3612/MatSci-Radar):** the original curated feed and the shared [verified publication and companion-link records](https://github.com/yanliang3612/MatSci-Radar/blob/main/catalog/verified-links.json), synchronized daily. The visible Radar README also includes the broader Atlas catalog.
- **[Atlas selections](src/data/foundations.mjs):** manually selected historical milestones and representative recent work. This includes [OpenReview](https://openreview.net/group?id=ICLR.cc/2026/Workshop/AI4Mat) publications with the venue and workshop status identified separately.
- **[Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/):** journal metadata surfaced by historical-window queries. **[arXiv](https://info.arxiv.org/help/api/index.html):** submissions surfaced by nine research-question queries. Titles are screened for relevance and reviewed for obvious false matches. These snapshots are refreshed independently of the daily MatSci Radar sync: run `node scripts/discover-crossref.mjs YYYY-MM-DD` and `node scripts/discover-arxiv.mjs YYYY-MM-DD`, review the changed records, then sync again.

Materials, research questions, and resource types are separate facets. Research questions can overlap. Editorial labels take precedence over title-derived labels, and editorial resource types take precedence over inferred ones for duplicate records. The parser consolidates matching identifiers and long matching titles; different versions with changed titles can still require manual review. Exact day information is required for rolling date windows.

**Paper** links point to published articles or proceedings. Preprint links are labeled by their platform, and code or project links are shown separately when present. Catalog provenance remains available in the source filter.

The initial discovery snapshot runs through December 3, 2026. This is an expanding collection, not a census or a proxy for publication volume in the field. The sources and windows have different coverage. A parser or catalog-audit error prevents a broken build from replacing the public site.

The portion derived from MatSci Radar carries its [MIT notice](public/data/LICENSE).
