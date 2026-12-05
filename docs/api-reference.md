# Web app API reference

The web app serves an HTTP API on your Mac while it is running (`./start.sh`).

Base URL: `http://127.0.0.1:18792`. Interactive OpenAPI documentation is at
[http://127.0.0.1:18792/docs](http://127.0.0.1:18792/docs).

There is no key or login. The app listens only on the loopback address, answers only
requests addressed to `127.0.0.1` or `localhost`, and refuses requests that carry another
web site's `Origin` header. Do not put a proxy or tunnel in front of it: anyone who can
reach it can read and delete your control profiles and screens.

Examples in [Python](../examples/python/03_web_app_api.py), [R](../examples/r/cellgemma_client.R)
and [curl](../examples/shell/curl_examples.sh).

## Endpoints

| Method and path | Purpose |
|---|---|
| `GET /v1/info` | model, MLX model folder name, backend, limits, disclaimer, whether the app is in mock mode |
| `GET /v1/decoders` | the 13 decoders with modality, dataset, assay, expected perturbation field, library depth |
| `GET /v1/controls/bundled` | bundled example control cells (`tahoe`: A549, `k562`: K562; 100 each) |
| `GET /v1/kg/{gene}` | a gene's knowledge-graph sentence |
| `POST /v1/prompt` | the exact prompt for a perturbation and control (query: `decoder`, `bundled_cell`, `control_id`) |
| `POST /v1/predict` | synchronous prediction for one perturbation |
| `GET /v1/controls` | your saved control profiles |
| `POST /v1/controls` | add a control profile JSON (from `cellgemma preprocess`) |
| `POST /v1/controls/h5ad` | build profile(s) from an uploaded `.h5ad` of raw counts (multipart) |
| `DELETE /v1/controls/{control_id}` | delete one of your profiles |
| `POST /v1/jobs` | submit a screen (JSON) |
| `POST /v1/jobs/csv` | submit a screen from a CSV file (multipart) |
| `GET /v1/jobs` | your screens, newest first |
| `GET /v1/jobs/{id}` | job status and progress |
| `GET /v1/jobs/{id}/summary?limit=200` | summary rows (partial while running) |
| `GET /v1/jobs/{id}/files/{name}` | `summary.csv`, `replicates.jsonl`, `provenance.json`, `request.json`, `rows.jsonl`, `vectors.zip` |
| `POST /v1/jobs/{id}/cancel` | stop a queued or running job (finished perturbations are kept) |
| `POST /v1/jobs/{id}/resume` | continue an interrupted, failed or cancelled job |

A *job* is a screen: the Screens tab of the app uses these endpoints.

## Objects

### Perturbation

```json
{"type": "drug", "name": "Panobinostat", "smiles": "Cc1[nH]c2ccccc2c1CCNCc1ccc(/C=C/C(=O)NO)cc1",
 "concentration": 0.5, "unit": "uM", "id": "pano_0.5"}
{"type": "knockdown", "genes": ["MYC"]}
{"type": "knockdown", "genes": ["MYC", "MAX"]}
{"type": "activation", "genes": "BCL2L11"}
{"type": "cytokine", "genes": ["IFNG"]}
{"type": "clinical", "name": "anti-PD-1"}
{"type": "raw", "text": "<pre-formatted perturbation text>"}
```

`id` is optional; set it when the same drug appears at several doses in one screen. Drug
combinations: `;`-separated `name`, `smiles` and `concentration`.

### Control

```json
{"decoder": "tahoe", "bundled_cell": 0}
{"decoder": "tahoe", "control_id": "ctl_3f2a9c1d0b7e"}
```

Omitting the decoder uses the uploaded profile's decoder, or Tahoe for
bundled cells. An explicit mismatch returns HTTP 400 for prompt previews,
predictions and job submissions, including CSV uploads.

### Sampling

```json
{"replicates": 3, "max_new_tokens": 1024, "temperature": 0.7, "seed": 42}
```

Defaults: 3 replicates, 1,024 tokens, temperature 0.7, top-p 0.95 and top-k 64 (fixed). Omit `seed` for an unseeded run.

## POST /v1/predict

Request:

```json
{
  "perturbation": {"type": "knockdown", "genes": ["MYC"]},
  "control": {"decoder": "k562", "bundled_cell": 0},
  "sampling": {"replicates": 3, "max_new_tokens": 1024, "seed": 7},
  "readout_genes": ["GYPB", "NPM1"],
  "top": 50,
  "include_vectors": false
}
```

Response (abridged):

```json
{
  "perturbation": {"id": "knockdown-MYC", "kind": "knockdown", "label": "knockdown: MYC", "text": "Gene knockdown: MYC\nMYC functional EP300 ..."},
  "decoder": "k562",
  "control_id": "GGGACCTGTCATGGCC-1",
  "n_replicates": 3,
  "replicate_overlap_top50": 0.41,
  "replicates": [{"replicate": 0, "up": ["GYPB", "..."], "down": ["RPL38", "..."],
                  "n_unknown_tokens": 0, "completion_tokens": 1024, "finish_reason": "length"}],
  "top_genes": [{"gene": "GYPB", "direction": "up", "frequency": 1.0, "mean_rank": 0.3,
                 "mean_lfc": 0.4478, "sd_lfc": 0.021, "mean_residual": 0.3139}],
  "readouts": {"GYPB": {"mean_lfc": 0.45, "sd_lfc": 0.02, "t": 37.1, "mean_residual": 0.3139,
                        "baseline_only": false, "frac_called_up": 1.0, "frac_called_down": 0.0}},
  "provenance": {"model": {"model_id": "google/cellgemma-e4b", "revision": "<commit>"}, "decoder": "k562",
                 "sampling": {"temperature": 0.7, "top_p": 0.95, "top_k": 64, "max_new_tokens": 1024, "seed": 7},
                 "backend": {"backend": "mlx-server", "base_url": "http://127.0.0.1:18790/v1", "mlx": "0.32.5", "mlx-lm": "0.32.2"},
                 "timestamp_utc": "...", "research_use_only": true},
  "mock_mode": false,
  "disclaimer": "Research use only. ..."
}
```

Field meanings:

| Field | Meaning |
|---|---|
| `frequency` | fraction of replicates that called the gene in this direction |
| `mean_rank` | mean position in the ranked list when called (0 = strongest) |
| `mean_lfc` / `sd_lfc` | predicted log-fold change versus the control (natural log), across replicates; includes the dataset mean shift |
| `mean_residual` | perturbation-specific change (decoder output) beyond the mean shift |
| `finish_reason` | `length` = stopped at `max_new_tokens`; `stop` = the model ended its list |
| `include_vectors: true` | adds `genes`, `mean_lfc`, `sd_lfc` and `mean_residual` for every gene in the decoder |
| `replicates[].seed` | seed used for that sample (base seed plus its index), or `null` for an unseeded run. `sampling.seed` is the base seed you asked for |

With one sample, `sd_lfc` and the readout `t` are **null**. The full SD vector
has one null per gene. Clients that previously assumed numeric zeros must handle
missing values. With multiple samples, SD uses the sample standard deviation
across model predictions.

`POST /v1/predict` waits for the result, so it is limited to 5 samples of up to 8,192
tokens each. Screens allow 20 replicates per row. `GET /v1/info` reports the limits in
force, and [python-r-jupyter.md](python-r-jupyter.md#settings) says how to change them.
Samples are generated one at a time: set a generous client timeout (the examples use one hour).

## Jobs

### POST /v1/jobs

```json
{
  "name": "antigen-screen-1",
  "perturbations": [{"type": "drug", "name": "...", "smiles": "...", "concentration": 1, "id": "d1"}],
  "control": {"decoder": "tahoe", "control_id": "ctl_3f2a9c1d0b7e"},
  "sampling": {"replicates": 3, "max_new_tokens": 512, "seed": 1},
  "readout_genes": ["CD274"],
  "save_vectors": true
}
```

Returns `202 {"id": "job_...", "status": "queued", "n_total": N, "status_url": "/v1/jobs/job_..."}`.
Everything is validated before queueing (perturbation formats, unique ids, readout genes in the
decoder's gene list, the control exists).

### POST /v1/jobs/csv (multipart)

Form fields: `file` (CSV), `name`, `decoder`, `bundled_cell` or `control_id`, `replicates`,
`max_new_tokens`, `temperature`, `seed`, `readout_genes` (space- or comma-separated).

CSV columns: `id, type, name, smiles, concentration, unit, genes, text` (extra columns are ignored).
Examples: `examples/screens/*.csv`.

### Job results

| File | Content |
|---|---|
| `summary.csv` | One row per perturbation. Readout columns include `<GENE>_mean_lfc`, `_mean_residual`, `_baseline_only`, `_sd_lfc`, `_t`, `_frac_up`, `_frac_down`, `_reference_z` and `_z`. |
| `replicates.jsonl` | every replicate's raw output, parsed up/down genes, prompt digest, finish reason and individual seed when available |
| `vectors.zip` | `chunk_*.npz` with `ids`, `genes`, `mean_lfc`, `sd_lfc`, `mean_residual` (perturbations x genes) |
| `provenance.json` | model revision, decoder, control, sampling, backend, software versions, job id |
| `request.json` | the submitted request |

The app streams `vectors.zip` in blocks. For large screens, use a client that writes
directly to disk; the browser holds the download in memory. The same files are on disk in
`data/jobs/<job id>/`.

Load vectors in Python:

```python
from cellgemma_kit.screen import load_vectors
ids, genes, lfc = load_vectors("unzipped_job_folder", field="mean_residual")
```

For each gene, `_t` is mean total log-fold change divided by
`max(sd / sqrt(M), 0.001)` across M model samples. `_reference_z`
standardizes this score across **all** rows, including baseline-only rows.
Identical scores give zero. These are consistency scores without a statistical
significance interpretation.

The candidate score `_z` equals `_reference_z` only if at least one sample
called the gene. Otherwise `_baseline_only` is true, residual is zero,
and `_z` is blank. A shared baseline can give a large `_t` even with no
calls. Sort by `_z`, never by `_reference_z` or `_t` alone. The default
summary orders candidates by descending `_z` for the first readout, with
unranked rows last. Eligibility is independent for each readout.

With one sample, the CSV leaves SD, t and both z-scores blank, keeps input
order and omits score ranking. The
corresponding SD entries are NaN in NPZ files. Screen seeds advance by
1,000 per input row and by one per sample within the row.

## Control profile JSON

```json
{"decoder": "tahoe", "cell_id": "my-DMSO-pool",
 "expression": {"GAPDH": 3.91, "ACTB": 3.77, "...": 0.12},
 "metadata": {"n_cells": 412, "decoder_gene_coverage": 0.93}}
```

`expression` holds log1p-normalized values for non-zero genes (uppercase HGNC symbols) and is
expanded onto the decoder's gene list. Produce it with `cellgemma preprocess` or
`ControlProfile.to_dict()`; do not hand-normalize.

## POST /v1/controls/h5ad (multipart)

Form fields: `file` (`.h5ad` with raw integer counts), `decoder`, `control_key` and
`control_values` (obs column and comma-separated values that mark control cells), `layer` (counts
layer; default `X`), `gene_symbol_column` (if var names are not HGNC symbols), `mode` (`pool` or
`micro`), `max_profiles`. Returns the created profiles with QC metadata (gene coverage, cells used,
raw library size). The app's temporary copy of the file is deleted immediately after processing.

## Errors

| Status | Meaning |
|---|---|
| 400 | invalid perturbation, unknown gene, readout gene not in the decoder, unknown control |
| 403 | the request did not come from this Mac, or file uploads are turned off |
| 404 | no such job, file or profile |
| 409 | job cannot be cancelled or resumed in its current state |
| 413 | upload too large (CSV limit 8 MiB) |
| 422 | request over the limits for `POST /v1/predict`, or schema validation failed |
| 429 | too many queued or running screens |
| 502 | the model server returned an error or is not running (message included) |

## Calling the model directly

The app's model server is `mlx_lm.server`, an OpenAI-compatible endpoint at
`http://127.0.0.1:18790/v1`. To build prompts and decode the output yourself, send
`POST /v1/chat/completions` with exactly one user message containing the full prompt (from
`POST /v1/prompt` or `cellgemma_kit`), and:

```json
{"model": "default_model", "temperature": 0.7, "top_p": 0.95, "top_k": 64,
 "max_tokens": 8192, "stop": ["<turn|>"], "seed": 42}
```

The server returns one completion per request, so request replicates one at a time with
different seeds. System prompts and multi-turn conversations are rejected by the chat
template. Parse tokens starting with `+` or `-`, keep their order, and run the decoder
(`cellgemma_kit.decoder`) to get expression values. `scripts/smoke_test.py` is a complete,
short example. The toolkit's `mlx-server` backend does all of this for you.
