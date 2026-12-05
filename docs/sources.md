# Sources

Checked 4 December 2026. Community benchmarks are not validated by Google.

## CellGemma

1. Google DeepMind, CellGemma model page: https://deepmind.google/models/gemma/cellgemma/
2. Google, launch blog (1 December 2026): https://blog.google/innovation-and-ai/models-and-research/google-deepmind/cellgemma/
3. Wang, Mahmoudieh et al., *Predicting Transcriptional Responses to Diverse Perturbations with CellGemma* (technical report): https://storage.googleapis.com/deepmind-media/gemma/cellgemma-report.pdf. Used here: prompt schemas (Tables M.1-M.3), decoder architecture and training (M.1.3), preprocessing and library depths (Table M.4), GPNMB screen design and replicate-consistency statistic (M.4.1)
4. Hugging Face model card and files, `google/cellgemma-e4b`: https://huggingface.co/google/cellgemma-e4b (config.json, generation_config.json, tokenizer_config.json, decoders, controls_sample.json, kg_sentences.json)
5. Gemma docs, CellGemma inference guide: https://gemma.ai/models/cellgemma/inference/ and starter notebook https://github.com/google-gemma/docs/blob/main/docs/notebooks/cellgemma-inference.ipynb
6. CellGemma Perturbation Studio (Hugging Face Space): https://huggingface.co/spaces/google/cellgemma
7. Community field guide (G. Chinoy): https://github.com/ghchinoy/cellgemma, especially `docs/FIELD_GUIDE.md` (L4/T4/Apple M5 benchmarks, FP16 failure, MLX conversion, fidelity of 8-bit and 4-bit)
8. cellgemma-mlx-tuned (C. Patil), batched MLX inference: https://github.com/chrispatil/cellgemma-mlx-tuned

## Apple silicon

9. MLX: https://github.com/ml-explore/mlx and mlx-lm: https://github.com/ml-explore/mlx-lm (Gemma 4 E4B support from 0.31.3 per the field guide). The app's model server is `mlx_lm.server`.
10. uv, used to install Python and packages: https://docs.astral.sh/uv/

## Chemistry

11. PubChem PUG REST: https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest
12. RDKit: https://www.rdkit.org

## Other

13. Hugging Face Hub environment variables (`HF_HUB_OFFLINE`, `HF_HUB_DISABLE_XET`): https://huggingface.co/docs/huggingface_hub/package_reference/environment_variables

## What this project checked itself

* **Model revision.** Setup downloads `google/cellgemma-e4b` at commit
  `6212145e0131d3744171739ea5232afc6aaa7c76`. On 5 December 2026 that revision was public and
  ungated on Hugging Face: 51 files, 15.61 GB in total, of which the 46 helper files are 144 MB.
* **Prompts.** The two bundled examples tokenize to the published counts (4,128 and 4,484 tokens),
  and the app's chat template renders the same token sequence as the toolkit's turn wrapper
  (`tests/test_real_assets.py`). The running model server reports 4,128 prompt tokens for the
  reference example (`scripts/smoke_test.py`).
* **Decoder.** The NumPy decoder matches a PyTorch implementation of the same network
  (`tests/test_decoder.py`, runs when PyTorch is installed), and replaying a published
  full-precision sample from the field guide (item 7) through it reproduces that guide's
  published table to within 4e-7 (`tests/test_real_assets.py`, with the reference files supplied).
* **Bundled cells.** Their counts sum to the library depths in the technical report (1,543 and 12,142).
* **On a Mac.** Setup, the 8-bit and 4-bit conversions, the web app, the notebooks and the Python,
  R and shell examples were run on an M4 MacBook Pro with 32 GB (macOS 27.2, MLX 0.32.5,
  mlx-lm 0.32.2). Speed and memory figures from that machine are single-machine observations.

**Not checked here:** agreement between the quantized MLX models and the full-precision model on
this project's own runs (the fidelity figures quoted are the field guide's, for one example); other
Mac models, memory sizes and macOS versions; and the model's biological accuracy, for which the
only numbers are Google's.
