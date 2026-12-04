# Bobby's Knowledge Base

A personal knowledge base built with [Quarto](https://quarto.org/). It is a growing collection of notes, essays, experiments, and projects shaped by whatever I am learning, building, or thinking about.

Visit the site at [bobby50792.com](https://bobby50792.com).

## What is here

- **Notes** — Course notes in mathematics (calculus, linear algebra, probability), physics (mechanics, thermal physics, electromagnetism), and computer science (machine learning, deep learning, artificial intelligence, computer graphics). Definitions and theorems are set apart from the discussion, and each chapter has a review mode.
- **Explore** — Essays, guides, experiments, and projects covering tools, technology, music, astronomy, and games.
- **Homepage** — A custom Quarto landing page designed to make the growing collection easier to explore.

## Working on the site

Preview locally with `quarto preview`.

Pushing to `main` triggers [the publish workflow](.github/workflows/publish.yml): it renders the site, checks it, and publishes it to the `gh-pages` branch.

- **Code cells are not run in CI.** Their outputs are frozen in `_freeze/` (`freeze: auto`). After changing a page that has code cells, run `quarto render` locally (this needs Python with the packages in `requirements.txt`) and commit the updated `_freeze/` together with the page. Otherwise CI tries to run the code, fails, and the live site stays on the previous version.
- **The rendered site is checked before publishing.** [`check_site.py`](.github/scripts/check_site.py) fails the build on unresolved cross-references (`?@id`), broken internal links, and links to anchors that do not exist. To run it locally after a full render, use `python3 .github/scripts/check_site.py _site`.

## Project structure

```text
.
├── content/
│   ├── notes/          # Course notes, one folder per course
│   ├── explore/        # Explore index and styles
│   │   └── entries/    # Essays, guides, experiments, and media
│   ├── projects/       # Selected work (draft)
│   └── about/          # Introduction and profile links (draft)
├── fonts/              # Self-hosted web fonts
├── _freeze/            # Frozen outputs of code cells
├── .github/            # Publish workflow and site checks
├── index.qmd           # Homepage content
├── 404.qmd             # Page shown for missing URLs
├── index.css           # Homepage-specific styles
├── styles.css          # Shared site styles
├── theme.scss          # Light theme
├── theme-dark.scss     # Dark theme
└── _quarto.yml         # Site navigation and build configuration
```
