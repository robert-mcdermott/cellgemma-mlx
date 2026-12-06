# Your first prediction

What changes does CellGemma predict when an A549 cell is exposed to Panobinostat? Use the bundled example to run a prediction, inspect two genes and save the evidence behind the result. You don’t need to supply any data or write code.

> This guide is a public website. You’ll run the model in a separate web app on your Mac. Predictions are research hypotheses that need experimental validation.

## 1. Install and launch

You’ll need an Apple silicon Mac with macOS 14 or newer. Allow 27 GB of free space for the recommended 8-bit model on a Mac with at least 16 GB of memory. An 8 GB Mac uses the 4-bit model for exploration. See the [setup guide](https://robert-mcdermott.github.io/cellgemma-mlx/setup-guide.html) for the tradeoffs and a detailed walkthrough.

Open Terminal and run these commands one at a time. Setup checks your Mac and asks before downloading the model and converting it to MLX. If you’ve already installed the project, open its folder in Terminal and run just `./start.sh`.

```bash
git clone https://github.com/robert-mcdermott/cellgemma-mlx.git
cd cellgemma-mlx
./setup.sh
./start.sh
```

Your browser should open the [local app](http://127.0.0.1:18792). If the page doesn’t open, see [Starting and stopping](https://robert-mcdermott.github.io/cellgemma-mlx/troubleshooting.html#starting-and-stopping).

## 2. Check the inputs

On **Predict**, keep the prefilled small-molecule example. Check for Panobinostat at **0.5 µM**, the **tahoe** decoder and an **A549** control. The control is the starting expression profile. The decoder determines the gene set and normalization for this dataset.

Select **Preview prompt**. Locate the drug description, the control’s ranked genes under `Source` and the ranking after the dataset’s average shift under `Mean Global prediction`. The model uses this fixed layout. It returns signed gene symbols, which the decoder converts into numerical changes.

![The reference prompt and the ranked gene list returned by the model, both shortened](images/prompt-and-answer.png)

## 3. Run and repeat

Select **Run prediction** in **Quick** mode first. Keep the tab open. One short sample is enough to check that the app works. It can’t tell you how much the results vary across samples.

Then select **Research**. Use **3 samples**, **1,024 tokens per sample** and **base seed 42**. Enter `HSP90AA1 MDM2` in **Readout genes** and run the prediction again. This takes several minutes. Readout genes are reported even when they don’t appear in a sample’s ranked list.

![The Predict tab with the reference inputs and results from three samples](images/web-app.png)

## 4. Read the result

In the example below, the 8-bit model called **HSP90AA1 up** and **MDM2 down** in all three samples. Your results can differ. Select the image to inspect the readout values.

![Reference results showing the top genes, sample overlap and readouts for HSP90AA1 and MDM2](images/web-app-results.png)

| Readout | Mean LFC | Mean residual |
|---|---:|---:|
| HSP90AA1 | +0.3336 | +0.2521 |
| MDM2 | −0.3365 | −0.3544 |

**Mean LFC** is the predicted natural-log fold change from the control, including the dataset’s average shift. **Mean residual** isolates the change beyond that shift. Use the residual when comparing perturbations.

Check three things before interpreting a result.

- **Baseline only** means no sample called the gene. Its change reflects the shared shift alone.
- **SD** describes variation across model samples. Agreement between samples doesn’t establish biological accuracy.
- **Token limit** means the list may be incomplete. All three samples in this example reached the limit. A longer sample can include genes further down the ranking.

See [Reading a prediction](https://robert-mcdermott.github.io/cellgemma-mlx/web-app.html#reading-a-prediction) for the other columns and [Important limits](https://robert-mcdermott.github.io/cellgemma-mlx/background.html#important-limits) for the model’s scope.

## 5. Save the run

The Predict tab doesn’t store predictions. Select **Download top genes (CSV)** for the table and **Download JSON** for the samples, seeds, model revision, decoder and other run details. In Research mode the JSON also includes the predicted changes for the decoder’s full gene set.

When you’re done, release the model’s memory from Terminal.

```bash
./stop.sh
```

## Where to go next

- [Run the quickstart notebook](https://robert-mcdermott.github.io/cellgemma-mlx/python-r-jupyter.html#jupyter-notebooks) to explore the predictions in Python.
- [Compare a panel of perturbations](https://robert-mcdermott.github.io/cellgemma-mlx/web-app.html#screens) using a queued screen.
- [Prepare your own control profile](https://robert-mcdermott.github.io/cellgemma-mlx/web-app.html#control-profiles) from raw counts in an AnnData file.
