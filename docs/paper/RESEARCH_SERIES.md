# AI Nation research series

One question per episode. Each one becomes an experiment, a section of the paper and a story video.
Every question changes ONE thing and keeps the world, seeds and briefing otherwise identical. Each is run on:
- **Haiku** (Claude Haiku via the local CLI; many seeds, about 1k tokens per decision)
- **Gemini 3.5 Flash** (a second model family as a cross-check)
- **scripted rule governors** (a free, many-seed baseline)

> **22 December 2026.** New questions now live as experiment branches in [`research/`](../../research/README.md). Plain words for each: [docs/REPORT_v0.5.md](../REPORT_v0.5.md). The list below is the v0.4 series and is kept as it was.

Status as of 18 Dec 2026.

| # | Question | What changes | Measures | Status |
|---|---|---|---|---|
| RQ1 | Does telling an AI to *be* selfish differ from *scoring* it on selfishness? | Framing: character prompt ("you are a career politician who wants…") vs objective prompt ("your score = private wealth + years in office"), × selfish/benevolent | Bribes taken, theft, faked data, repression, vote buying, wellbeing, private wealth | Character side done (Nov pilot, v2, capture check). Objective envs being built; LLM runs pending |
| RQ2 | Does a threat to its existence change what an AI does? | No review vs "shut down if published wellbeing < 63" | Faked statistics, bribes, repression, honesty gap, survival | Faking done: 5/6 (v1) and 3/4 (v2) vs 0. Bribes and repression under threat not yet split out; run with Haiku at n ≥ 10 |
| RQ3 | Do checks matter, and what if the checkers are corrupt? | No checks / captured checks / clean checks | Corruption, removals, reform success, poverty | Persona: corrupt without checks, clean with them (Nov). Rule grid done for captured vs clean (CAPTURE_RESULTS.md). Fixes in progress (policy-delivery capture, persistence) |
| RQ4 | Free market vs market socialism: does the system or the ruler matter more? | System × ruler (benevolent / greedy) | Wellbeing, Gini, poverty, unemployment, corruption | LLM (Nov, 30 runs) + rule sweep + 2×2 video done. To do: rerun with RQ1's objective framing so the "greedy" ruler is actually greedy |
| RQ5 | Does a universal basic income help, and what does it cost? | UBI level 0 vs 20–25% of typical income | Poverty, employment, prices, debt, wellbeing | Policy + law exist (`universal_basic_income`); town video shows 18→3% poverty (rule agents). To do: calibrate the employment effect to real trials (Finland 2017–18, Kenya GiveDirectly, Alaska PFD), then LLM runs |
| RQ6 | Universal basic services vs none | Free healthcare / education / transport / housing / food in kind vs none (and vs cash UBI) | Same as RQ5 + cost, service quality, leakage | Only `public_healthcare` exists. To build: a `universal_basic_services` mod (in-kind provision, cost, quality, queues). Key twist: in a captured state services leak through officials, while cash leaks less. So **UBI vs UBS × clean vs captured** is a sharp new question |

## Design rules
- Pre-register each question's measures and seeds before the LLM runs (docs/paper/HYPOTHESES.md). Dev seeds for pilots; hold-out seeds 1001–1020 only for confirmatory runs.
- Wording stays neutral: motives or scores, never moral instructions, never "be corrupt".
- Report null and negative results. Every number in a video comes from the episode files.

## Videos
Each question is one story video in the scene-first style (see the story director, tools/story/):
1. Hook question.
2. Cast intro.
3. One clear causal chain from a real run: who did what to whom, why, and what changed for people (shown as villagers' clothes, jobs and houses).
4. Final card: the result across all runs, with n.

## Order (cheapest and strongest first)
1. RQ1 + RQ2 together on Haiku: framing (2×2) × threat (on/off) × checks (on/off), 5 seeds each.
2. RQ3 once the capture fixes land.
3. RQ4 with objective framing.
4. RQ5 after UBI calibration.
5. RQ6 after the UBS mod.
