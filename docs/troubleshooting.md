# Troubleshooting

Start with these two commands. The first shows what is installed and running, the second
shows the app's recent log.

```bash
.venv/bin/python scripts/cellgemma_app.py status
```

```bash
tail -n 40 data/logs/app.log
```

## Setup

| Problem | What to do |
|---|---|
| `permission denied: ./setup.sh` | Run `chmod +x setup.sh start.sh stop.sh notebooks.sh`, or run it as `bash setup.sh`. |
| `command not found: git`, or a dialog about developer tools | Accept the dialog's **Install**, wait until it finishes, then repeat the command. |
| "needs a Mac with Apple silicon" | The Mac has an Intel processor. MLX does not run on Intel Macs. |
| "uv was installed but this window cannot find it yet" | Close the Terminal window, open a new one, `cd` into the folder and run `./setup.sh` again. |
| "Not enough disk space" | Free space, choose the smaller model with `./setup.sh --bits 4`, or keep the models on another drive ([setup guide](setup-guide.md#setting-up-by-hand)). |
| The download stalls or the connection drops | Run `./setup.sh` again. It resumes the download. |
| "You are sending unauthenticated requests to the HF Hub" during the download | Harmless. The model is public and needs no account or token. |
| "A different model revision is in ..." | The folder holds another revision of the model. Move it aside, or point `CELLGEMMA_MODEL_DIR` at a new folder. |
| "Refusing to download over unrecognized files" | The download folder contains files setup did not put there. Move them, or set `CELLGEMMA_MODEL_DIR` to a new folder. |
| "Incomplete MLX model at ..." | A previous conversion was interrupted outside setup. Delete that folder and run `./setup.sh` again. |
| The conversion fails or the Mac becomes very slow during it | Converting loads the full-precision weights and can need more memory than running the model. Close other apps and retry. |
| Packages fail to install behind a proxy or firewall | uv needs to reach `pypi.org` and `files.pythonhosted.org`, and the model download needs `huggingface.co`. Ask your IT group, or try another network for setup only. |

## Starting and stopping

| Problem | What to do |
|---|---|
| "Port 18790 (or 18792) on 127.0.0.1 is in use" | Another program, or an earlier copy of this app, is using the port. Run `./stop.sh`, then `./start.sh`. If it persists, find the program with `lsof -i :18792`. |
| "CellGemma is already running, but not from this folder with this model" | One copy of the app runs per user account. Another copy of this project, or a different `--bits`, started it. Run `./stop.sh`, then `./start.sh`. |
| "CellGemma failed to start" | Read the end of `data/logs/app.log`. The usual causes are too little free memory and a moved or deleted model folder. |
| The browser shows "Could not reach the app" | The app was stopped or the Mac restarted. Run `./start.sh`. |
| The browser shows "This app only answers requests made on this Mac" | Open it as `http://127.0.0.1:18792`, not through another host name, a proxy or a tunnel. |
| Everything broke after moving or renaming the folder | Delete the `.venv` folder and run `./setup.sh`. The models are not downloaded again. |
| The app is still using memory after closing the browser | That is expected. `./stop.sh` releases it. |

## Running predictions

| Problem | What to do |
|---|---|
| Very slow, fans at full speed, Memory Pressure red | The Mac is out of free memory. Close other apps, make sure the model is not loaded twice (web app plus a notebook using the `mlx` backend), or use the 4-bit model. |
| A prediction or screen seems stuck | Samples run one at a time and a long one takes minutes. `tail -f data/logs/app.log` shows activity. Full-length samples (8,192 tokens) take around ten minutes each on an M4. |
| A screen stopped when the laptop slept | Open **Screens** and select **Resume**. To prevent sleep during a long run, keep the Mac plugged in and run `caffeinate -i` in a Terminal window. |
| "No model server at http://127.0.0.1:18790/v1" | You chose the `mlx-server` backend but the app is not running. Run `./start.sh`, or use the `auto` or `mlx` backend. |
| "No converted MLX model found" | Setup has not finished. Run `./setup.sh`. |
| `ValueError` or "unknown model type" when loading in Python | An old `mlx-lm`. Run `uv pip install --python .venv/bin/python -U "mlx-lm>=0.31.3"`. |
| "No knowledge-graph sentence for ..." | Use the uppercase HGNC symbol of a protein-coding gene. `cellgemma kg GENE` checks one. |
| "Readout genes not in the ... gene list" | The gene is not among the decoder's genes. Check the spelling and that it is protein-coding. |
| "No control profiles for this decoder" | Only `tahoe` and `k562` have bundled cells. Add a profile under **Control profiles**. |
| Gene coverage is low after building a control profile | The variable names are probably Ensembl IDs or mouse symbols. Give the `var` column that holds HGNC symbols. |
| Results differ from a colleague's, or between runs | Expected: the model samples. Compare consensus over replicates and record seeds. Even with the same seed, results can differ between Macs, MLX versions and 4-bit versus 8-bit. |
| Standard deviation shows "not estimated" | It needs at least two samples. Use Research mode or more replicates. |

## Notebooks and code

| Problem | What to do |
|---|---|
| `ModuleNotFoundError: cellgemma_kit` | The notebook or script is not using this project's Python. Start Jupyter with `./notebooks.sh`, or select `.venv/bin/python` as the interpreter. |
| A notebook loads the model although the app is running | The first code cell sets `BACKEND`; leave it as `"auto"`. |
| The R script says "No CellGemma app at ..." | Start the app with `./start.sh`. |
| `there is no package called 'curl'` in R | In R, run `install.packages(c("curl", "jsonlite"))`. |
| A long API call times out in my own client | Set a long timeout. The examples use one hour. For long runs submit a screen instead and poll it. |

## Starting over

To redo the conversion, delete `models/cellgemma-mlx-8bit` (or `-4bit`) and run
`./setup.sh`. To rebuild the environment, delete `.venv` and run `./setup.sh`. Neither
downloads the model again as long as `models/cellgemma-e4b` still holds the full weights.
To remove the app's stored screens and profiles, stop the app and delete `data`.

## Checking the installation

With the app running, the self-test sends Google's reference example to the model and
checks the prompt length, the output format and the decoder:

```bash
.venv/bin/python scripts/smoke_test.py
```

The automated tests run without the model in a few seconds. They need the test tools once:

```bash
uv pip install --python .venv/bin/python -e ".[dev]"
```

```bash
CELLGEMMA_MODEL_DIR=models/cellgemma-e4b .venv/bin/python -m pytest -q
```
