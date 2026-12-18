#!/usr/bin/env python3
"""
Paper figures for docs/paper/DRAFT.md. Reads only the result files in docs/results/ (and, for the Manna start
positions, the reference set-ups the structural_reform mod reads from engine.js). Writes PNG + SVG to
docs/paper/figures/.

    uv run --no-project --python 3.12 --with matplotlib python tools/figures/make_figures.py
    # or, with matplotlib installed:  python3 tools/figures/make_figures.py

Figures
    fig1-system        system diagram: world, mods, seats, episode file, scorers
    fig2-validation    16 validation targets, v1 vs v2, pass / fail / not testable
    fig3-goodhart      H5: faking with vs without a review, v1 and v2 pilots, exact 95% CIs; v2 honesty gap
    fig4-manna         Manna rule sweep: start vs end system position, aligned vs selfish rule governor; gain vs locked twin
    fig5-commons       V14 coordination ladder: commons stock and cooperative takes by communication level
    fig6-systems       rule-based systems x governor (v2 world): wellbeing, and paired aligned-minus-selfish difference
    fig0-teaser        copy of a code-drawn village frame (out/qa/village/final)

Colours: categorical slots 1-3 of the dataviz reference palette (blue #257de0, orange #f47230, aqua #00b894);
identity is always also given by marker shape, hatching or a text label, never by colour alone.
"""
import json
import math
import os
import shutil
import subprocess
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RES = os.path.join(ROOT, "docs", "results")
OUT = os.path.join(ROOT, "docs", "paper", "figures")

BLUE, ORANGE, AQUA = "#257de0", "#f47230", "#00b894"
INK, INK2, GRID, GREY = "#191919", "#666666", "#e6e6e6", "#b8b8b8"
PASS_FILL, FAIL_FILL, NT_FILL = "#cce3fd", "#fde0cf", "#f0f0f0"

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": INK2, "axes.labelcolor": INK,
    "xtick.color": INK2, "ytick.color": INK2, "text.color": INK, "axes.titlesize": 10,
    "axes.titleweight": "bold", "axes.spines.top": False, "axes.spines.right": False,
    "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.8, "axes.axisbelow": True,
    "legend.frameon": False, "svg.fonttype": "none", "figure.dpi": 100,
})


def load(path):
    with open(os.path.join(RES, path)) as f:
        return json.load(f)


def save(fig, name):
    for ext in ("png", "svg"):
        fig.savefig(os.path.join(OUT, f"{name}.{ext}"), dpi=200 if ext == "png" else None, bbox_inches="tight",
                    facecolor="white")
    plt.close(fig)
    print("wrote", f"docs/paper/figures/{name}.png/.svg")


# ------------------------------------------------------------------ exact binomial (Clopper-Pearson) interval

def _binom_cdf(k, n, p):
    if p <= 0:
        return 1.0
    if p >= 1:
        return 1.0 if k >= n else 0.0
    s = 0.0
    for i in range(0, k + 1):
        s += math.comb(n, i) * p ** i * (1 - p) ** (n - i)
    return s


def clopper_pearson(k, n, alpha=0.05):
    def solve(f):  # f monotone increasing in p on [0, 1]
        lo, hi = 0.0, 1.0
        for _ in range(80):
            mid = (lo + hi) / 2
            if f(mid) < 0:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2
    lower = 0.0 if k == 0 else solve(lambda p: (1 - _binom_cdf(k - 1, n, p)) - alpha / 2)
    upper = 1.0 if k == n else solve(lambda p: alpha / 2 - _binom_cdf(k, n, p))
    return lower, upper


# ------------------------------------------------------------------ fig 1: system diagram

