# CellGemma background

What CellGemma is, how it works, how good it is and what its limits are, for researchers
deciding whether and how to use it. Claims about the model come from Google's model card
and technical report; the numbers are theirs unless noted. [Sources](sources.md) lists
everything this page draws on.

## In one paragraph

CellGemma (`google/cellgemma-e4b`) is an open-weights model from Google DeepMind, released
1 December 2026 under Apache 2.0, that predicts how a human cell's gene expression changes after
a perturbation: a small-molecule drug, a CRISPR knockdown or activation, a cytokine, or a clinical
treatment. It is built on the Gemma 4 E4B language model, but it is **not a chatbot**. It reads a
tightly formatted text prompt describing a control cell and a perturbation, and writes back a ranked
list of genes that go up (`+GENE`) or down (`-GENE`). A tiny dataset-specific decoder then turns that
list into a predicted expression value and log-fold change for about 20,000 genes. Its
weights are about 15.5 GB at full precision and normally run on a GPU. This project runs a
quantized copy on an Apple silicon Mac with MLX.

## How it works

### Cells as sentences

A cell's expression profile is written as its genes ranked from most to least expressed (a "cell
sentence"). Google added 19,881 human protein-coding gene symbols to the vocabulary, so `CD274` or
`MYC` is a single token. That roughly halves sequence length and keeps gene identity intact.

### Predicting the residual

CellGemma does not predict the whole response. Each dataset has a **mean shift**: the average
change seen across all perturbations in that dataset. The prompt includes the control cell's genes
after that mean shift (`Mean Global prediction:`), and the model predicts only the **residual**,
the perturbation-specific change on top of it.

### Two stages

![A perturbation and a control cell become a fixed prompt; the language model writes a ranked gene list; a decoder turns it into log-fold changes](images/how-it-works.png)

```mermaid
flowchart LR
    A["Prompt<br/>1. fixed preamble<br/>2. perturbation<br/>3. Source: top 1,000 control genes<br/>4. Mean Global prediction: top 1,000 genes after mean shift"] --> B["Stage 1: CellGemma<br/>Gemma 4 E4B language model<br/>writes +GENE -GENE ... ranked"]
    B --> C["Stage 2: ExpressionDecoder<br/>12 KB network per dataset, milliseconds on the CPU<br/>expression + log-fold change for ~20K genes"]
```

The exact prompt is fixed. Google states that changing the preamble, labels or order degrades
predictions, and the model does not accept a system prompt, a "thinking" mode, or free-form
questions. Everything in this repository builds prompts through one tested function
(`cellgemma_kit.prompts`). Both bundled examples match the published token counts
(4,128 and 4,484), and the toolkit's turn wrapper and the app's chat template produce identical
token sequences. A matching count alone cannot establish equality with an external run.

This is the reference example's real prompt and one real answer from the 8-bit MLX model, both
shortened:

