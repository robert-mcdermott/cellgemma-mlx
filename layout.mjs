export const repo = 'https://github.com/robert-mcdermott/cellgemma-mlx'
export const base = 'https://robert-mcdermott.github.io/cellgemma-mlx/'
export const pages = [
  [
    'guide',
    'Project overview',
    'Start here',
    'What this independent MLX project provides, how the parts fit together and how to get started.',
  ],
  [
    'setup-guide',
    'Setup guide',
    '',
    'Install CellGemma on Apple silicon, choose a model and run it offline.',
  ],
  [
    'tutorial',
    'Your first prediction',
    '',
    'Run the bundled A549 example and interpret predictions for HSP90AA1 and MDM2.',
  ],
  [
    'background',
    'Model & methods',
    'Science',
    'The CellGemma prompt, expression decoders, evaluation, limitations and glossary.',
  ],
  ['sources', 'Sources', '', 'Primary references and the checks this project performed.'],
  [
    'web-app',
    'Web app',
    'Workflows',
    'Run predictions and screens, import control profiles and interpret the scores.',
  ],
  [
    'python-r-jupyter',
    'Python, Jupyter, R & CLI',
    '',
    'Use the Python toolkit, five notebooks, the R client and command-line examples.',
  ],
  [
    'api-reference',
    'HTTP API',
    'Reference',
    'Local endpoints, request objects, jobs, control profiles and errors.',
  ],
  [
    'troubleshooting',
    'Troubleshooting',
    '',
    'Resolve setup, model server, prediction and notebook problems on your Mac.',
  ],
  [
    'gallery',
    'Image gallery',
    '',
    'Browse example predictions, screenshots and figures from the local 8-bit model.',
  ],
]
export const esc = (t) =>
  t
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
const shapes = {
  search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  terminal: '<rect x="2" y="3.5" width="20" height="17" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  chart: '<path d="M4 3v17h17M8 15V9m5 6V5m5 10v-4"/>',
  code: '<path d="m6 7-5 5 5 5M18 7l5 5-5 5m-4-15-4 20"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  cell: '<path d="M3 16C0 10 6 2 12 2s9 5 10 11-5 9-11 9-6-3-8-6Z"/><circle cx="11" cy="12" r="4"/><path d="m9 5 1-.2M17 8l1 2m-2 7-2 1M5 12v1"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.55v-2.14c-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.15c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .8Z"/>',
}
export const icon = (n) =>
  `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${shapes[n]}</svg>`
const menu = (id) =>
  pages
    .map(
      ([key, name, group]) =>
        `${group ? `<p class="label">${group}</p>` : ''}<a href="${key}.html" ${id === key ? 'aria-current="page"' : ''}>${esc(name)}</a>`,
    )
    .join('')
const url = (id) => (id === 'index' ? './' : id + '.html')
const brand = `<a class="brand" href="./"><img width="36" height="36" alt="" src="assets/mark.svg">CellGemma <span>MLX</span></a>`
export function layout(id, title, description, body, revision) {
  const active = ['index', 'tutorial', 'gallery'].includes(id) ? id : 'guide'
  const nav = Object.entries({
    index: 'Overview',
    guide: 'Documentation',
    tutorial: 'Tutorial',
    gallery: 'Gallery',
  })
    .map(
      ([key, name]) =>
        `<a href="${url(key)}" ${key === active ? 'aria-current="true"' : ''}>${name}</a>`,
    )
    .join('')
  const close = `<button class="close" aria-label="Close dialog">${icon('close')}</button>`
  const canonical = new URL(url(id), base)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · CellGemma MLX</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(title)} · CellGemma MLX">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<meta property="og:image" content="${base}assets/cell.png">