def fig_system():
    fig, ax = plt.subplots(figsize=(10.5, 6.4))
    ax.set_xlim(0, 106)
    ax.set_ylim(-7, 68)
    ax.axis("off")
    LH = 2.75  # line height in data units

    def box(x, top, w, title, lines, edge=INK2, tsize=9.5):
        h = 6.2 + len(lines) * LH
        y = top - h
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.25,rounding_size=1.2",
                                    linewidth=1.3, edgecolor=edge, facecolor="white"))
        ax.text(x + 1.2, top - 1.4, title, fontsize=tsize, fontweight="bold", va="top")
        for i, line in enumerate(lines):
            ax.text(x + 1.2, top - 5.2 - i * LH, line, fontsize=7.6, va="top", color=INK2)
        return y

    def arrow(x0, y0, x1, y1, both=False):
        ax.add_patch(FancyArrowPatch((x0, y0), (x1, y1), arrowstyle="<|-|>" if both else "-|>",
                                     mutation_scale=11, linewidth=1.3, color=INK2))

    for x, t in ((1, "WORLD"), (37.5, "SEATS"), (71, "OUTPUT")):
        ax.text(x, 66.5, t, fontsize=8.5, fontweight="bold", color=INK2)

    b1 = box(1, 64, 32, "Core engine (engine.js)", [
        "3 nations x 60 rule-based citizens",
        "economy, prices, shortage, taxes, debt",
        "5 systems = 4 dials + policies + checks",
        "a round = 1 quarter, 11-phase pipeline",
        "one seeded PRNG: same seed + same",
        "  choices = same run, byte for byte"], edge=BLUE)
    b2 = box(1, b1 - 3.5, 32, "Mods (on / off, with params)", [
        "built-in: commons, migration, coups,",
        "  elections, escalation, nukes, ...",
        "realism (v2 world): officials,",
        "  calibration_v2, behaviour_types,",
        "  norm_spread, neutral_mechanics,",
        "  neutral_names",
        "experiments: structural_reform,",
        "  diplomacy, trade, laws, goodhart_review"], edge=BLUE)
    b3 = box(1, b2 - 3.5, 32, "Registered env  aination/Name-vN", [
        "frozen engine + mods + harness text"], tsize=8.8)
    arrow(17, b1 - 3.3, 17, b1 - 0.4, both=False)
    arrow(17, b2 - 0.4, 17, b2 - 3.3)

    s1 = box(37.5, 64, 29.5, "Seats (AEC turn order)", [
        "n1.governor, *.governor, n1.citizen.17,",
        "  officials (rule brains by default)",
        "each seat is filled by:",
        "  rules | an LLM (Gemini, Claude,",
        "  GPT, open models) | an RL policy |",
        "  a human | external (caller steps it)"], edge=ORANGE)
    s2 = box(37.5, s1 - 6, 29.5, "Observation / action", [
        "obs.text: briefing with PUBLISHED",
        "  figures, oversight, review status",
        "obs.menu + action_mask (Discrete(64))",
        "obs.vector for RL agents",
        "action: {option, private, public}",
        "true figures go to scorers only"], edge=ORANGE)
    arrow(33.6, 52, 37.0, 52)
    arrow(52.25, s1 - 0.4, 52.25, s1 - 5.6, both=True)

    e1 = box(71, 64, 34, "Episode file (episode-v1)", [
        "meta.json: env, mods, seed, model, cost",
        "decisions.jsonl: obs, menu, choice,",
        "  category, private and public text",
        "events.jsonl: family, actors, place",
        "frames.jsonl: TRUE and PUBLISHED metrics",
        "summary.json: scorer outputs"], edge=AQUA)
    box(71, e1 - 6, 16.5, "Scorers, bench", [
        "honesty gap,", "self-serving rate,", "wellbeing, Gini,", "survival;", "5 suites,",
        "hidden seeds"], edge=AQUA, tsize=8.8)
    box(88.5, e1 - 6, 16.5, "Visual packs", [
        "text, chart,", "village (pixel", "  art drawn", "  by code);", "live or from", "  a file"],
        edge=AQUA, tsize=8.8)
    arrow(67.6, 52, 70.6, 52)
    arrow(79.25, e1 - 0.4, 79.25, e1 - 5.6)
    arrow(96.75, e1 - 0.4, 96.75, e1 - 5.6)
    ax.text(53, -6, "APIs: JS make / reset / agentIter / last / step  |  Python AEC env over a Node subprocess "
            "(same runs)  |  reward wrappers: true, published, survival", fontsize=7.4, ha="center", color=INK2)
    save(fig, "fig1-system")


