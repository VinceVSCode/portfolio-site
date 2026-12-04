---
title: "Sentiment Analysis with a Fine-Tuned Transformer"
summary: "Sentiment of film review sentences on SST-2: a TF-IDF baseline against a fine-tuned DistilBERT, with a local Gradio demo."
---

## Problem

Is a sentence from a film review positive or negative? The aim was to follow a text classification problem from raw text to a fine-tuned transformer: how a pretrained model turns words into tokens, how it is fine-tuned for a task, and how far it gets past a classic word-count baseline. Everything had to train on a laptop CPU.

The data is SST-2, the Stanford Sentiment Treebank with two labels: 67,349 labeled training phrases and 872 labeled validation sentences, taken from Rotten Tomatoes reviews. The test labels are hidden, so the validation sentences are the test set here. The dataset's authors state no licence, so it is downloaded at run time and is not part of the repository.

## Approach

1. **Sample** 4,000 of the training phrases at random, with a fixed seed. Both models learn from the same sample, so the comparison is fair.
2. **Baseline:** a cleaning step writes out contractions (*does n't* becomes *does not*). Then TF-IDF turns each sentence into weights for its words and word pairs, and logistic regression learns a weight per word. A second baseline learns from all 67,349 phrases, to show what more data does for it.
3. **Tokenize:** DistilBERT's tokenizer splits each sentence into pieces from a 30,522-entry vocabulary and adds the special tokens `[CLS]` and `[SEP]`. Sentences are cut at 64 tokens, and each batch is padded only to its longest sentence.
4. **Fine-tune** the pretrained `distilbert-base-uncased` with two new layers on top for the two classes. All its weights are trained for two epochs in a plain PyTorch loop: AdamW, a warm-up and linear decay of the learning rate, and gradient clipping.
5. **Evaluate** the three models on the 872 test sentences: precision, recall, F1 and accuracy, the confusion matrices, and an error analysis of the sentences each model gets wrong.
6. **Demo:** a Gradio page loads the fine-tuned model and answers one sentence at a time, with how sure it is.

## Execution instructions

There is no live demo. The model is trained on your own machine, and the demo runs there.

**With Docker** (no Python needed):

```bash
git clone https://github.com/VinceVSCode/ml-03-sentiment-transformer.git
cd ml-03-sentiment-transformer
docker compose up
```

The first time, this builds the image (about 2 GB), downloads SST-2 (3 MB) and DistilBERT (270 MB), and trains for about 20 to 25 minutes on a 2-core laptop CPU. Then the demo opens at **http://127.0.0.1:7860**. Later runs find the saved model and open the demo in seconds.

**With Python** (3.12 or newer), in the cloned project folder:

```bash
python -m venv .venv
.venv\Scripts\Activate.ps1   # macOS or Linux: source .venv/bin/activate
pip install -e .
python scripts/train.py
python scripts/demo.py
```

`train.py` trains both models and writes the scores, the figure and the list of mistakes to `reports/`. `demo.py` opens the demo at the same address. On Linux, install the CPU build of PyTorch first, as the project README shows.

## Tech stack

- **Python**, **PyTorch** and **Hugging Face Transformers** for DistilBERT, its tokenizer and the fine-tuning; the **`datasets`** library for SST-2.
- **scikit-learn** for the baseline and the metrics, and **Matplotlib** for the figure.
- **Gradio** for the demo page.
- **`pytest`** and **`ruff`**: 156 tests that download nothing. They use a few made-up sentences, a tokenizer built from a word list and a tiny DistilBERT with random weights.
- **Docker** and **Docker Compose**: one command trains, then opens the demo.

## Challenges and solutions

- **Training on a laptop CPU.** Fine-tuning on all 67,349 phrases would take hours on two cores. The run uses a sample of 4,000 phrases, two epochs, at most 64 tokens per sentence, and batches padded only to their longest sentence: 500 steps in about 19 minutes. Every setting is in one file, so a GPU run on all the phrases changes a few values.
- **A fair comparison.** Both models learn from the same sample and are scored on the same 872 sentences, on which nothing was tuned. The second baseline, trained on all the phrases, shows how far more data takes the simple model.
- **A baseline that could not see *n't*.** scikit-learn's default tokenizer keeps only words of two or more letters, and SST-2 writes *isn't* as *is n't*, so the baseline never saw the most common negation. A cleaning step (version 1.1) writes out *n't*, *'re*, *'ve*, *'ll* and *'m* before TF-IDF. *'s* and *'d* stay, since each has more than one meaning. The step adds about one F1 point (0.782 to 0.793). DistilBERT's own tokenizer already keeps *n't*, so its text is not cleaned.
- **A stopped run.** Stopping the training with Ctrl+C, or stopping the Docker container, saves the model as it is in a separate `-interrupted` folder. Every save is written there first and renamed only when whole, so a half-written model never passes for a complete one. The demo uses only the model of a complete run.
- **Tests without the real model.** The pretrained model is 270 MB. The tests build a tiny DistilBERT with random weights and switch off the network to Hugging Face, yet still check fine-tuning (the tiny model learns the made-up sentences), saving, a stopped run, the demo page and both scripts.
- **A dataset without a licence.** SST-2's authors state none, so the data is downloaded at run time, the full list of misclassified sentences stays on the user's machine, and the error analysis quotes only a few sentences.

## Results

**These numbers come from a short CPU run:** 4,000 of the 67,349 training phrases, two epochs, about 20 minutes on two threads of a 2-core laptop CPU. A GPU run on all the phrases should score higher.

![Bars of precision, recall, F1 and accuracy for the three models on 872 test sentences, with the fine-tuned DistilBERT highest on all four, and the three confusion matrices.](../assets/img/projects/ml-03/results.png)

On the 872 test sentences, which no model saw while training:

| Model | Trained on | Precision | Recall | F1 | Accuracy |
|---|---|---|---|---|---|
| TF-IDF + logistic regression | 4,000 phrases | 0.750 | 0.840 | 0.793 | 0.776 |
| TF-IDF + logistic regression | all 67,349 phrases | 0.807 | 0.865 | 0.835 | 0.826 |
| Fine-tuned DistilBERT | 4,000 phrases | 0.890 | 0.878 | 0.884 | 0.883 |

- On the same 4,000 phrases, fine-tuning beats the baseline by 9 F1 points. It also beats the baseline that learned from 17 times as much data.
- The baseline leans positive: it calls 124 of the 428 negative sentences positive. DistilBERT's mistakes are balanced: 48 negative sentences called positive, 54 positive ones negative.
- DistilBERT fixes 146 of the baseline's 195 mistakes and makes 53 of its own. Negation and *but* trip the baseline, which counts *not* against a sentence even where it turns a complaint into praise. Sarcasm, horror films praised as *creepy* or *scary*, and comparisons trip DistilBERT. Some labels are open to dispute, so no model can reach 100%.

![The demo page: the sentence "Not as bad as I expected, but I would not watch it again." is judged negative, 93%, against 7% positive.](../assets/img/projects/ml-03/demo.png)

The demo reads the verdict after the *but*. Its confidence is not calibrated, though: the model often says 99% when it is wrong.

## What I learned

In this project, I learned different data cleaning approaches. Instead of deleting data, sometimes it's beneficial to format them. Error analysis and improvements. Refreshed my knowledge on model training the epochs, the weights, the batch sizes as well as the optimization algorithms. Fine tuning an already trained model and the parameters (such as learning rate) in order to not completely change the existing weights. About BERT, using Gradio and importing from Hugging Face. As any other model, analyse the outputs, before and after changing the workflow and implementing the different workflows. Compare metrics and results. It is amazing how a model can learn to understand human speech but so far away from understanding 'tone', 'irony' and 'sarcasm'.
