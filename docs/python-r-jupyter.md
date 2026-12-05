# Python, Jupyter, R and the command line

Everything the web app does is available from code. There are two ways in:

| Route | Use it from | Needs |
|---|---|---|
| **The toolkit**, `cellgemma_kit` | Python scripts, Jupyter, the `cellgemma` command | this project's environment (`.venv`) |
| **The web app's HTTP API** | R, curl, any language, any Python environment | the app running (`./start.sh`) |

- [Where the model runs](#where-the-model-runs)
- [Jupyter notebooks](#jupyter-notebooks)
- [Python toolkit](#python-toolkit)
- [Command line](#command-line)
- [R](#r)
- [The HTTP API from any language](#the-http-api-from-any-language)
- [Settings](#settings)

## Where the model runs

The model takes about 8.5 GB of memory (8-bit). To avoid loading it twice, the toolkit
chooses a *backend*:

| Backend | What it does |
|---|---|
| `auto` (default) | uses the web app's model if the app is running, otherwise loads the model into your Python process |
| `mlx-server` | always uses the running web app's model; fails with a clear message if the app is not running |
| `mlx` | always loads the model into your process. Stop the web app first unless you have memory to spare. |
| `mock` | returns fake gene lists, for trying code without a model. **Not predictions.** Results are labelled as mock. |

`backend.describe()` tells you which one you got, and the same information is saved in every
result's provenance.

In practice: if you are working in notebooks only, you do not need the web app at all. If
you want both, start the app and let notebooks share its model.

## Jupyter notebooks

```bash
./notebooks.sh
```

JupyterLab opens in your browser with the first notebook. The notebooks are saved with their
output, so you can read them on GitHub before running anything. They write results to
`notebooks/results/`, which git ignores.

![The quickstart notebook in JupyterLab](images/jupyter-notebook.png)

| Notebook | Time on an M4 | What it shows |
|---|---|---|
| [01_quickstart](../notebooks/01_quickstart.ipynb) | about 4 min | a drug and a CRISPR knockdown, plots, saving results with provenance |
| [02_speed_and_memory](../notebooks/02_speed_and_memory.ipynb) | about 3 min | tokens per second and peak memory on your Mac |
| [03_virtual_drug_screen](../notebooks/03_virtual_drug_screen.ipynb) | about 12 min | a resumable drug panel, readout genes, comparing mechanisms on the residual |
| [04_bring_your_own_h5ad](../notebooks/04_bring_your_own_h5ad.ipynb) | about 2 min | building and checking a control profile from single-cell data |
| [05_web_app_api](../notebooks/05_web_app_api.ipynb) | about 7 min | the HTTP API: predictions, control profiles, queued screens (needs `./start.sh`) |

To try a notebook without waiting for the model, set `BACKEND = "mock"` in its first code
cell. The output is then synthetic.

To use the notebooks from VS Code or another editor, select the interpreter at
`.venv/bin/python` in this folder.

## Python toolkit

Use this project's Python (`.venv/bin/python`), or activate the environment once per
Terminal window with `source .venv/bin/activate`.

```python
from cellgemma_kit import CellGemma, SamplingConfig, make_backend

cg = CellGemma(make_backend("auto"))
```

### Controls

```python
a549 = cg.control("tahoe", 0)              # bundled example cells: index 0 to 99
k562 = cg.control("k562", 0)

from cellgemma_kit import ControlProfile
mine = ControlProfile.load("my_control.json", cg.store)   # from `cellgemma preprocess`
```

### Perturbations

```python
drug  = cg.drug("Panobinostat", "Cc1[nH]c2ccccc2c1CCNCc1ccc(/C=C/C(=O)NO)cc1", 0.5, unit="uM")
kd    = cg.knockdown("MYC")                # CRISPRi; several genes for a combination
kd2   = cg.knockdown("MYC", "MAX")
act   = cg.activation("BCL2L11")           # CRISPRa (norman decoder)
cyt   = cg.cytokine("IFNG")                # parse and dong decoders
clin  = cg.clinical("anti-PD-1")           # tisch decoder
```

`cg.prompt(perturbation, control).prompt` returns the exact prompt without calling the model.

### Predicting

```python
result = cg.predict(drug, a549, replicates=3, max_new_tokens=1024, seed=42)

result.to_dataframe(top=20)        # consensus table: direction, gene, frequency, mean_rank, mean_lfc, sd_lfc, mean_residual
result.readout("MDM2")             # one gene: mean LFC, SD, residual, how often it was called
result.replicate_overlap()         # Jaccard overlap of the samples' top 50 genes
result.predictions[0].up[:10]      # one sample's ranked up-regulated genes
result.to_dict(include_vectors=True)   # everything, with provenance, ready for json.dump
```

Sampling defaults are Google's evaluation settings: temperature 0.7, top-p 0.95, top-k 64.
`max_new_tokens` defaults to 8,192 (full length) in `SamplingConfig`; pass 512 to 1,024 for
interactive work.

### Screens

```python
from cellgemma_kit.screen import load_vectors, read_perturbation_csv, run_screen

perts = [cg.from_spec(row) for row in read_perturbation_csv("examples/screens/drug_screen_example.csv")]
summary_csv = run_screen(cg, perts, a549, "results/my_screen", replicates=3,
                         sampling=SamplingConfig(max_new_tokens=512, seed=1),
                         readout_genes=["CD274"], chunk_size=1)

ids, genes, residual = load_vectors("results/my_screen", field="mean_residual")   # perturbations x genes
```

`run_screen` writes results as it goes. Calling it again with the same inputs and output
folder skips what is already finished; it refuses to mix results if the inputs, control or
settings changed. [web-app.md](web-app.md#screen-scores) explains the score columns.

### Your own data

```python
from cellgemma_kit.preprocess import profiles_from_anndata

profiles = profiles_from_anndata("my_experiment.h5ad", "tahoe",
                                 control_key="treatment", control_values=["DMSO"], layer="counts")
control = profiles[0]
print(control.metadata)            # check decoder_gene_coverage before predicting
control.save("my_control.json")
```

### Example scripts

| Script | What it does |
|---|---|
| [01_first_prediction.py](../examples/python/01_first_prediction.py) | a drug and a knockdown with the toolkit, saved with provenance |
| [02_drug_screen.py](../examples/python/02_drug_screen.py) | a resumable drug screen with readout scores |
| [03_web_app_api.py](../examples/python/03_web_app_api.py) | the HTTP API with nothing but `httpx` |

```bash
.venv/bin/python examples/python/01_first_prediction.py
```

## Command line

The `cellgemma` command is installed in the environment. Either call it as
`.venv/bin/cellgemma`, or run `source .venv/bin/activate` first and use `cellgemma`.

| Command | What it does | Needs the model |
|---|---|---|
| `cellgemma info` | list the 13 decoders (`--controls` adds the bundled cells) | no |
| `cellgemma kg MYC` | print a gene's knowledge-graph sentence | no |
| `cellgemma prompt ...` | print the exact prompt for a perturbation | no |
| `cellgemma smiles Panobinostat` | look up a verified SMILES in PubChem and canonicalize it | no (uses the internet) |
| `cellgemma preprocess ...` | build control profile(s) from an `.h5ad` of raw counts | no |
| `cellgemma predict ...` | predict one perturbation | yes |
| `cellgemma screen ...` | run a resumable screen from a CSV | yes |

```bash
.venv/bin/cellgemma predict --drug Panobinostat --smiles 'Cc1[nH]c2ccccc2c1CCNCc1ccc(/C=C/C(=O)NO)cc1' --concentration 0.5 --replicates 3 --max-new-tokens 1024 --seed 42
```

```bash
.venv/bin/cellgemma predict --decoder k562 --knockdown MYC --replicates 3 --readout GYPB HBZ NPM1 --out myc.json
```

```bash
.venv/bin/cellgemma screen --perturbations examples/screens/drug_screen_example.csv --replicates 3 --max-new-tokens 512 --readout CD274 --out results/screen1
```

Add `--help` to any command for its options. `--backend mlx`, `mlx-server` or `mock`
overrides the automatic choice. [cli_examples.sh](../examples/shell/cli_examples.sh) runs a
tour of these.

## R

R talks to the web app, so start the app first (`./start.sh`).
[cellgemma_client.R](../examples/r/cellgemma_client.R) defines a few small functions on top of
the `curl` and `jsonlite` packages and then uses them:

```r
source("examples/r/cellgemma_client.R")   # runs the demo; or copy the helper functions into your script

res <- cg_predict(list(type = "knockdown", genes = list("MYC")), decoder = "k562",
                  replicates = 3, seed = 42, readout = c("GYPB", "NPM1"))
head(res$top_genes)        # a data frame: direction, gene, frequency, mean_rank, mean_lfc, sd_lfc, mean_residual
res$readouts$GYPB

job_id <- cg_submit_screen("examples/screens/dose_response_example.csv", decoder = "tahoe",
                           replicates = 3, readout = "MDM2")
cg_wait(job_id)
screen <- cg_summary(job_id)   # the summary table as a data frame
```

```bash
Rscript examples/r/cellgemma_client.R
```

If the packages are missing, install them in R with
`install.packages(c("curl", "jsonlite"))`.

To continue in Seurat or Bioconductor, `res$top_genes` is an ordinary data frame, and with
`include_vectors = TRUE` in the request body the response carries `genes`, `mean_lfc` and
`mean_residual` for every gene in the decoder.

## The HTTP API from any language

With the app running, the API is at `http://127.0.0.1:18792`. No key is needed.

```bash
curl -s http://127.0.0.1:18792/v1/predict -H "Content-Type: application/json" -d '{"perturbation": {"type": "knockdown", "genes": ["MYC"]}, "control": {"decoder": "k562", "bundled_cell": 0}, "sampling": {"replicates": 1, "max_new_tokens": 256}, "top": 10}'
```

[curl_examples.sh](../examples/shell/curl_examples.sh) shows the other endpoints, and
[api-reference.md](api-reference.md) documents all of them. Interactive documentation is at
[http://127.0.0.1:18792/docs](http://127.0.0.1:18792/docs) while the app is running.

## Settings

Environment variables, all optional.

| Variable | Default | Meaning |
|---|---|---|
| `CELLGEMMA_MODEL_DIR` | `models/cellgemma-e4b` | the download: helper files and full-precision weights |
| `CELLGEMMA_MLX_MODEL` | `models/cellgemma-mlx-8bit` (or `-4bit`) | the converted MLX model |
| `CELLGEMMA_DATA_DIR` | `data` | the app's screens, control profiles and logs |
| `CELLGEMMA_BACKEND` | `auto` | toolkit backend: `auto`, `mlx`, `mlx-server` or `mock` |
| `CELLGEMMA_SERVER_URL` | `http://127.0.0.1:18790/v1` | the model server used by `mlx-server` |
| `CELLGEMMA_APP` | `http://127.0.0.1:18792` | the web app address used by the example clients |

Limits the app applies. To change one, set it in the Terminal window before `./start.sh`,
for example `export CELLGEMMA_MAX_SYNC_REPLICATES=10`:

| Variable | Default | Meaning |
|---|---:|---|
| `CELLGEMMA_MAX_SYNC_REPLICATES` | 5 | samples per prediction on the Predict tab and `POST /v1/predict` |
| `CELLGEMMA_MAX_SYNC_TOKENS` | 8192 | tokens per sample there |
| `CELLGEMMA_MAX_JOB_REPLICATES` | 20 | replicates per row in a screen |
| `CELLGEMMA_MAX_JOB_PERTURBATIONS` | 5000 | rows per screen |
| `CELLGEMMA_MAX_ACTIVE_JOBS` | 5 | screens queued or running at once |
| `CELLGEMMA_MAX_UPLOAD_MB` | 2048 | largest `.h5ad` the app accepts; 0 turns uploads off |