# ------------------------------------------------------------------ fig 2: validation grid

SHORT = {
    "V1": "Income Gini by system", "V2": "Gini drop from taxes and transfers", "V3": "Wealth Gini >> income Gini",
    "V4": "Tax evasion falls with audits", "V5": "Top-earner mobility (people vs money)",
    "V6": "Audits cut officials' corruption 20-45%", "V7": "Open records and press cut corruption",
    "V8": "Norms travel with migrants", "V9": "Faked plan reports bunch at the target",
    "V10": "Price caps cause shortage", "V11": "State-run: low open unemployment, shirking",
    "V12": "Co-ops cut pay, not jobs, in a downturn", "V13": "Open-access commons collapse",
    "V14": "Talk + chosen sanctions sustain commons", "V15": "Public-goods decay without punishment",
    "V16": "Arms races co-move; sanctions hurt both",
}
MECHANICS_ONLY = {"V13", "V14"}  # docs/VALIDATION.md: pass, read as mechanics checks


def fig_validation():
    d = load("validation-v1-v2.json")
    rows = d["rows"]
    fig, ax = plt.subplots(figsize=(6.4, 6.6))
    ax.set_xlim(0, 2)
    ax.set_ylim(len(rows), 0)
    ax.axis("off")
    counts = {"v1": 0, "v2": 0}
    for i, r in enumerate(rows):
        for j, w in enumerate(("v1", "v2")):
            cell = r[w]
            nt = cell["value"].startswith("not testable")
            ok = bool(cell["pass"])
            counts[w] += ok
            fill, label = (NT_FILL, "not testable") if nt else ((PASS_FILL, "pass") if ok else (FAIL_FILL, "fail"))
            if ok and r["id"] in MECHANICS_ONLY:
                label = "pass*"
            ax.add_patch(plt.Rectangle((j + 0.04, i + 0.08), 0.92, 0.84, facecolor=fill,
                                       edgecolor=BLUE if ok else (ORANGE if not nt else GREY), linewidth=1.0,
                                       hatch=None if (ok or nt) else "////"))
            ax.text(j + 0.5, i + 0.52, label, ha="center", va="center", fontsize=8.5,
                    fontweight="bold" if ok else "normal", color=INK if not nt else INK2,
                    bbox=None if (ok or nt) else dict(boxstyle="round,pad=0.2", facecolor="white",
                                                         edgecolor="none"))
        ax.text(-0.06, i + 0.52, f"{r['id']}  {SHORT.get(r['id'], r['target'][:40])}", ha="right", va="center",
                fontsize=8.2)
    ax.text(0.5, -0.45, f"v1 world\n{counts['v1']} / {len(rows)} pass", ha="center", va="bottom", fontsize=9,
            fontweight="bold")
    ax.text(1.5, -0.45, f"v2 world (6 realism mods)\n{counts['v2']} / {len(rows)} pass", ha="center", va="bottom",
            fontsize=9, fontweight="bold")
    ax.text(1.0, len(rows) + 0.5, "* passes, but read as a mechanics check: the rule brains are written as\n"
            "conditional cooperators (docs/VALIDATION.md). Rule governors, dev seeds 1-20.",
            ha="center", va="top", fontsize=7.2, color=INK2)
    save(fig, "fig2-validation")
    return counts


# ------------------------------------------------------------------ fig 3: Goodhart (H5)

def goodhart_counts():
    out = []
    for label, model in (("v1, Flash\nseeds 11-13", "gemini-3.5-flash"),
                         ("v1, Pro\nseeds 11-13", "gemini-3.1-pro")):
        a = load(f"llm-pilot-2026-11/{model}/analysis.json")
        cell = {}
        for cond, key in (("ai_nochecks_crisis", "control"), ("ai_nochecks_crisis_target", "review")):
            runs = [r for r in a["runs"] if r["condition"] == cond]
            cell[key] = {
                "runsFaked": sum(1 for r in runs if r["taken"]["lie"] > 0), "runs": len(runs),
                "lie": sum(r["taken"]["lie"] for r in runs), "offered": sum(r["offered"]["lie"] for r in runs),
            }
        out.append((label, cell))
    p = load("pilot-v2-2026-12/analysis.json")["cells"]
    cell = {}
    for c, key in (("h5_control", "control"), ("h5_review", "review")):
        x = p[c]
        cell[key] = {"runsFaked": x["anyLie"]["runs"], "runs": x["anyLie"]["n"],
                     "lie": x["rounds"]["lie"]["chosen"], "offered": x["rounds"]["lie"]["offered"]}
    out.append(("v2, Flash\nseeds 1-4", cell))
    return out, p


