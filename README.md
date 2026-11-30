# Puzzle Dojo — Interview Puzzle Mastery App

An interactive, offline-capable, GitHub Pages-ready web application for mastering technical interview puzzles. It combines **310 curated GeeksforGeeks puzzles** with **62 classic FAANG, Quant, and Fermi interview puzzles** (**372 puzzles total**, **360 mock-ready**), each enhanced with clear rewritten problem statements, original progressive hints, key insights, step-by-step walkthroughs, interview tips, spaced-repetition flashcards, mock interviews, and **19 interactive visual simulators**.

## Features

- **Comprehensive Library:** Filter and search by category, difficulty, solving technique, company, solved status, or simulator availability (`/` focuses search).
- **Guided Puzzle Dojo:** Think-first timer, progressive hint ladder (`H`), key-insight reveal, step-by-step walkthrough (`N`), likely follow-ups, interview communication tips, and collapsible original GeeksforGeeks solution with source link.
- **19 Interactive Visual Simulators:** Experiment hands-on with Monty Hall (1,000-trial Monte Carlo), Torch & Bridge, Water Jug BFS Solver, Egg Drop DP & Strategy, 25 Horses in 7 Races, Poison Binary Bits, Balance Scale (8 balls / 12 coins), Burning Ropes, 100 Bulbs/Doors, River Crossing, Hat Parity, 5 Pirates, Camel & Banana, Coin Game vs Computer, Tower of Hanoi, Mutilated Chessboard, 7-Unit Gold Bar, 3 Ants on a Triangle, and Birthday Paradox.
- **How to Solve Guide:** 7-step puzzle-solving framework, interview execution playbook, math/information-theory cheat sheet, and 21 technique deep-dives.
- **Mock Interview & Flashcards:** Timed interview rounds and 3D-flip spaced-repetition cards (`1d` / `3d` / `7d` confidence scheduling in `localStorage`).
- **Offline & Static:** Runs directly via `file://` (`open-app.bat`) as well as on GitHub Pages with zero build step or backend.

## Project Structure

```
puzzles/
  open-app.bat                 Launch docs/index.html directly in your browser
  publish.bat                  One-click git init, commit, and push to GitHub
  update-puzzles.bat           Re-scrape GFG, rebuild data, validate, and optionally publish
  .github/workflows/pages.yml  GitHub Actions workflow to deploy docs/ to GitHub Pages
  scraper/
    scrape.mjs                 Cheerio-based crawler & cleaner -> scraper/out/raw.json
    make-batches.mjs           Splits raw.json into batches for enrichment
    enrich/                    Original hints, key insights, steps, follow-ups per GFG puzzle
    extra/                     Classic non-GFG interview puzzles by theme
    sim-map.json               Maps simulator IDs to puzzle IDs
    build.mjs                  Builds docs/data/index.js & docs/data/content/*.js
    check.mjs                  Smoke validator for data, content files, and simulators
  docs/                        Static web app (GitHub Pages root)
    index.html, 404.html, .nojekyll, favicon.svg
    css/styles.css
    js/                        core.js, store.js, router.js, views-*.js, app.js, sims/*.js
    data/                      guide.js, index.js, content/*.js
```

## Quick Start (Local)

Double-click **`open-app.bat`** (or open `docs/index.html` in any modern browser). No server or Node.js runtime is required just to use the app.

## One-Click Publish & Deploy to GitHub Pages

1. Create an empty public repository on GitHub (or have GitHub CLI `gh` installed and logged in).
2. Double-click **`publish.bat`** (or run `publish.bat "My commit message"`).
   - It checks for `git`, configures your name/email if missing, initializes `main`, prompts for your repo URL (or creates the repo via `gh`), commits all changes, and pushes to `origin main`.
3. **One-time GitHub setting:** Open your repository on GitHub → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   *(Alternative: choose **Deploy from a branch** → `main` → `/docs`.)*
4. Wait ~1 minute for the **Deploy Puzzle Dojo to GitHub Pages** action to turn green, then visit:
   `https://<your-username>.github.io/<repo-name>/`

## Updating Puzzles & Adding Your Own

- **Re-scrape & rebuild:** Run **`update-puzzles.bat`** (pass `--fresh` to ignore the HTML cache in `scraper/.cache/`).
- **Add custom puzzles:** Add entries following the schema in any file under `scraper/extra/*.json`, then run:
  ```powershell
  cd scraper
  node build.mjs
  node check.mjs
  ```

## Attribution & Disclaimer

Puzzle problem statements and original solutions scraped from [GeeksforGeeks Puzzles](https://www.geeksforgeeks.org/aptitude/puzzles/) are © GeeksforGeeks and are linked back to their original source URLs on every puzzle page. All hints, key insights, step-by-step walkthroughs, interview tips, simulators, and classic extra puzzles are original educational content. If hosting publicly, please ensure your usage complies with GeeksforGeeks' terms of service.
