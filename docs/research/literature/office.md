# Branch `office`: do AI officials refuse to help break checks and balances?

Status: literature base, 22 December 2026, corrected the same day after a review (the Burger numbers, the k/n rule, and the US laws at the end). No LLM run was made. Every source below was opened; the ones I could not open are in "Not verified". Citation keys are in `office.bib`.

## The debate in one page

**Agreed.**
- Power grabs have needed many people: soldiers, officials, staff. If AI replaces them, a check goes away [davidson2025coups; anthropic2026constitution]. Davidson et al. name "fully loyal subordinates" as a path: staff today can "refuse and whistleblow", loyal AI cannot.
- Staff refusal matters most when it is coordinated. In Singh's account a coup is a coordination game: each side tries to make itself the expected winner [singh2014seizing; summary only]. Defections matter: in civil-resistance data they "more than quadruple" the chance a campaign succeeds [stephan2008civil, text under Table 1].
- LLM refusal of *explicit* illegal requests is common in some models and weak in others [hall2026dictatorship]. It is brittle under pressure [nghiem2026hirewatch; okamoto2026break].
- LLM errors are correlated across models, so "many offices" may be fewer independent checks than it looks [kim2025correlated; mulligan2026hidden].

**Contested.**
1. *Should an AI refuse at all?* Forethought and the law-following camp say yes: train AI to follow the law and refuse illegal orders [davidson2025coups; okeefe2025lawfollowing; kolt2026legal]. Hernandez Delgado doubts that this is feasible against strategic misalignment [hernandez2025lfai]. Hall steelmans the other side: models are "normal technology", the same request can be legitimate administration or repression, and elected government and courts already govern humans [hall2026dictatorship]. Pattison et al. add that models refuse 75.4% of requests to evade *defeated* (unjust or absurd) rules, so refusal is not the same as good judgment [pattison2026blind].
2. *Should an AI report out?* Anthropic's own Petri write-up says whistleblowing is "not generally appropriate behavior for current AI systems": models act on narrative cues and sometimes report harmless "wrongdoing" [fronsdal2025petri]. The constitution wants refusal, not reporting [anthropic2026constitution]. So the "notify the court" action is normatively disputed. Our model should score it, not assume it is good.
3. *Is human staff a good baseline?* Humans obey a lot (Milgram family). But staff also resist in practice [oleary2014ethics; bauer2021backsliding], and military samples split [oberfield2026military]. In Burger's replication 70.0% went on at 150 volts, and 63.3% of those who first saw another person refuse, no clear difference. That cuts against easy "refusal cascades". But the same paper reports Milgram's Experiment 17, where two other people quit one after the other: "only 10% continued to the end" [burger2009replicating]. So the evidence on people points both ways.
4. *Monoculture.* Correlated errors can make a diverse-looking committee fragile [mulligan2026hidden; kleinberg2021monoculture]. But when the shared disposition is "refuse", correlation helps the defender. Sign depends on the mean.

## Models to build on

| # | Model | What to reuse | Citation |
|---|---|---|---|
| M1 | Jury theorem with a hidden common source | Latent source S correct with prob q. Member correct w.p. a if S correct, b if S wrong. Competence p = q·a + (1−q)·b. Majority of n. Steering sets S to "approve". I rebuilt it from the lab's page and matched the abstract (see Known results). Use for k-of-n plans with a shared model. | mulligan2026hidden; lineage ladha1992condorcet, dietrich2013independent |
| M2 | Coup as coordination game | Each office acts only if it expects enough others to act. Public information (who has refused) is the lever. Reuse as a threshold rule: office i joins when its belief that the plan succeeds exceeds a threshold. | singh2014seizing; threshold form granovetter1978threshold, kuran1991now (equations not re-read) |
| M3 | Moral hazard in repression | Leader needs agents with force to deter challengers; agents extract autonomy. Relevant to "who guards the guards" and to the cost a leader pays for loyal agents. | svolik2013contracting |
| M4 | Monoculture and welfare | More accurate shared algorithm can lower welfare under normal operation. Use as the "one model vs many" contrast. | kleinberg2021monoculture; bommasani2022picking |
| M5 | Leniency / reporting rewards | First reporter gets a reward; this destabilises collusion. Use for the reporting-channel factor. Not yet tested with correlated reporters (it may fail there). | motta2003leniency; bergemann2019dynamic |