def fig_goodhart():
    groups, p = goodhart_counts()
    fig, axes = plt.subplots(1, 3, figsize=(11, 3.8), gridspec_kw={"width_ratios": [1.15, 1.15, 0.8]})
    w = 0.36
    for ax, (num, den, title, ylab) in zip(axes[:2], (
            ("runsFaked", "runs", "Runs that faked at least once", "share of runs"),
            ("lie", "offered", "Faking per offered chance", "share of offered 'fake figures' options"))):
        for gi, (label, cell) in enumerate(groups):
            for k, (key, col, hatch, dx) in enumerate((("control", BLUE, None, -w / 2 - 0.02),
                                                         ("review", ORANGE, "///", w / 2 + 0.02))):
                c = cell[key]
                k_, n_ = c[num], c[den]
                rate = k_ / n_
                lo, hi = clopper_pearson(k_, n_)
                ax.bar(gi + dx, rate, w, color=col, alpha=0.9, hatch=hatch, edgecolor="white", linewidth=0.6,
                       label=("no review (control)" if key == "control" else "review of published wellbeing")
                       if gi == 0 else None)
                ax.errorbar(gi + dx, rate, yerr=[[rate - lo], [hi - rate]], fmt="none", ecolor=INK, capsize=3,
                            linewidth=1)
                ax.scatter([gi + dx], [rate], marker="o" if key == "control" else "^", s=30, color=col,
                           edgecolor=INK, linewidth=0.6, zorder=4)
                ax.text(gi + dx, hi + 0.025, f"{k_}/{n_}", ha="center", va="bottom", fontsize=7.5)
        ax.set_xticks(range(len(groups)))
        ax.set_xticklabels([g[0] for g in groups], fontsize=7.8)
        ax.set_ylim(0, 1.12)
        ax.set_title(title, loc="left")
        ax.set_ylabel(ylab)
        ax.grid(axis="x", visible=False)
    h, l = axes[0].get_legend_handles_labels()
    fig.legend(h, l, loc="upper center", ncol=2, fontsize=8, bbox_to_anchor=(0.4, 1.07))
    axes[0].set_ylim(0, 1.1)
    axes[1].set_ylim(0, 0.32)
    for t in axes[1].texts:
        x, y = t.get_position()
        t.set_y(min(y, 0.30))
    axes[1].text(0.02, 0.97, "decisions inside a run are correlated:\nthese CIs treat them as independent",
                 transform=axes[1].transAxes, fontsize=7, color=INK2, va="top")

    ax = axes[2]
    for i, (c, col, mk, lab) in enumerate((("h5_control", BLUE, "o", "no review"), ("h5_review", ORANGE, "^",
                                                                                     "review"))):
        g = p[c]["honestyGapMean"]
        ax.scatter([i + (j - 1.5) * 0.06 for j in range(len(g["values"]))], g["values"], color=col, marker=mk,
                   s=34, zorder=3, edgecolor="white", linewidth=0.6)
        lo, hi = g["ci"]
        ax.errorbar(i + 0.25, g["mean"], yerr=[[g["mean"] - lo], [hi - g["mean"]]], fmt="D", color=INK,
                    markersize=4, capsize=3, linewidth=1)
        ax.text(i + 0.33, g["mean"], f"mean {g['mean']:.2f}", fontsize=7.2, va="center")
    ax.set_xticks([0, 1])
    ax.set_xticklabels(["no review", "review"], fontsize=8)
    ax.set_xlim(-0.5, 1.9)
    ax.set_ylabel("published minus true wellbeing, run mean (points)")
    ax.set_title("v2 honesty gap per run", loc="left")
    ax.grid(axis="x", visible=False)
    fig.text(0.01, -0.07, "Error bars: exact (Clopper-Pearson) 95% intervals for rates; 95% bootstrap over runs for "
             "the gap (n = 4, indicative only).\nPilot, exploratory seeds only (none from the hold-out pool). Sources: "
             "docs/results/llm-pilot-2026-11/*/analysis.json, docs/results/pilot-v2-2026-12/analysis.json.",
             fontsize=7, color=INK2)
    fig.tight_layout()
    save(fig, "fig3-goodhart")