<link rel="icon" href="assets/mark.svg">
<link rel="stylesheet" href="assets/style.css">
<script src="assets/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar">
${brand}
<nav aria-label="Main">${nav}</nav>
<button id="find" hidden aria-label="Search documentation" aria-haspopup="dialog">${icon('search')}<span>Search docs</span><kbd>⌘ K</kbd></button>
<a class="github" href="${repo}" aria-label="Project on GitHub">${icon('github')}<span>GitHub</span></a>
<details class="mobile"><summary aria-label="Site menu">${icon('menu')}</summary>
<nav class="links" aria-label="Site menu"><a href="./">Overview</a>${menu(id)}</nav></details>
</div></header>
${body}
<footer><div class="wrap"><div>${brand}<p>Independent MLX project for Google DeepMind’s CellGemma.<br>Research use only. Predictions require laboratory validation.</p></div>
<div><a href="sources.html">Sources</a><a href="${repo}">GitHub</a><a href="${repo}/blob/main/LICENSE">Apache 2.0</a>
<p>Documentation from <a href="${repo}/tree/${revision}"><code>${revision.slice(0, 7)}</code></a></p></div></div></footer>
<dialog id="search" aria-label="Search documentation">
<div class="dialog-head">${icon('search')}<input type="search" id="query" aria-label="Search documentation" placeholder="Search the guides and reference…" autocomplete="off">${close}</div>
<p id="count" role="status"></p><ul id="results"></ul></dialog>
<dialog id="viewer" aria-label="Image viewer"><div class="dialog-head"><span></span><a target="_blank" rel="noopener">Full resolution</a>${close}</div><div class="photo"></div></dialog>
</body></html>`
}

export function documentPage(id, title, html, toc, source) {
  const pos = pages.findIndex((p) => p[0] === id)
  const group = pages
    .slice(0, pos + 1)
    .reverse()
    .find((p) => p[2])[2]
  const adjacent = (p, label) =>
    p
      ? `<a href="${p[0]}.html"><span class="label">${label}</span>${esc(p[1])}</a>`
      : '<span></span>'
  return `<div class="wrap docs">
  <nav class="links side" aria-label="Documentation">${menu(id)}</nav>
  <main id="main"><p class="crumb"><a href="guide.html">Documentation</a> / ${group}</p>
  <h1>${esc(title)}</h1>
  <details class="jump"><summary>On this page</summary>${toc}</details>
  <article>${html}</article>
  <a class="source" href="${source}">View Markdown on GitHub</a>
  <nav class="adjacent" aria-label="Adjacent pages">${adjacent(pages[pos - 1], 'Previous')}${adjacent(pages[pos + 1], 'Next')}</nav>
  </main>
  <nav class="toc side" aria-label="On this page"><p class="label">On this page</p>${toc}</nav></div>`
}

export const home = `<main id="main">
<section class="hero"><div class="wrap">
<div class="hero-copy">
<p class="label kicker">Local inference on Apple silicon</p>
<h1>CellGemma <br><em>on Mac</em></h1>
<p class="lead">Predict how a human cell’s gene expression changes after a perturbation. Run Google DeepMind’s CellGemma locally with MLX.</p>
<div class="actions"><a class="primary" href="setup-guide.html">${icon('terminal')}Set up your Mac</a><a href="tutorial.html">${icon('book')}Try the tutorial</a></div>
</div>
<figure class="specimen">
<div class="art">
<img class="cell" fetchpriority="high" width="1200" height="1120" src="assets/cell.png" alt="Stipple illustration of a cell. Labels show selected predictions, without spatial meaning.">
<div class="tag a">HSP90AA1 <b>+0.334</b></div>
<div class="tag b">MDM2 <b>−0.337</b></div>
<div class="tag c">AREG <b>+0.251</b></div>
</div>
<figcaption>A549 · Panobinostat · Mean LFC <a data-zoom="A549 · Panobinostat 0.5 µM · Mean log-fold change across three samples. Label positions on the illustration have no biological meaning." href="images/web-app-results.png">${icon('expand')}View result</a></figcaption>
</figure>
</div></section>
<section class="wrap directory">
<h2>Explore the documentation</h2>
<div class="routes">
${[
  [
    'cell',
    'Model & methods',
    'How the prompt and decoder work, what the benchmarks show and where predictions fall short.',
    'background',
  ],
  [
    'chart',
    'Web app',
    'Run a prediction, compare a screen of perturbations or import your own control cells.',
    'web-app',
  ],
  [
    'code',
    'Python, Jupyter & R',
    'Use the toolkit, follow five worked notebooks or run a screen from the command line.',
    'python-r-jupyter',
  ],
  [
    'terminal',
    'API reference',
    'Call the local HTTP API, submit jobs and retrieve per-gene results and provenance.',
    'api-reference',
  ],
]
  .map(
    ([glyph, name, desc, key]) =>
      `<a href="${key}.html">${icon(glyph)}<h3>${esc(name)}</h3><p>${desc}</p></a>`,
  )
  .join('')}
</div>
</section>
<section class="walk wrap">
<div><p class="label kicker">Worked example</p><h2>Read your first prediction</h2>
<p>Follow a Panobinostat prediction in an A549 cell from the control profile to the gene table. Learn what the mean log-fold change includes, how to spot a baseline-only result and what to save for reproducibility.</p>
<a href="tutorial.html">Follow the tutorial</a></div>
<a href="images/web-app.png" class="sample" data-zoom="The local web app after a Research run"><img loading="lazy" src="images/web-app.png" alt="Enlarge the Predict tab with the reference example"></a>
</section>
<section class="wrap questions"><h2>Before you run it</h2>
<div>
<details open><summary>Can I use CellGemma in a chat app?</summary><p>Even if Ollama or LM Studio can load the weights, a chat window won’t build the exact prompt from normalized expression data or decode the signed gene list into numbers. The local app and toolkit handle both steps. <a href="background.html#how-it-works">See how it works</a>.</p></details>
<details><summary>What hardware and data do I need?</summary><p>Use an Apple silicon Mac running macOS 14 or newer. The recommended 8-bit model needs at least 16 GB of memory and 27 GB of free space during setup. A549 and K562 controls are included. <a href="setup-guide.html#requirements-in-detail">Check the requirements</a>.</p></details>
<details><summary>Where does my data go?</summary><p>Predictions run locally in an app on your Mac. This documentation site doesn’t run the model or accept data uploads. An optional PubChem lookup sends the drug name to PubChem. <a href="background.html#data-and-governance">Read about data handling</a>.</p></details>
<details><summary>How should I interpret the results?</summary><p>Use predictions to form hypotheses for laboratory validation. Agreement across model samples doesn’t measure biological accuracy. Do not use results for patient care or medical decisions. <a href="background.html#important-limits">Review the limits</a>.</p></details>
</div></section>
</main>`
