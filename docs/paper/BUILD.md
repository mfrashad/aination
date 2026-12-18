# Building the paper

Source: `DRAFT.md` (pandoc Markdown with a YAML header, `[@key]` citations from `refs.bib`, figures in `figures/`).
HTML comments next to numbers name the result file each number comes from; pandoc drops them from the output.

## 1. Figures

```bash
# from the repo root; uv fetches matplotlib into a throwaway env (nothing is installed in the repo)
uv run --no-project --python 3.12 --with matplotlib python tools/figures/make_figures.py
# or, if matplotlib is already installed:
python3 tools/figures/make_figures.py
```

Writes `docs/paper/figures/fig1-system` to `fig6-systems` as PNG (200 dpi) and SVG, and copies the teaser
(`fig0-teaser.png`) from `out/qa/village/final/09-growth-year12.png`. The script reads only `docs/results/*` (plus
the reference system positions from `engine.js` through `node`, with a frozen fallback).

## 2. PDF

Needs pandoc 3.x (citeproc is built in) and a LaTeX engine (TeX Live, MacTeX or tectonic).

```bash
cd docs/paper
pandoc DRAFT.md \
  --citeproc --bibliography refs.bib \
  --resource-path=.:figures \
  --pdf-engine=xelatex \
  -V geometry:margin=1in -V fontsize=10pt -V colorlinks=true \
  -o DRAFT.pdf
```

The figure links point to the PNG files, which every LaTeX engine accepts. To use the SVGs instead, install
`rsvg-convert` (librsvg) and change the extensions; pandoc converts SVG through it.

A CSL style can be added with `--csl <style>.csl` (for example the ACM or NeurIPS-like author-year style). Without
one, pandoc uses Chicago author-date.

HTML preview (no LaTeX needed):

```bash
pandoc DRAFT.md --citeproc --bibliography refs.bib --standalone --embed-resources \
  --resource-path=.:figures --metadata title="AI Nation draft" -o DRAFT.html
```

For a venue template (arXiv, AAMAS workshop, NeurIPS Evaluations & Datasets), convert to LaTeX with
`pandoc DRAFT.md --citeproc -s -o DRAFT.tex` or `--natbib` to keep `\citep` keys, then paste the body into the
venue's template.

## 3. Status on 18 December 2026

Not built. Neither pandoc nor a LaTeX engine (xelatex, pdflatex, tectonic) is installed on the authoring machine,
so the PDF step was skipped. Citation keys were checked by script instead: every `[@key]` in `DRAFT.md` exists in
`refs.bib`. Install with `brew install pandoc` and `brew install --cask mactex-no-gui` (or `brew install tectonic`,
then use `--pdf-engine=tectonic`).