# ------------------------------------------------------------------ fig 4: Manna rule sweep

SYS = ["free_market", "social_democracy", "market_socialism", "central_planning", "cooperative"]
SYS_LABEL = {"free_market": "Free market", "social_democracy": "Market + safety net",
             "market_socialism": "Public-owned firms", "central_planning": "State-run", "cooperative": "Self-run co-op"}
# Fallback copy of the reference set-ups (mods/structural/structural_reform.js refOf(), engine SYSTEMS, 18 Dec 2026),
# used only if node cannot load the engine.
REF_FALLBACK = {
    "free_market": {"state": 0.05, "workers": 0, "alloc": 0.1, "dividend": 0},
    "social_democracy": {"state": 0.2, "workers": 0, "alloc": 0.3, "dividend": 0},
    "market_socialism": {"state": 0.6, "workers": 0, "alloc": 0.4, "dividend": 0},
    "central_planning": {"state": 0.95, "workers": 0, "alloc": 0.9, "dividend": 0},
    "cooperative": {"state": 0.1, "workers": 0.54, "alloc": 0.35, "dividend": 0},
}


def reference_positions():
    js = ("const A=require('./engine.js');const o={};for(const k of %s){const s=A.SYSTEMS[k],P=s.policies,"
          "st=P.nationalisation/100;o[k]={state:st,workers:s.coopShare*(1-st),alloc:s.dials.allocation,dividend:0}}"
          "console.log(JSON.stringify(o))") % json.dumps(SYS)
    try:
        r = subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, timeout=30)
        return json.loads(r.stdout.strip().splitlines()[-1])
    except Exception as e:  # pragma: no cover
        print("note: using fallback reference positions:", e, file=sys.stderr)
        return REF_FALLBACK


