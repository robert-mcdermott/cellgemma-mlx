# Image gallery

Screenshots, diagrams and figures from this project, for use in documentation, articles,
talks and posts. Everything is in [docs/images](images). The screenshots are 2x resolution
(2,560 to 2,880 pixels wide), and the figures are 200 dpi.

All of it is real output: the 8-bit MLX model on an Apple M4 with 32 GB of memory, the
bundled example cells, and the settings named under each image. Predictions are sampled, so
your own runs will differ in detail.

- [The web app](#the-web-app)
- [Jupyter](#jupyter)
- [How it works](#how-it-works)
- [Figures](#figures)
- [Making them again](#making-them-again)

## The web app

**Predict, drug.** The reference example, Panobinostat 0.5 uM on an A549 control cell, in
Research mode: three samples of 1,024 tokens, seed 42, with `HSP90AA1` and `MDM2` as readout
genes.
[web-app.png](images/web-app.png) is the page down to the first rows of the gene table, and
[web-app-results.png](images/web-app-results.png) is the results panel alone.

![Predict tab after a Research run of Panobinostat on an A549 cell](images/web-app.png)

**Predict, CRISPRi knockdown.** MYC knockdown on a K562 control cell, Research mode, with
`GYPB` and `NPM1` as readout genes.
[web-app-knockdown.png](images/web-app-knockdown.png)

![Predict tab after a Research run of a MYC knockdown on a K562 cell](images/web-app-knockdown.png)

**Screens, running.** A six-row Panobinostat dose-response screen, submitted from the R
example, half-way through.
[web-app-screen-running.png](images/web-app-screen-running.png)

![Screens tab with a screen in progress](images/web-app-screen-running.png)

**Screens, finished.** Two finished screens, with the knockdown screen from notebook 05
opened to show its result files and summary table.
[web-app-screen-results.png](images/web-app-screen-results.png)

![Screens tab with a finished screen opened](images/web-app-screen-results.png)

**Control profiles.** One saved profile, pooled from 300 control cells, with its gene
coverage.
[web-app-control-profiles.png](images/web-app-control-profiles.png)

![Control profiles tab with one saved profile](images/web-app-control-profiles.png)

**API and help.** The curl, Python and R snippets the app shows.
[web-app-api-help.png](images/web-app-api-help.png)

![API and help tab](images/web-app-api-help.png)

## Jupyter

The quickstart notebook open in JupyterLab at its first chart.
[jupyter-notebook.png](images/jupyter-notebook.png)

![The quickstart notebook in JupyterLab](images/jupyter-notebook.png)

## How it works

**The two stages.** [how-it-works.png](images/how-it-works.png), with an editable
[SVG](images/how-it-works.svg).

![A perturbation and a control cell become a fixed prompt, the language model writes a ranked gene list, and a decoder turns it into log-fold changes](images/how-it-works.png)

**What the model reads and writes.** The reference example's real prompt and one real answer,
both shortened. [prompt-and-answer.png](images/prompt-and-answer.png)

![The prompt for Panobinostat on an A549 cell beside the model's answer](images/prompt-and-answer.png)

## Figures

**Top predicted genes.** From notebook 01: three samples of 512 tokens each. Bars are the
mean predicted log-fold change and the lines are the standard deviation between samples.
[fig-top-genes.png](images/fig-top-genes.png) has both panels;
[fig-top-genes-drug.png](images/fig-top-genes-drug.png) and
[fig-top-genes-knockdown.png](images/fig-top-genes-knockdown.png) have one each.

![Top predicted changes for Panobinostat in A549 cells and for a MYC knockdown in K562 cells](images/fig-top-genes.png)

**Drug screen heat map.** From notebook 03: six drugs on one A549 control cell, three samples
of 512 tokens each. Colour is the drug-specific change (mean residual) for the 40 genes that
vary most between the drugs. A gene no sample called for a drug has a residual of zero.
[fig-drug-screen-heatmap.png](images/fig-drug-screen-heatmap.png)

![Heat map of drug-specific predicted changes for six drugs](images/fig-drug-screen-heatmap.png)

**Drug similarity.** The same screen: correlation between the drugs' residual signatures
across all genes. In this small run the two HDAC inhibitors, Panobinostat and Vorinostat, do
not come out as similar (r = 0.10), so do not read this figure as showing that a short
screen recovers mechanism of action.
[fig-drug-similarity.png](images/fig-drug-similarity.png)

![Correlation matrix of residual signatures for six drugs](images/fig-drug-similarity.png)

## Making them again

The figures come from the results that notebooks 01 and 03 save in `notebooks/results/`:

```bash
.venv/bin/python scripts/make_figures.py
```

`--dpi 300` gives print resolution and `--out` writes somewhere other than `docs/images`.

The screenshots were taken from the running app and from JupyterLab with a headless browser
at twice the normal pixel density. The diagram is a hand-written SVG, so its text and colours
can be edited directly.
