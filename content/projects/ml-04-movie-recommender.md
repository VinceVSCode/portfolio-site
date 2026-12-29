---
title: "Movie Recommender"
summary: "Film suggestions from MovieLens 1M: popularity, item-item, NumPy matrix factorization and a genre explorer, ranked on a temporal split, in a FastAPI app."
---

## Problem

Which 10 films should a person watch next, given the films they have already rated? The aim was a recommender built from simple to strong models, and above all one evaluated honestly: a model must be judged on what each user did *after* the ratings it learned from, and on whether it suggests films the user went on to like, not only on how well it guesses stars.

The data is MovieLens 1M from GroupLens Research at the University of Minnesota: 1,000,209 ratings (1 to 5 stars) by 6,040 users of 3,706 films. Its licence allows research use but not redistribution, so it is downloaded at run time and is not part of the repository.

## Approach

1. **Split by time:** each user's 10 latest ratings are the test set (60,400 ratings); the other 939,809 are for training. A test film rated 4 or 5 stars counts as liked.
2. **Popularity:** the most-rated films, the same for everyone. It is the baseline the other models must beat.
3. **Item-item collaborative filtering:** two films are similar when the same users rated both above, or both below, their own average. A user's predicted stars for a film come from the 30 films they rated that are most similar to it.
4. **Matrix factorization, written in NumPy:** predicted stars = the overall average + a user bias + a film bias + the match of 32 hidden traits per user and per film, trained by alternating least squares. Each step is an exact ridge regression, so the training objective can never rise, which a test checks. A separate page in the repository explains every step and how to check it.
5. **The explorer, a 4th model:** two films that follow the user's genres. With an 80% chance it uses the genres that appear most in the user's last 5 rated films, otherwise their most-rated genre. The first film is the most-rated unwatched one in those genres; the second is one outside the 10% most-rated films, the most similar to the last 5 films. Without ratings it shows a top-rated and a popular film.
6. **One list of 10:** 3 films from popularity, 3 from item-item, 2 from matrix factorization and 2 from the explorer, never repeating a film or showing one the user rated. Each film carries a reason.
7. **Evaluate** each model alone and the combined list: RMSE for predicted stars, Precision@10 and NDCG@10 for the lists.

## Execution instructions

There is no live demo. The models are trained on your own machine, and the app runs there.

**With Docker** (no Python needed):

```bash
git clone https://github.com/VinceVSCode/ml-04-movie-recommender.git
cd ml-04-movie-recommender
docker compose up
```

The first time, this builds the image, downloads MovieLens 1M (6 MB) and trains for about a minute, then starts the app at **http://127.0.0.1:8000**. Later runs find the saved models and start the app at once.

**With Python** (3.12 or newer), in the cloned project folder:

```bash
python -m venv .venv
.venv\Scripts\Activate.ps1   # macOS or Linux: source .venv/bin/activate
pip install -e .
python scripts/train.py
python scripts/serve.py
```

`train.py` trains the models and writes the scores and the comparison figure to `reports/`. `serve.py` starts the app at the same address. In the app, type a user number from 1 to 6,040 or press Random user, and hover over a film to see which model suggested it and why.

## Tech stack

- **Python**, **NumPy** and **pandas** for the data, the models and the measures; matrix factorization and item-item filtering are written by hand, without a recommender library.
- **FastAPI** for the app and its JSON API, with **Jinja2** pages, plain CSS and a few lines of JavaScript for the light and dark themes.
- **Matplotlib** for the comparison figure.
- **`pytest`** and **`ruff`**: 84 tests on a tiny made-up dataset of 14 films and 7 users, with no download.
- **Docker** and **Docker Compose**: one command trains once, then serves the app.

## Challenges and solutions

- **An honest test.** A random split would let a model learn from ratings made after the ones it is tested on. Each user's own 10 latest ratings are held out instead, and a suggestion counts only if the user rated that film 4 or 5 stars.
- **A model that predicted worse than the baseline.** Item-item's first version predicted stars from each film's 30 nearest films overall, which users had seldom rated, and scored a worse RMSE than popularity (1.048 against 1.008). Using the 30 most similar films the user had rated brought it to 0.961.
- **Checking a model written by hand.** The matrix factorization comes with tests that its objective never rises, that one step equals a direct ridge regression solved by NumPy, that it recovers a made-up pattern, and that the same seed gives the same model.
- **The explorer's chance.** The 80/20 choice of genres is drawn with a generator seeded by the user's id, so a user always gets the same list and the scores can be reproduced.
- **Explaining the suggestions.** Each film's popup names the model and its reason: the number of ratings, the film the user rated that it resembles, or the predicted stars.
- **A download that failed on this PC.** files.grouplens.org's certificate chain ends at a root missing from some Windows certificate lists. The download verifies against the Mozilla list (`certifi`) instead, so the check stays on everywhere, and the file is also checked against GroupLens's published MD5.

## Results

**These numbers come from a short CPU run** with untuned settings: about 40 seconds of training on two threads of a 2-core laptop CPU.

![Precision@10 and NDCG@10 for popularity, item-item, matrix factorization and the combined 3-3-2-2 list](../assets/img/projects/ml-04/results.png)

On each user's 10 latest ratings:

| Model | RMSE | Precision@10 | NDCG@10 |
|---|---|---|---|
| Popularity | 1.0079 | 0.0327 | 0.0452 |
| Item-item | 0.9605 | 0.0442 | 0.0624 |
| Matrix factorization | 0.9393 | 0.0240 | 0.0339 |
| Combined 3-3-2-2 list | – | 0.0423 | 0.0556 |

- Item-item finds liked films best: about 1 in 23 of its suggestions is a film the user went on to rate 4 or 5 stars, against 1 in 31 for popularity.
- Matrix factorization predicts stars best but ranks worst: it is trained for the stars of films people chose to rate, not for which films they choose next, and its top films are less-watched ones.
- The explorer's films were liked 5.05% of the time, more than any single model's suggestions.

![The app: a clicked card keeps its popup open, with a darker frame, saying which model suggested the film and why; the question mark explains the explorer](../assets/img/projects/ml-04/demo.png)

## What I learned

Coming soon.