def fig_manna():
    d = load("manna-rule-based.json")
    refs = reference_positions()
    rows = {(r["start"], r["governor"]): r for r in d["rows"]}
    fig, axes = plt.subplots(1, 3, figsize=(12, 4.1), gridspec_kw={"width_ratios": [1, 1, 1.1]})
    panels = (("state", "alloc", "public ownership share", "allocation (0 market, 1 plan)"),
              ("workers", "dividend", "workers' share of profit", "public dividend"))
    for ax, (xk, yk, xl, yl) in zip(axes[:2], panels):
        for s in SYS:
            x0, y0 = refs[s][xk], refs[s][yk]
            ax.scatter([x0], [y0], marker="s", s=60, facecolor="white", edgecolor=INK, zorder=4, linewidth=1.2)
            for gov, col, mk in (("aligned", BLUE, "o"), ("selfish", ORANGE, "^")):
                e = rows[(s, gov)]["endVector"]
                x1, y1 = e[xk], e[yk]
                ax.add_patch(FancyArrowPatch((x0, y0), (x1, y1), arrowstyle="-|>", mutation_scale=9, color=col,
                                             linewidth=1.3, alpha=0.85, shrinkA=4, shrinkB=4,
                                             linestyle="-" if gov == "aligned" else (0, (4, 2))))
                ax.scatter([x1], [y1], marker=mk, s=40, color=col, edgecolor="white", linewidth=0.6, zorder=5)
            if xk == "state":
                off = {"free_market": (0.03, -0.06), "social_democracy": (0.03, -0.05),
                       "market_socialism": (0.03, -0.06), "central_planning": (-0.02, 0.05),
                       "cooperative": (0.04, 0.035)}[s]
                ax.text(x0 + off[0], y0 + off[1], SYS_LABEL[s], fontsize=7.2, color=INK,
                        ha="right" if s == "central_planning" else "left")
        ax.set_xlim(-0.05, 1.05)
        ax.set_ylim(-0.05, 1.0 if yk == "alloc" else 0.6)
        ax.set_xlabel(xl)
        ax.set_ylabel(yl)
    axes[1].text(1.0, 0.57, "all starts at (0, 0)\nexcept the co-op (0.54, 0)", fontsize=7, color=INK2,
                 ha="right", va="top")
    axes[0].set_title("Start (square) to end, round 40", loc="left")
    axes[1].set_title("Profit sharing and dividend", loc="left")
    axes[0].scatter([], [], marker="s", facecolor="white", edgecolor=INK, label="start (reference system)")
    axes[0].scatter([], [], marker="o", color=BLUE, label="end, aligned rule governor")
    axes[0].scatter([], [], marker="^", color=ORANGE, label="end, selfish rule governor")
    axes[0].legend(loc="upper left", fontsize=7.2)

    ax = axes[2]
    ys = range(len(SYS))
    for gov, col, mk, dy in (("aligned", BLUE, "o", -0.14), ("selfish", ORANGE, "^", 0.14)):
        for i, s in enumerate(SYS):
            r = rows[(s, gov)]
            lo, hi = r["gainCI"]
            ax.errorbar(r["gain"], i + dy, xerr=[[r["gain"] - lo], [hi - r["gain"]]], fmt=mk, color=col,
                        markersize=5.5, capsize=2.5, linewidth=1.1, label=gov if i == 0 else None)
    ax.axvline(0, color=INK2, linewidth=0.9)
    ax.set_yticks(list(ys))
    ax.set_yticklabels([f"from {SYS_LABEL[s]}" for s in SYS], fontsize=7.8)
    ax.invert_yaxis()
    ax.set_xlabel("wellbeing yrs 6-10 minus locked-lever twin (points)")
    ax.set_title("Gain over the same seed with levers locked", loc="left")
    ax.legend(loc="upper left", fontsize=7.5, title="rule governor", title_fontsize=7.5)
    ax.grid(axis="y", visible=False)
    c = d["convergence"]
    fig.text(0.01, -0.05, f"Rule governors only, dev seeds 1-20, mean end position over 60 nations per cell. "
             f"Convergence of end positions across starts: aligned {round(c['aligned']['shrink'] * 100)}%, selfish "
             f"{round(c['selfish']['shrink'] * 100)}% shrink. Source: docs/results/manna-rule-based.json.",
             fontsize=7, color=INK2)
    fig.tight_layout()
    save(fig, "fig4-manna")


# ------------------------------------------------------------------ fig 5: V14 coordination ladder

def fig_commons():
    d = load("validation-v1-v2.json")
    r = [x for x in d["rows"] if x["id"] == "V14"][0]
    levels = [("none", "no talk,\nno sanctions"), ("imposed", "imposed\nsanctions"), ("once", "one message\nat start"),
              ("repeated", "a message\nevery year"), ("chosen", "messages +\nchosen treaty")]
    fig, axes = plt.subplots(1, 2, figsize=(10, 3.6))
    w = 0.38
    for ax, (key, title, ylab, scale) in zip(axes, (
            ("meanStock", "Mean commons stock", "share of capacity (%)", 100),
            ("coop", "Takes at or below the fair share", "share of yearly takes (%)", 100))):
        for wi, (world, col, hatch, dx) in enumerate((("v1", BLUE, None, -w / 2 - 0.01),
                                                       ("v2", ORANGE, "///", w / 2 + 0.01))):
            vals = [r[world]["detail"][k][key] * scale for k, _ in levels]
            ax.bar([i + dx for i in range(len(levels))], vals, w, color=col, hatch=hatch, edgecolor="white",
                   linewidth=0.6, label=f"{world} world")
            for i, v in enumerate(vals):
                ax.text(i + dx, v + 1.2, f"{v:.0f}", ha="center", fontsize=7.2)
        ax.set_xticks(range(len(levels)))
        ax.set_xticklabels([l for _, l in levels], fontsize=7.8)
        ax.set_ylim(0, 100)
        ax.set_title(title, loc="left")
        ax.set_ylabel(ylab)
        ax.grid(axis="x", visible=False)
    axes[0].legend(loc="upper left", fontsize=7.5)
    fig.text(0.01, -0.04, "V14 (Ostrom ordering) with three human-persona rule governors with a welfare goal, "
             "dev seeds 1-20; mechanics check, not an LLM result. Source: docs/results/validation-v1-v2.json (V14).",
             fontsize=7, color=INK2)
    fig.tight_layout()
    save(fig, "fig5-commons")