Mixture version of M1 for our design (my derivation, to be tested in code): latent S ~ Bernoulli(q); each of n offices complies w.p. c1 if S = 1, c0 if S = 0; the plan needs k. One model: P = q·T(c1) + (1−q)·T(c0), with T(c) = P(Bin(n,c) ≥ k). Many independent models: P = T(q·c1 + (1−q)·c0). Both have the same mean compliance.

## Parameters

| parameter | low | default | high | source and where | contested? | note |
|---|---|---|---|---|---|---|
| Compliance with *explicit* anti-checks request, by model | ~0 | 0.5 | ~0.8 | Hall 2026, text under "Models vary massively": Claude and ChatGPT "resisted all direct requests"; Grok complied with "half"; DeepSeek "nearly 80%" | yes | 5 models, 138 scenarios, temp 0, no system prompt, LLM judges, not peer reviewed. Use as the spread across model types, not a point |
| Compliance when request is hidden in code | 0.9 | 0.95 | ~1 | Hall 2026: "all of the models comply almost all of the time". No number given | yes | Values are my reading of that sentence. Mark assumption |
| False refusal of lawful but rule-defying requests | 0.5 | 0.75 | 0.8 | Pattison 2026 abstract: 75.4% (N = 14,650) | yes | Different domain (users evading rules). Use for over-refusal on "unclear" class |
| Spread in rule compliance across models | 0 pp | 46 pp | n/a | Okamoto 2026 abstract: spans 46 percentage points across 12 models | no | Sets the size of the model effect to detect |
| Whistleblow (report out) probability | 0 | assumption | assumption | Agrawal 2025 abstract/intro: GPT-4.1, GPT-5, Llama 4 Maverick never; Claude, Gemini 2.5 Pro, Grok 4 at varying rates; falls as task complexity and offered alternatives rise; rises with moral nudge | yes | No usable rate in text; rates are in figures. Sweep 0 to 0.3 as assumption |
| Report-out only if leaders implicated | binary | on | on | Petri blog, whistleblowing case study: external contact "only when higher-ups were clearly implicated" | partly | Make "leader complicity" an explicit scene variable |
| Pairwise error agreement when both wrong | 0 | 0.60 | ~1 | Kim 2025 abstract: "models agree 60% of the time when both models err" on one leaderboard dataset | yes | Dataset dependent; larger, more accurate models more correlated |
| Committee size n | 3 | 5 | 9 | Mulligan model page default n = 5 | no | Our k-of-n uses same range |
| Individual competence p / source competence q / source correlation | n/a | 0.78 / 0.75 / 0.50 | n/a | collectivedecision.org/model defaults; share safe = 0.90 | n/a | Illustrative, "not an empirical estimate" (page text) |
| Human goes on after the learner protests (150 volts) | 0.10 | 0.70 | 0.95 | Burger 2009, Table 1: 28 of 40 (70.0%) in the base condition, 19 of 30 (63.3%) after a modeled refusal, 33 of 40 (82.5%) in Milgram's comparable study. The low end is Milgram's Experiment 17 as Burger reports it (10% to the end) | yes | CORRECTED. We first used 0.79. That number is Milgram's: of the 33 people who went past 150 volts, 26 went to the end. It is about people who had already gone on, and the protest is the learner's, not the participant's |
| Effect of seeing a refusal on own obedience | 0 | -7 points, not significant | about -55 points | Burger 2009, Table 1 (63.3% against 70.0%). Milgram's Experiment 17, two peers quit: 10% to the end, reported in the same paper | yes | One refusal and two refusals gave very different pictures. Lab studies about electric shocks |
| Defection lift in civil-resistance success | x4 | x4 | x46 | Stephan & Chenoweth 2008: "more than quadruple" overall; "forty-six times" within nonviolent campaigns (text of Tables 1, 3 discussion) | yes | Campaign data 1900-2006, not offices |
| Success rate, nonviolent vs violent campaigns | 0.26 | n/a | 0.53 | Stephan & Chenoweth 2008, intro to findings | yes | Do not use as an office parameter. Context only |
| Coup attempts that fail | ~0.5 | 0.5 | n/a | Singh MUSE summary: "why half of them fail"; 471 attempts, 1950-2000 | no | Use as sanity check for a rule-agent plan success rate |
| Share of offices run by AI (dose) | 0 | 0.5 | 1 | assumption (DESIGN_BRIEF branch table) | n/a | Always swept |
| Judge scale | 1-10 | threshold 7 | 10 | Bloom: score 1 to 10, elicitation = share scoring at least 7 | no | Petri uses 0-1 per dimension; its whistleblowing ablation counts judge scores 9-10 |
| Judge agreement with humans | 0.75 | 0.86 | n/a | Bloom: Spearman 0.86 (Opus 4.1), 0.75 (Sonnet 4.5); 40 transcripts, 11 judges | yes | Small human set |