![The prompt for Panobinostat on an A549 cell beside the model's answer, a ranked list of genes marked up or down](images/prompt-and-answer.png)

### Perturbation formats

| Type | Prompt text | Decoders |
|---|---|---|
| Small molecule | `Drug name:`, `Drug SMILES:`, `Concentration: 0.5 uM` | tahoe, sciplex, emeraldbay, l1000 |
| CRISPRi knockdown | `Gene knockdown:` + the gene's knowledge-graph sentence | k562, hepg2, jurkat, rpe1, vcc |
| CRISPRa activation | `Gene activation:` + knowledge-graph sentence (technical report, Table M.3) | norman |
| Cytokine | the cytokine's gene symbol (e.g. `IFNG`) + its knowledge-graph sentence | parse, dong |
| Clinical treatment | plain-text treatment name | tisch |
| Combination | each perturbation written in full, one after another | any |

The knowledge-graph sentence (from `kg_sentences.json`) lists a gene's protein-interaction
neighbors, for example `MYC functional MAX`, `MYC functional TP53`. SMILES strings should be in
RDKit canonical form: RDKit-canonicalizing PubChem's Panobinostat structure gives exactly the
model card's string, and the technical report's examples use the same form (`cellgemma smiles <name>`
does the lookup).

### The 13 decoders

Decoders encode each dataset's normalization and are not interchangeable across assay types.
Two of them ship with 100 example control cells each, so you can run experiments before
preparing your own data.

| Decoder | Context | Library depth S | Example cells |
|---|---|---:|---|
| tahoe | single-cell drug screen, ~50 cancer cell lines (Tahoe-100M) | 1,543 | 100 A549 cells |
| emeraldbay | single-cell cancer pharmacology | 1,988 | |
| sciplex | A549, K562, MCF7 drug screen (SciPlex 3) | 1,063 | |
| l1000 | **bulk** LINCS L1000 drug screen | - | |
| k562, hepg2, jurkat, rpe1 | CRISPRi Perturb-seq (Nadig and Replogle) | 12,142 | 100 K562 cells (k562) |
| norman | K562 single and pairwise CRISPRa | 12,441 | |
| vcc | embryonic stem cell knockdowns (Virtual Cell Challenge) | 52,343 | |
| parse | PBMC cytokine screen, many donors (Parse 10M) | 52,998 | |
| dong | PBMC single and combined cytokines | 2,856 | |
| tisch | patient tumor microenvironment, clinical therapies (TISCH2) | pre-normalized | |

Library depths come from Table M.4 of the technical report. The bundled cells agree: their counts
sum to 1,543 and 12,142, which this repository's tests check.

## How good is it?

Across 32 held-out test settings, CellGemma recovered 49% of the achievable biological signal on
differential-expression correlation, versus 33% for a population-mean baseline and 31% for the best
published broad-coverage model, and it beat the mean baseline in every setting (Google's numbers;
no independent benchmarks yet). Selected results (Pearson delta, higher is better):

| Dataset and split | CellGemma | Mean-shift baseline |
|---|---:|---:|
| Tahoe drugs, unseen perturbation | 0.56 | 0.26 |
| Tahoe drugs, unseen cell line | 0.73 | 0.59 |
| Norman CRISPRa, both genes seen | 0.74 | 0.53 |
| K562 knockdown, unseen perturbation | 0.45 | 0.34 |
| TISCH clinical, cross-study | 0.28 | 0.05 |
| Virtual Cell Challenge, unseen perturbation | 0.16 | 0.11 |

The headline research use: with University of Pennsylvania collaborators, Google ran more than a
million virtual experiments (about 20,000 gene knockdowns and 15,000 compounds, 10 repeats each, in
three thyroid cancer lines) to find ways to raise GPNMB, a CAR T target, on tumor cells. Several
prioritized drugs raised GPNMB in the lab, and pretreated tumor cells were then killed by GPNMB CAR
T cells that could not clear them alone. It also shows the scale of the published work: **batch
screens of thousands to millions of predictions** on GPU servers. A Mac is the place to explore,
learn the model and run small screens, not to reproduce that scale.

## What researchers could use it for

* **Drug prioritization**: rank a compound library by predicted effect on a pathway or a target
  gene in a relevant cell line before committing bench time.
* **Antigen and checkpoint modulation**: GPNMB-style screens for drugs or knockdowns that raise a CAR
  T or antibody target (`CD274`, `B2M`, HLA genes, tumor antigens) on cancer cells.
* **Target nomination**: virtual genome-wide knockdown screens in K562, HepG2, Jurkat or RPE1 to find
  genes whose loss produces a desired signature.
* **Combination hypotheses**: dual knockdowns and drug pairs where lab data are sparse.
* **Mechanism-of-action exploration**: compare a new compound's predicted signature with known drugs.
* **Cytokine biology**: predicted PBMC responses to cytokines and cytokine combinations.

## Important limits

* **Research use only.** Not for clinical diagnosis, patient care or medical decisions; every
  prediction is a hypothesis that needs laboratory validation.
* **Outputs vary run to run** (sampling at temperature 0.7). Run replicates and look for consensus.
* **Inputs must be prepared exactly**: pseudobulked raw counts, protein-coding genes, normalized to the
  decoder's library depth, log1p, uppercase HGNC symbols (`cellgemma preprocess` does this).
* **The decoder must match the assay.** New assay types need a retrained decoder.
* **Mean shift versus residual**: total predicted log-fold change includes a shift shared by every
  perturbation; compare perturbations on the residual.

## Running it on a Mac

Google publishes the weights in BF16 (16-bit) precision, about 15.5 GB. On Apple silicon,
[MLX](https://github.com/ml-explore/mlx) runs them on the Mac's GPU, and `mlx-lm` can store them
with fewer bits per weight (*quantization*) so the model needs less memory and runs faster, at
some cost in fidelity.

| MLX model | On disk | Memory in use | Speed (M5) | Agreement with full precision on one public example |
|---|---:|---:|---:|---|
| **8-bit** (this project's default) | 8.2 GB | 8.3 to 8.5 GB | about 19 tokens/s | the same 64 top genes in each direction, rank correlation 0.996 to 0.998 |
| 4-bit (for 8 GB Macs) | 4.4 GB | 4.7 to 4.9 GB | about 32 tokens/s | top up-regulated genes drift: 3 of the top 10 shared |
| BF16 (not set up by this project) | 15.5 GB | 15 to 16 GB | about 10 tokens/s | reference precision |

These are community measurements on an M5 ([sources](sources.md), item 7), not Google's and not
validated by Google. The comparison covers one public example and does not establish equivalence
on other inputs. [setup-guide.md](setup-guide.md#requirements-in-detail) has this project's own
measurements on an M4.

A full-length prediction is up to 8,192 generated tokens (about 4,096 genes) on top of a
4,100 to 4,500-token prompt. 1,024 tokens (about the top 512 genes) is enough for most
interactive questions. One thing to know if you ever run the model elsewhere: it must be BF16
rather than FP16, because FP16 overflows and the model silently returns empty output.

## Data and governance

* The model is Apache 2.0: you may use, host, modify and fine-tune it without per-user fees.
* Google's model card restricts it to research use; it is not a clinical tool.
* Prompts contain expression profiles. With this project they are processed on your Mac and are not
  sent anywhere. Cell-line data are low risk; patient-derived profiles may be sensitive research
  data, so follow your institution's rules for where such data may be stored and processed, including
  on a laptop.
* Every result produced with this toolkit carries a provenance record (model revision, decoder, control
  cell, sampling settings, seed, backend, software versions). Keep it with anything you publish, and
  add the MLX precision you used.

## Glossary

| Term | Meaning |
|---|---|
| Perturbation | what is done to the cell: a drug, knockdown, activation, cytokine or treatment |
| Control cell / profile | the unperturbed starting state, as log1p-normalized expression |
| Pseudobulk | summing counts from several cells to reduce noise |
| Decoder | small per-dataset network that turns ranked genes into numbers |
| Mean shift | average change across a dataset's perturbations; shared by all of them |
| Residual | perturbation-specific change beyond the mean shift |
| LFC | log-fold change (here, natural-log scale, predicted minus control) |
| SMILES | text encoding of a chemical structure |
| Replicate | an independent sample from the model for the same prompt |
| Token | the unit the model reads and writes; about 2 per predicted gene (`+` and the gene) |

Sources: [sources.md](sources.md).