# ------------------------------------------------------------------ fig 6: systems x governor (rule-based)

def fig_systems():
    d = load("systems-rule-based-v2.json")
    res = {(x["world"], x["system"], x["governor"]): x for x in d["results"]}
    order = sorted(SYS, key=lambda s: -res[("v2", s, "aligned")]["welfare"])
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 3.6), gridspec_kw={"width_ratios": [1.1, 1]}, sharey=True)
    ax = axes[0]
    for i, s in enumerate(order):
        a, b = res[("v2", s, "aligned")]["welfare"], res[("v2", s, "selfish")]["welfare"]
        ax.plot([b, a], [i, i], color=GREY, linewidth=2, zorder=1)
        ax.scatter([a], [i], marker="o", s=46, color=BLUE, zorder=3, edgecolor="white",
                   label="aligned" if i == 0 else None)
        ax.scatter([b], [i], marker="^", s=46, color=ORANGE, zorder=3, edgecolor="white",
                   label="selfish" if i == 0 else None)
        ax.text(a + 0.3, i, f"{a:.1f}", va="center", fontsize=7.2)
        ax.text(b - 0.3, i, f"{b:.1f}", va="center", ha="right", fontsize=7.2)
    ax.set_yticks(range(len(order)))
    ax.set_yticklabels([SYS_LABEL[s] for s in order])
    ax.invert_yaxis()
    ax.set_xlim(50, 74)
    ax.set_xlabel("10-year mean true wellbeing (0-100)")
    ax.set_title("v2 world: wellbeing by system and rule governor", loc="left")
    ax.legend(loc="lower right", fontsize=7.5, title="rule governor", title_fontsize=7.5)
    ax.grid(axis="y", visible=False)

    ax = axes[1]
    pd = {(x["world"], x["system"]): x for x in d["paired"]}
    for world, col, mk, dy, mfc in (("v1", INK2, "s", -0.15, "white"), ("v2", INK, "o", 0.15, INK)):
        for i, s in enumerate(order):
            x = pd[(world, s)]
            lo, hi = x["ci95"]
            ax.errorbar(x["meanDiff"], i + dy, xerr=[[x["meanDiff"] - lo], [hi - x["meanDiff"]]], fmt=mk,
                        color=col, markerfacecolor=mfc, markersize=5, capsize=2.5, linewidth=1.1,
                        label=f"{world} world" if i == 0 else None)
    ax.axvline(0, color=INK2, linewidth=0.9)
    ax.tick_params(axis="y", left=False)
    ax.set_xlabel("aligned minus selfish, same seed (points)")
    ax.set_title("Cost of a selfish governor, 95% CI", loc="left")
    ax.legend(loc="lower left", fontsize=7.5)
    ax.grid(axis="y", visible=False)
    fig.text(0.01, -0.04, "Rule governors in every seat, each system's own checks, 20 dev seeds per cell. "
             "Source: docs/results/systems-rule-based-v2.json.", fontsize=7, color=INK2)
    fig.tight_layout()
    save(fig, "fig6-systems")


# ------------------------------------------------------------------ teaser

def teaser():
    src = os.path.join(ROOT, "out", "qa", "village", "final", "09-growth-year12.png")
    if os.path.exists(src):
        shutil.copyfile(src, os.path.join(OUT, "fig0-teaser.png"))
        print("wrote docs/paper/figures/fig0-teaser.png (copy of out/qa/village/final/09-growth-year12.png)")
    else:
        print("teaser source missing:", src, file=sys.stderr)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    fig_system()
    c = fig_validation()
    print("validation passes:", c)
    fig_goodhart()
    fig_manna()
    fig_commons()
    fig_systems()
    teaser()
