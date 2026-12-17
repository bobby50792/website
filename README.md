# Bobby's Knowledge Base

A personal knowledge base built with [Quarto](https://quarto.org/). It is a growing collection of notes, essays, experiments, and projects shaped by whatever I am learning, building, or thinking about.

Visit the site at [bobby50792.com](https://bobby50792.com).

## What is here

- **Notes** — Course notes in mathematics (calculus, linear algebra, probability), physics (mechanics, thermal physics, electromagnetism), and computer science (machine learning, deep learning, artificial intelligence, embodied AI, computer graphics). Each course has an index of definitions and theorems.
- **Explore** — Essays, guides, experiments, and projects covering tools, technology, music, astronomy, and games.
- **Homepage** — Search the site, browse courses by subject, or open the Lorenz attractor illustration to read the analytical mechanics notes.
- **Projects and About** — Reserved for research and a personal profile. The navbar links to section-specific messages on the 404 page until these drafts are published.

## Finding and reviewing notes

From **Notes**, choose **Courses**, **Definitions & Theorems**, or **Exercises**. The course titles open the full chapter lists. The links beneath each title lead straight to selected chapters.

Open **Definitions & Theorems** in a course to search its entries by name or number. Select a result to jump to the original passage.

Open **Exercises** to practice and expand each solution when you are ready to check your answer.

## Working on the site

The homepage shows the three most recent Explore entries and up to five courses per subject. Set `home-group` to `math` or `cs` in a new course’s `0.qmd`. Lower `home-order` numbers appear first. Set `home-featured: false` to keep a course in Notes and skip it on the homepage. Add its chapters to the matching sidebar group in `_quarto.yml`. The Notes guide links to the first three written chapters by default. To choose different chapters, edit `highlights` in [the guide template](content/notes/_course-list.ejs).

Preview locally with `quarto preview`.

Pushing to `main` triggers [the publish workflow](.github/workflows/publish.yml): it renders the site, checks it, and publishes it to the `gh-pages` branch.

- **Code cells are not run in CI.** Their outputs are frozen in `_freeze/` (`freeze: auto`). After changing a page that has code cells, run `quarto render` locally (this needs Python with the packages in `requirements.txt`) and commit the updated `_freeze/` together with the page. Otherwise CI tries to run the code, fails, and the live site stays on the previous version.
- **Course indexes are generated.** [`results_index.py`](_scripts/results_index.py) builds each course's `results.qmd` before rendering. Commit generated pages with the chapters and avoid editing them by hand.
- **Title Case is checked, as warnings only.** [`check_title_case.py`](.github/scripts/check_title_case.py) lists headings, block names, callout titles and sidebar entries in the notes that break the Title Case rules. Run it locally with `python3 .github/scripts/check_title_case.py`.
- **The rendered site is checked before publishing.** [`check_site.py`](.github/scripts/check_site.py) fails the build on unresolved cross-references (`?@id`), broken internal links, missing anchors and incorrect block numbers. Run `python3 .github/scripts/check_site.py _site` after a full render.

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
├── _scripts/           # Build scripts run by Quarto (pre-render)
├── .github/            # Publish workflow and site checks
├── index.qmd           # Homepage content
├── 404.qmd             # Page shown for missing URLs
├── index.css           # Homepage-specific styles
├── reading.js          # Reading progress bar for notes and articles
├── styles.css          # Shared site styles
├── theme.scss          # Light theme
├── theme-dark.scss     # Dark theme
└── _quarto.yml         # Site navigation and build configuration
```
