# Using the web app

Start the app with `./start.sh`. It opens at [http://127.0.0.1:18792](http://127.0.0.1:18792),
an address that exists only on your Mac. The pill at the top right shows which model is
loaded (for example `cellgemma-mlx-8bit`).

![The Predict tab after a Research run of the reference example: three samples of 1,024 tokens](images/web-app.png)

- [Predict](#predict)
- [Reading a prediction](#reading-a-prediction)
- [Screens](#screens)
- [Screen scores](#screen-scores)
- [Control profiles](#control-profiles)
- [Where results are kept](#where-results-are-kept)
- [Good practice](#good-practice)

## Predict

One perturbation on one control cell.

### Perturbation

| Type | What to enter | Decoders it is for |
|---|---|---|
| Small molecule | drug name, SMILES, concentration and unit | `tahoe`, `sciplex`, `emeraldbay`, `l1000` |
| CRISPRi gene knockdown | one gene symbol, or several joined with `+` | `k562`, `hepg2`, `jurkat`, `rpe1`, `vcc` |
| CRISPRa gene activation | gene symbol(s) | `norman` |
| Cytokine | the cytokine's gene symbol, for example `IFNG` | `parse`, `dong` |
| Clinical treatment | treatment name in plain text | `tisch` |
| Pre-formatted text (advanced) | the perturbation part of the prompt, used as typed | any |

Choosing a type selects a matching decoder for you. Gene symbols are uppercase HGNC symbols
of protein-coding genes.

**SMILES.** Use a verified structure in RDKit canonical form, which is the form the model
was trained on. The command line can look one up in PubChem and canonicalize it. This sends
the drug name to PubChem:

```bash
.venv/bin/cellgemma smiles Panobinostat
```

### Control cells

The **decoder** is the dataset context in which the prediction is made. It fixes the
normalization and the gene list, and it must match your assay. The **control profile** is
the unperturbed cell the perturbation is applied to.

Two decoders ship with 100 example control cells each: `tahoe` (A549 lung cancer cells) and
`k562` (K562 leukemia cells). For the other eleven decoders, add a profile of your own under
[Control profiles](#control-profiles) first.

**Preview prompt** shows the exact message the model will receive: a fixed preamble, the
perturbation, the control cell's top 1,000 genes, and the same cell after the dataset's
average shift. The model was trained on this format only, which is why there is no free-text
box.

### Sampling

| Run mode | Model samples | Tokens per sample | Base seed |
|---|---|---|---|
| **Quick** (default) | 1 | 256 by default, adjustable down to 16 | unset |
| **Research** | 3 by default, 1 to 5 | 1,024 by default, 16 to 8,192 | 42 by default, editable |

- **Model samples** are independent draws from the model for the same prompt. The model
  samples at temperature 0.7, so draws differ. Several samples let you see which genes recur.
- **Tokens per sample** limits the length of the gene list. Each gene takes two tokens, so
  1,024 tokens is about the top 512 genes. Google's evaluation used 8,192.
- **Base seed** makes a run repeatable on the same Mac and software. Samples use consecutive
  seeds: a base seed of 42 with three samples uses 42, 43 and 44.
- **Readout genes** (optional) are genes you want reported whether or not they reach the top
  of the list.

Samples run one after another. Keep the tab open until the prediction finishes. For anything
long, use [Screens](#screens), which runs in the background.

## Reading a prediction

The summary boxes show the number of samples, the average number of genes each sample
called, the overlap between samples (Jaccard index of their top 50 genes) and the time
taken. If a sample reached the token limit, the model had more genes to list; raise the
limit if the genes you care about might be further down.

| Column | Meaning |
|---|---|
| Direction | predicted up (`+`) or down (`−`) |
| Frequency | fraction of samples that called the gene in this direction. 1.00 means every sample did. |
| Mean rank | average position in the model's ranked list when called. 0 is the strongest. |
| Mean LFC | predicted log-fold change against the control (natural log), averaged over samples. Includes the dataset's mean shift. |
| SD | standard deviation of the LFC across samples. *Not estimated* with one sample. |
| Mean residual | the perturbation-specific change beyond the mean shift |

Three things to keep in mind:

- **SD is variation between model samples.** It is not biological variability and not a
  measure of accuracy.
- **Compare perturbations on the residual.** Every perturbation in a dataset shares the same
  mean shift, so total LFC makes different perturbations look more alike than they are.
- **A gene no sample called gets only the baseline.** For a readout gene this is flagged as
  *baseline only*: the reported change is the shared mean shift and says nothing specific
  about your perturbation.

![A MYC knockdown on a K562 cell in Research mode, with two readout genes](images/web-app-knockdown.png)

**Download top genes (CSV)** saves the table. **Download JSON** saves everything: each
sample's gene lists, seeds, finish reasons, the prompt digest and the provenance record
(model revision, decoder, control, sampling settings, software versions). In Research mode
the JSON also contains the predicted change for every gene in the decoder. Keep the JSON
with anything you intend to publish.

## Screens

A screen runs many perturbations on one control profile as a queued job.

1. Prepare a CSV file. **Download an example CSV** on the Screens tab gives you a starting
   point, and [examples/screens](../examples/screens) has three more.
2. Choose the decoder and control profile, the number of replicates and the token limit.
3. Optionally name **readout genes** to score across the screen, and a seed.
4. Select **Submit screen**.

The screen appears under **Screens** with a progress bar. You can close the browser; the app
keeps working. **Open** shows the summary so far and download buttons for the result files.
**Cancel** stops it, keeping finished rows. If the app is stopped or the Mac restarts, the
screen is marked *interrupted* and **Resume** continues after the last finished row.

![A finished screen opened on the Screens tab, with its result files and summary table](images/web-app-screen-results.png)

A Mac that goes to sleep pauses the screen. For a long run, keep it plugged in and either
turn off automatic sleep in System Settings or run this in a Terminal window for the
duration (Control-C ends it):

```bash
caffeinate -i
```

### CSV format

Columns: `id, type, name, smiles, concentration, unit, genes, text`. Only the columns your
perturbation type needs have to be present, and extra columns are ignored.

```csv
id,type,name,smiles,concentration,unit,genes
panobinostat_0.5uM,drug,Panobinostat,Cc1[nH]c2ccccc2c1CCNCc1ccc(/C=C/C(=O)NO)cc1,0.5,uM,
myc_kd,knockdown,,,,,MYC
myc_max_kd,knockdown,,,,,MYC+MAX
```

- `type` is `drug`, `knockdown`, `activation`, `cytokine`, `clinical` or `raw`.
- `id` is optional but must be unique. Set it when the same drug appears at several doses.
- Combinations: join genes with `+`. For drug combinations, separate the names, SMILES and
  concentrations with `;`.
- All rows of one screen use the same decoder and control, so do not mix drugs and
  knockdowns in a screen you intend to interpret.

### How long a screen takes

Roughly *rows × replicates × time per sample*. On the M4 used for testing, a 512-token sample
takes about 40 seconds, so the four-row example with three replicates takes about eight
minutes. [Requirements in detail](setup-guide.md#speed) has the measured numbers.

### Result files

| File | Content |
|---|---|
| `summary.csv` | one row per perturbation, with the readout scores |
| `replicates.jsonl` | every sample's raw output, parsed genes, prompt digest, finish reason and seed |
| `vectors.zip` | predicted LFC, SD and residual for every gene and perturbation, as NumPy `.npz` files |
| `provenance.json` | model revision, decoder, control, sampling, software versions |
| `request.json` | what you submitted |

## Screen scores

For each readout gene the summary has these columns:

| Column | Meaning |
|---|---|
| `GENE_mean_lfc`, `GENE_sd_lfc` | mean and SD of the predicted LFC across samples |
| `GENE_mean_residual` | the perturbation-specific part |
| `GENE_frac_up`, `GENE_frac_down` | fraction of samples that called the gene up or down |
| `GENE_baseline_only` | true when no sample called the gene |
| `GENE_t` | mean LFC divided by `max(SD / sqrt(samples), 0.001)`, the replicate-consistency statistic from the CellGemma report |
| `GENE_reference_z` | `t` standardized across all rows of the screen |
| `GENE_z` | the same, but blank for baseline-only rows. **Rank by this one.** |

Rows are sorted by `GENE_z` for the first readout gene, with unranked rows last.

These are consistency scores. They say how reliably the model's samples agree relative to
the other rows of the same screen, and they carry no statistical significance. A
baseline-only row can still have a large `t`, because every sample received the same shared
shift; that is why such rows are left out of the ranking. With one replicate, SD, `t` and
both z-scores are blank, so use at least two, and preferably three or more.

## Control profiles

A control profile is the unperturbed expression profile of your cells, prepared the way the
model's training data was.

**From an `.h5ad` file.** Choose a file containing **raw counts** and tell the app which
cells are controls:

- *Decoder*: the one that matches your assay.
- *Control column* and *Control value(s)*: the `obs` column and the value(s) that mark
  unperturbed cells, for example `treatment` and `DMSO`. Leave both empty to use all cells.
- *Counts layer*: the layer holding raw counts, if they are not in `X`.
- *Gene symbol column*: the `var` column with HGNC symbols, if the variable names are
  Ensembl IDs.
- *Mode*: one pooled profile, or several smaller pseudobulks that you can use as replicate
  controls.

The file is read on your Mac. The app's temporary copy is deleted as soon as the profile is
built, and only the small profile is kept. After building, check the **Gene coverage**
column: it should be high (above about 70%). Low coverage usually means the gene names were
not HGNC symbols.

**From a JSON file.** For large files it is quicker to build the profile in a terminal and
add the resulting JSON:

```bash
.venv/bin/cellgemma preprocess --h5ad my_experiment.h5ad --decoder tahoe \
  --control-key treatment --control-value DMSO --layer counts --out my_control.json
```

Saved profiles appear in the control lists on the Predict and Screens tabs for their decoder.

![The Control profiles tab with one saved profile and its gene coverage](images/web-app-control-profiles.png)

## Where results are kept

Screens and control profiles are stored in the `data` folder inside this project and are
still there the next time you start the app. Predictions on the **Predict** tab are not
stored: download the CSV or JSON for any you want to keep. The app's log is
`data/logs/app.log`.

## Good practice

- Run at least three samples and look at genes that recur.
- Choose the decoder that matches your assay and cell context.
- Compare perturbations on the residual, not the total LFC.
- Keep the provenance JSON, and note whether you used the 8-bit or 4-bit model.
- Treat every prediction as a hypothesis to test at the bench. The app is for research use
  only.