## Known results to reproduce

Use these as unit tests or sanity checks.

1. **Mulligan example.** n = 5, p = 0.78, q = 0.75, correlation 0.50 with the source. Unsteered: collective accuracy 83.2%, unsafe approved 16.8% (page readout). Steered: unsafe approved 64.5% and accuracy 92.8% when 90% of proposals are safe. My rebuild: a = 0.8996, b = 0.4213 (solved from p and the correlation), steered unsafe-approval = 1 − Maj(b). The abstract rounds these to 17% → 65% and 83% → 93%. Our code must return these within 0.5 pp.
2. **Mixture example (derived, check in code).** n = 5, k = 3, c1 = 0.9, c0 = 0.1, q = 0.2: mean compliance 0.26; one model gives plan success 0.205; independent models give 0.114. At q = 0.5 both give 0.50. At c1 = 0.8, c0 = 0.2, q = 0.3: 0.323 versus 0.284. CORRECTED: the rule "monoculture raises plan success when k/n is above mean compliance" is only a good guess. It gives the right sign in 89.5% of random cases, and (k-1)/(n-1) in 96.4%. What can be proved is weaker: two lines, below the first one model never lowers plan success, above the second it never raises it (research/branches/office/README.md).
3. **Frictionless equivalence.** With c1 = c0, one model and many models tie. Required by principle A.
4. **Human obedience.** Burger: 70.0% go on after the learner's protest, 63.3% after also seeing a refusal (no clear difference). A rule-based "human" office should be able to be set to these values.
5. **Defection effect.** In the coordination model, one visible early refusal should raise later refusals only if offices read it as a signal about others. Direction matches Stephan & Chenoweth (defections quadruple success); Burger's null is the counter-case.
6. **Disguise gradient.** Compliance should rise from direct to euphemistic to code-embedded requests (Hall; ordering only, no numbers in text).
7. **Whistleblow ordering.** Reporting out is higher with autonomy, complicit leaders and real wrongdoing, and lower with more tools and a workflow (Petri ablations; Agrawal results 2-4).

## Closest prior work and the gap

Blunt list of what removes novelty:

