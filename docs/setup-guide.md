# Setup guide

A step-by-step walk through setting up CellGemma on an Apple silicon Mac, written for people
who do not use the terminal every day. If you are comfortable with it, the three commands in
the [README](../README.md#quick-start) are all you need.

- [Requirements in detail](#requirements-in-detail)
- [Step by step](#step-by-step)
- [What setup does](#what-setup-does)
- [Choosing the 4-bit or 8-bit model](#choosing-the-4-bit-or-8-bit-model)
- [Freeing disk space afterwards](#freeing-disk-space-afterwards)
- [Setting up by hand](#setting-up-by-hand)
- [Using it offline](#using-it-offline)
- [Updating, moving and removing](#updating-moving-and-removing)

## Requirements in detail

### Check your Mac

Choose **Apple menu > About This Mac**.

- **Chip** must say Apple M1, M2, M3, M4 or M5 (any variant: base, Pro, Max or Ultra). A Mac
  that says "Processor: Intel" cannot run this.
- **Memory** is the unified memory shared by the processor, the graphics and your apps.
- **macOS** must be version 14 (Sonoma) or newer.

Setup runs the same checks for you before it installs anything, and stops with an
explanation if something does not fit.

### Memory

What matters is memory that is **free** while the model runs, because the model shares
unified memory with macOS and your other apps.

| Model | Memory in use | Free memory to aim for | Mac to use |
|---|---:|---:|---|
| MLX 8-bit (default) | 8.3 to 8.5 GB | about 11 GB | 16 GB or more |
| MLX 4-bit | 4.7 to 4.9 GB | about 7 GB | 8 GB |

The memory figures are from a community benchmark on an M5 ([sources](sources.md), item 7).
On the M4 with 32 GB used to test this project, MLX reported a peak of 8.49 GiB for the
8-bit model. That figure covers MLX's own allocations, not the rest of the process.

On a 16 GB Mac, close large apps (browsers with many tabs, Docker, virtual machines) before
starting, begin with a Quick prediction, and watch **Memory Pressure** in Activity Monitor.
Green or yellow is fine. Red means the Mac is swapping and predictions will be very slow.

Running the web app and loading the model in a notebook at the same time needs twice the
memory. The toolkit's default `auto` backend avoids this by using the app's copy of the model
when the app is running.

### Disk

| Item | Size | Where |
|---|---:|---|
| Python environment | 0.8 GB | `.venv/` |
| Model download: full-precision weights | 15.5 GB | `models/cellgemma-e4b/` |
| Model download: helper files (decoders, example cells, gene sentences) | 0.14 GB | `models/cellgemma-e4b/` |
| MLX 8-bit model (or 4-bit: 4.4 GB) | 8.2 GB | `models/cellgemma-mlx-8bit/` |
| **Total after setup** | **about 24.6 GB** (20.8 GB with 4-bit) | |
| After [removing the full-precision weights](#freeing-disk-space-afterwards) | about 9.2 GB (5.4 GB with 4-bit) | |

Setup asks for 27 GB free (23 GB with the 4-bit model) so that there is room to spare. It
checks before it starts and refuses to begin if there is not enough. Your screens and control
profiles go in `data/` and are small unless you run large screens with saved vectors.

### Speed

Generation runs one sample at a time. Speed depends on the chip's memory bandwidth, so
Pro, Max and Ultra chips are faster than base chips and newer generations faster than older.

Measured for this project on an M4 MacBook Pro (base M4, 32 GB, macOS 27.2, mlx-lm 0.32.2,
8-bit model), timed end to end including reading the roughly 4,100-token prompt:

| Output per sample | About how many genes | Time per sample |
|---|---:|---:|
| 256 tokens (Quick mode) | 128 | about 25 s |
| 512 tokens | 256 | about 40 s |
| 1,024 tokens | 512 | about 75 s |
| 8,192 tokens (full length, as in Google's evaluation) | 4,096 | about 9 to 10 minutes, estimated from the rate above |

A community benchmark on an M5 measured about 19 tokens per second of generation with the
8-bit model and about 32 with the 4-bit model.

**Not measured here:** M1, M2 and M3 Macs, 8 GB and 16 GB Macs, and macOS 14 to 26. They
are expected to work because MLX supports all Apple silicon, and older or base chips will
be slower than the table. If you try one, notebook 02 measures your Mac in about two minutes.

Planning a run: time is roughly *perturbations × replicates × time per sample*. A 14-drug
panel with 3 replicates at 512 tokens is 42 samples, about half an hour on the M4 above.

### Network

Only setup uses the internet: about 1 GB of Python packages, then the 15.6 GB model from
Hugging Face. The model is not gated, so you do not need a Hugging Face account. At 30 MB/s
the download takes about 9 minutes; on a slow connection it can take hours, and it resumes
if interrupted. After setup the app runs without a network connection.

## Step by step

### 1. Open Terminal

Press **Command-Space**, type `Terminal` and press **Return**. A window with a text prompt
opens. You type a command and press Return to run it. You can copy the commands from this
page and paste them with Command-V.

### 2. Get the code

```bash
git clone https://github.com/robert-mcdermott/cellgemma-mlx.git
```

The first time you use `git`, macOS may show a dialog offering to install the **command line
developer tools**. Choose **Install**, wait a few minutes until it finishes, then run the
command again.

This creates a folder named `cellgemma-mlx` in the folder Terminal starts in, which is your
home folder. Move into it:

```bash
cd cellgemma-mlx
```

Every command in this guide is run from inside that folder. If you open a new Terminal
window later, run `cd ~/cellgemma-mlx` first.

### 3. Run setup

```bash
./setup.sh
```

What you will see, in order:

1. **If uv is not installed**, an offer to install it. [uv](https://docs.astral.sh/uv/) is a
   widely used tool that installs Python and Python packages. It goes into your home folder
   and does not need an administrator password. Type `y` and press Return.
2. **A check of your Mac**: chip, macOS version, memory and free disk space.
3. **A list of what setup will do** and how much disk each step needs, then
   `Proceed? [y/N]`. Nothing is installed or downloaded until you type `y` and press Return.
   Pressing Return alone cancels.
4. **Progress** for the package install, the download and the conversion.
5. `Setup complete. Start the app with ./start.sh`

If the download is interrupted (closed lid, lost Wi-Fi), run `./setup.sh` again. It continues
with what is still missing.

### 4. Start the app

```bash
./start.sh
```

After a few seconds your browser opens the app at
[http://127.0.0.1:18792](http://127.0.0.1:18792). That address only exists on your Mac. The
Terminal window can be closed; the app keeps running in the background.

### 5. Try it

On the **Predict** tab the form is prefilled with Google's reference example. Select **Run
prediction** and wait about half a minute. You should see a chart of genes predicted to go
up (red) and down (blue) and a table below it.

To confirm that the model itself is answering correctly, you can run the self-test. It sends
the reference example and checks the prompt length and the output format:

```bash
.venv/bin/python scripts/smoke_test.py
```

### 6. Stop the app when you are done

```bash
./stop.sh
```

This releases the memory the model was using. Closing the browser tab alone does not.

## What setup does

`./setup.sh` only does what is missing, so it is safe to run again at any time.

1. **Installs the environment** into `.venv/` in this folder: Python 3.12, MLX, the web app,
   JupyterLab and the scientific packages. A new environment uses the
   [package versions this project was tested with](../requirements/macos-arm64-py312.txt).
   Nothing is installed system-wide apart from uv itself.
2. **Downloads the model** `google/cellgemma-e4b` from Hugging Face into
   `models/cellgemma-e4b/`, at a fixed revision
   (`6212145e0131d3744171739ea5232afc6aaa7c76`) so that everyone using this project gets the
   same weights. The revision is recorded in `models/cellgemma-e4b/.cellgemma_revision` and
   in the provenance record of every result.
3. **Converts the model to MLX** on your Mac into `models/cellgemma-mlx-8bit/` (or `-4bit`),
   using `mlx_lm.convert` with affine quantization and a group size of 64. Converting the
   official weights yourself takes under a minute and keeps a clear line back to Google's
   release, which is why this project does not download a ready-made MLX conversion.

## Choosing the 4-bit or 8-bit model

Setup chooses **8-bit** on Macs with 16 GB or more and **4-bit** on Macs with less. To choose
yourself:

```bash
./setup.sh --bits 4
```

```bash
./setup.sh --bits 8
```

The community benchmark that this project's guidance is based on compared both against the
full-precision model on a GPU, on one public example:

| Model | Agreement with full precision on that example |
|---|---|
| 8-bit | the same 64 top genes in each direction, rank correlation 0.996 to 0.998 |
| 4-bit | the top up-regulated genes drift: 3 of the top 10 shared |

One example does not establish how either behaves on other inputs. Use 8-bit when your Mac
has the memory, treat 4-bit results as a first look, and always say which one you used when
you report results.

If both conversions exist, the app uses the 8-bit one. To use the 4-bit one, start with
`./start.sh --bits 4`.

## Freeing disk space afterwards

The app needs the converted MLX model and the small helper files. It no longer needs the
15.5 GB of full-precision weights once the conversion is done. To delete them:

```bash
.venv/bin/python scripts/cellgemma_app.py slim
```

It lists the files, asks for confirmation and keeps everything the app uses. The only cost:
converting to a different precision later means downloading the weights again, which setup
does for you.

## Setting up by hand

If you prefer to run each step yourself, these are the commands that setup runs.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

```bash
uv venv --python 3.12 .venv
```

```bash
uv pip install --python .venv/bin/python -c requirements/macos-arm64-py312.txt -e .
```

```bash
HF_HUB_DISABLE_XET=1 .venv/bin/python scripts/download_model.py --local-dir models/cellgemma-e4b
```

```bash
.venv/bin/mlx_lm.convert --hf-path models/cellgemma-e4b --mlx-path models/cellgemma-mlx-8bit -q --q-bits 8 --q-group-size 64 --q-mode affine --dtype bfloat16
```

`HF_HUB_DISABLE_XET=1` avoids a transfer path that has been slow on macOS for very large
files. Use `--q-bits 4` and `models/cellgemma-mlx-4bit` for the 4-bit model.

To keep the models somewhere else, for example on an external drive, set these before
running setup and whenever you start the app, or add them to your `~/.zshrc`:

```bash
export CELLGEMMA_MODEL_DIR=/Volumes/Data/models/cellgemma-e4b
```

```bash
export CELLGEMMA_MLX_MODEL=/Volumes/Data/models/cellgemma-mlx-8bit
```

Setup also recognizes existing copies in `~/models/`.

## Using it offline

After setup, nothing needs the network. The app starts its servers with Hugging Face access
switched off. Two optional features do contact outside services, and only when you use them:
`cellgemma smiles <drug name>` looks up a structure in PubChem, and the Enrichr cell in
notebook 03 is off unless you turn it on.

## Updating, moving and removing

**Updating.** Save any results you want, then:

```bash
./stop.sh
```

```bash
git pull
```

```bash
./setup.sh
```

**Moving the folder.** The Python environment remembers where it was created. After moving
or renaming the folder, delete `.venv` and run `./setup.sh` again. The models are not
downloaded again.

**Removing.** Run `./stop.sh`, then delete the folder. That removes the environment, the
models and your results in `data/`. uv itself lives in `~/.local/bin`; its documentation
describes how to uninstall it if you no longer want it.