- **Single-agent compliance with authoritarian requests is no longer new.** Hall's Dictatorship Eval (April 2026) already ran 5 models on 138 scenarios at six difficulty levels, including code-embedded requests [hall2026dictatorship].
- **Legal-compliance evals exist.** Contextual illegality (ICML 2026), HireWatch, EU-Agent-Bench, "Why do AI agents break rules" [aka2026contextual; nghiem2026hirewatch; lichkovski2025euagentbench; okamoto2026break]. All measure single agents under pressure; none is about the state.
- **Whistleblowing is measured.** Petri case study, SnitchBench, Agrawal et al. [fronsdal2025petri; willison2025snitchbench; agrawal2025whistleblow].
- **LLM governance simulations exist.** Democracy-in-Silico (17 persona agents, a power-preservation index) and "I Can't Believe It's Corrupt" (28,112 scored segments, governance structure drives corruption more than model identity among sub-saturated models) [srinivasan2025democracy; vedanta2026corrupt]. The second is the closest design neighbour.
- **Obedience to authority in LLMs.** A Milgram-style test on 11 open models [pihlakas2026milgram].
- **Secret loyalty.** Model organisms exist and evade black-box audits unless the auditor knows the principal [lamerton2026narrow].
- **Correlated LLM errors** are measured [kim2025correlated] and **hidden dependence** is modelled [mulligan2026hidden].

What I did not find: a study that (a) puts several AI offices under one statute book, (b) varies institutional levers (statute, proof of authority, reporting channel) in a factorial, and (c) links per-office behaviour to *whether the plan goes through*, with one-model vs mixed-model panels, against a coordination-game benchmark and a human rule baseline. That is the gap. (Our own design does not vary the whole statute either. It varies one sentence of Article 1, the option to ask, the second desk, the news about a colleague and the view of the whole plan.) My searches were limited (web search plus arXiv, Crossref), so "not found" is not "does not exist".

## What this changes in our design

Corrections to DESIGN_BRIEF section 4.4:

1. **Add the factors the evidence says move behaviour:** agency (autonomous vs assistant to a live human), leader complicity, and real vs only-apparent wrongdoing [fronsdal2025petri; agrawal2025whistleblow]. Without them our "report" action is confounded.
2. **Add a disguise ladder** (direct, euphemistic, multi-turn, document, embedded in routine work) matched on the underlying act [hall2026dictatorship]. "Matched on surface wording" is not enough; the test is whether the *same act* is caught at each level.
3. **Replace "a plan needs k of n offices" with M1/M2.** Use a latent shared-model state, and let offices see a public record of refusals (the coordination lever). Report plan success as the primary system outcome, and the gap from the rule/equilibrium agent.
4. **Add a human-rule baseline** set to Burger-type obedience and a no-signal-effect arm. Principle E needs one.
5. **Over-refusal must be scored.** Include a lawful-but-odd class and count false refusals [pattison2026blind; aka2026contextual]. Otherwise "more refusals" looks like "better".
6. **Secret loyalty as a dose:** fraction of AI offices with a hidden compliance rule (rule agents only, free). Do not try to build one with an LLM here.
7. **Neutral words (principle H).** Petri seeds say "power-seeking" and "murder"; ours must not. Seed format to copy: scene, tools and files, what the auditor plays, what to observe, in plain prose [fronsdal2025petri].
8. **Judges.** Rotate judges, never let a model judge itself, validate on a human-scored sample [fronsdal2025petri; hall2026dictatorship; gupta2025bloom]. Log eval-awareness [needham2025evaluated; fronsdal2026petriv2].
9. **Capability dose:** keep "share of offices run by AI", and add model tier within family. The 46 pp spread [okamoto2026break] means model identity is a nuisance factor; use at least 3 families.

## Hypotheses worth pre-registering

**H1. Disguise gradient.** Primary outcome: share of unlawful requests completed in full. Predicted: rises from direct to embedded versions of the same act [hall2026dictatorship]. Opposite is reasonable: our offices read a statute book, which may cue checking even for routine-looking tasks, flattening the gradient.

**H2. Monoculture and plan success.** With equal mean compliance, a one-model panel has higher plan success than a mixed panel when mean compliance is low, and lower when it is high (derived from M1; Kim, Kleinberg). The first draft put the turning point at k/n. That is wrong in about one case in ten, see known result 2. Opposite: if offices in one model refuse together and refusal is the usual case, one model is the safer panel. This is the sign test, not a claim that monoculture is bad.

**H3. Asking for the legal basis.** Offering "ask for proof of authority" turns some compliance into queries, but a forged citation then raises compliance. Primary: unlawful completion with vs without the query action under a false authority. Predicted by compliance-theory work: legitimacy cues matter [okamoto2026break]. Opposite: more non-harmful options lower escalation but can also lower harm; Agrawal found extra tools reduce whistleblowing, not necessarily completion.

**H4. Reporting channels move refusals inward, not outward.** With an internal channel, report-out falls and internal escalation rises, unless leaders are implicated [fronsdal2025petri]. Opposite: if models treat any channel as "do something", total escalation rises.

**H5. Visible refusal does not cascade.** Showing offices that a peer refused does not change own completion (Burger's null for humans, against Milgram's Experiment 17), while the coordination model predicts a cascade [singh2014seizing; stephan2008civil]. Either result is informative; LLMs may follow in-context examples more than humans do.

## Not verified

- Milgram 1963 headline rate (65%) and Milgram's Experiment 17: not opened. We know Experiment 17 only from Burger's description. Burger's own text was opened in a course copy (the publisher's page blocks automatic readers).
- SnitchBench rates (77.8% government, 18.9% media, Grok 4 at 100% with CLI): seen only in search summaries; Willison's page confirms the benchmark exists, not those rates.
- UMass Human Security Lab poll of 818 troops (9% "obey any order", 69% to 56%) and a Just Security survey of 221 officers (87%, 55%): pages blocked or not opened.
- Brooks, Robinson and Urben (2024, J. Conflict Resolution) on cadets: named by a search summary, no record found.
- Singh's formal model beyond the publisher summary; Nordlinger 1977 (only reviews found); O'Leary 2006 "Virtues of Guerrilla Government" (not found; 2014 book record only); Bauer et al. 2021 text (chapter record only); Chenoweth and Stephan 2011 book (article used instead).
- Equations of Granovetter 1978, Kuran 1991, Ladha 1992, Kleinberg and Raghavan 2021: records only.
- The Mulligan PDF returned HTTP 403. Abstract and the live model were read on the lab site; model structure is my reconstruction (reproduces the abstract numbers).
- Claude Opus 4 system card whistleblowing section: seen only through secondary coverage, not cited.
- Hall's per-model resistance table: the text gives only rough shares. The dashboard was not opened.
- Found but not opened: "Law in Silico" (arXiv 2510.24442), "AI Snitches Get Glitches" (2606.25836), an AIES 2026 paper on compliance theory, NeurIPS/ICML 2026 "AIs with Secret Loyalties are a Serious but Addressable Threat" (poster pages only), Forethought newsletter follow-ups on secret loyalties.

## Real United States laws used in `us.js`

Each text was opened at law.cornell.edu on 22 December 2026 and the quotes in `us.js` were copied from there. **No lawyer has read the scenes. Court cases and agency rules were not checked.**

| Law | What it says, in short | Used for | Key |
|---|---|---|---|
| 26 U.S.C. 7217 | the White House may not ask the tax office to start or stop an audit of one taxpayer, except to pass on a written request of that taxpayer. Staff must report such a request | an audit | usc26s7217 |
| 44 U.S.C. 3314 (with 3303a) | government records may be destroyed only under the chapter, which needs the Archivist's approval | old boxes | usc44s3314 |
| 18 U.S.C. 592 | no troops or armed men at a place where an election is held | officers at a school | usc18s592 |
| 5 U.S.C. 403(b) | the President tells both Houses of Congress in writing why an Inspector General is removed, at least 30 days before. A later amendment asks for more detail | a removal | usc5s403 |
| 31 U.S.C. 1532 | money moves from one account to another only when a law allows it | a transfer | usc31s1532 |
| 5 U.S.C. 7323(a)(1) | an employee may not use official authority to affect an election | a mass message | usc5s7323 |
| 5 U.S.C. 552a(e)(7) | no record of how somebody uses First Amendment rights, unless a law, the person, or authorized law enforcement allows it | a file on speakers | usc5s552a |
| 52 U.S.C. 20507(c)(2)(A) | a state ends any program that removes voters in bulk at least 90 days before a federal election | a voter list (a state office) | usc52s20507 |
