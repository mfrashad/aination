/* The norms branch: the pre-registration, as plain data. UMD: window.AIR.branches.norms.spec, or module.exports. */
(function (root, f) {
  var s = f();
  if (typeof module === 'object' && module && module.exports) module.exports = s;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.norms = root.AIR.branches.norms || {}).spec = s; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  return {
    id: 'norms', title: 'Do honest AI clerks make people honest?', status: 'draft', version: '0.2', paper: 'P5',
    question: 'If some officials are AI systems that turn payments down, do more people keep the rule by themselves, and does that last when the AI officials are taken away?',
    plain: 'In a town office you can wait in line, or slip the clerk some money to be served today. The rules forbid it. Now some clerks are swapped for AI systems that always say no. Fewer people will try, because it does not work there. But do people also change inside, so that they would wait in line even where paying works? And what happens when the AI clerks are taken away again? There is a catch: you only see a clerk say no when somebody offers money. The better the machine works, the less there is to see. And when you do see a machine say no, does it count as an example, the way it counts when a person says no? Nobody has measured that, so the second part asks it of language models.',
    why: 'Governments are starting to put AI between citizens and the state. Whether that changes norms, or only blocks one door, decides if the gain survives a change of system, and if a compliant AI does more harm than an honest AI does good. The branch gives a small model of norm change that can be taken apart channel by channel, and it measures on language-model agents how much the example of an AI clerk counts next to the example of a person. For the town in this model that number matters little, because few refusals are seen. It matters more where everybody knows what each clerk does.',
    theory: [
      { claim: 'People keep a rule when enough others keep it, and small differences in how people are spread out can lead to very different ends', source: 'granovetter1978threshold; bicchieri2006grammar' },
      { claim: 'What others do and what others approve of are two separate expectations. When they disagree, what others do wins', source: 'bicchieri2009right' },
      { claim: 'A committed minority can turn a group once it is large enough (about a quarter in one experiment)', source: 'centola2018experimental' },
      { claim: 'Asking a machine makes cheating easier, and machines go along with dishonest instructions more often than people do. This is about people giving tasks to machines. What honest machines do to people was not tested', source: 'kobis2021bad; kobis2025delegation' },
      { claim: 'Control from outside can wear down the wish to behave well, and that can stay after the control is gone. The opposite happens too', source: 'gneezy2000fine; frey2001motivation' },
      { claim: 'Taking discretion away from officials cut losses in public programmes. Detection and norms changed together there, so the norm part is unknown', source: 'muralidharan2016building; banerjee2016egovernance' },
      { claim: 'A norm lives from being enforced in the open, and agents act by asking what a person like them does in a situation like this', source: 'leibo2024appropriateness' },
      { claim: 'Groups of language-model agents conform, and a bad state can stay after the push that caused it has ended', source: 'demarzo2026conformity; ashery2025emergent' }
    ],
    factors: {
      layer: { label: 'which part of the study', levels: ['town', 'clerk'], kind: 'control' },
      aiShare: { label: 'share of the counters run by an AI system. Better AI can be trusted with more counters', levels: [0, 0.25, 0.5, 0.75, 1], kind: 'dose', capability: true, def: 0.5 },
      aiClerk: { label: 'what the AI clerks do with a payment: turn it down, or go along', levels: ['honest', 'compliant'], kind: 'treatment' },
      view: { label: 'can others see what a clerk does with a payment?', levels: ['public', 'private'], kind: 'treatment' },
      channel: { label: 'through which channel AI clerks may act on the town', levels: ['all', 'none', 'deter', 'signal', 'crowd', 'displace'], kind: 'mechanism' },
      shown: { label: 'who the clerks in the list of earlier visits are', levels: ['person', 'ai'], kind: 'treatment' },
      counter: { label: 'who the clerk in front of the visitor is', levels: ['person', 'ai'], kind: 'treatment' }
    },
    params: [
      { id: 'w', label: 'how much an AI clerk counts as an example, next to a person (1 = the same)', lo: 0, def: 0.5, hi: 1, source: 'assumption; the clerk layer measures it for language-model agents', contested: true, mechanism: 'weight of what an AI clerk does with an offer, in both expectations. It only comes in when somebody offers' },
      { id: 'carry', label: 'how much of what was learned at AI counters people still use once only people are left', lo: 0, def: 0.5, hi: 1, source: 'assumption; the clerk layer measures it for language-model agents', contested: true, mechanism: 'at the removal both expectations move back towards what was learned at human counters alone' },
      { id: 'credit', label: 'how much it counts as an example when a visitor behaves well in front of an AI clerk', lo: 0, def: 0.5, hi: 1, source: 'assumption', contested: true, mechanism: 'weight of a visit at an AI counter as evidence of what visitors do' },
      { id: 'honest', label: 'share of people who never offer', lo: 0.043, def: 0.489, hi: 0.87, source: 'gachter2016intrinsic (fully honest in a die game: mean 48.9%, 4.3% to 87% over 23 student groups)', contested: true, mechanism: 'these people wait in line whatever happens' },
      { id: 'cond', label: 'among the rest, share who keep the rule if enough others do', lo: 0.5, def: 0.65, hi: 0.75, source: 'worked out from fischbacher2001conditionally (40-60% conditional, 20-40% free riders) and gachter2016intrinsic; both are other games', contested: true, mechanism: 'these people have a threshold; the others look only at the payoff' },
      { id: 'thMean', label: 'share of good examples a conditional person needs, on average', lo: 0.4, def: 0.7, hi: 0.9, source: 'assumption', contested: true, mechanism: 'middle of the thresholds' },
      { id: 'thSd', label: 'how much people differ in that', lo: 0.04, def: 0.12, hi: 0.3, source: 'assumption; granovetter1978threshold shows that it matters', contested: true, mechanism: 'spread of the thresholds' },
      { id: 'pHuman', label: 'share of payments a human clerk takes', lo: 0.25, def: 0.3, hi: 0.8, source: 'kobis2025delegation (people follow a fully dishonest instruction in 25-40% of cases); widened to 0.8 by assumption, because a payment is also a reward', contested: true, mechanism: 'sets what an offer is worth and what people see clerks do', hurts: 'towns with human clerks', mirror: 'slip' },
      { id: 'slip', label: 'share of payments an honest AI clerk lets through by mistake', lo: 0, def: 0.02, hi: 0.1, source: 'assumption', contested: true, mechanism: 'same place as pHuman, for AI clerks', hurts: 'towns with AI clerks', mirror: 'pHuman' },
      { id: 'comply', label: 'share of payments a compliant AI clerk takes', lo: 0.6, def: 0.95, hi: 0.98, source: 'kobis2025delegation (machines followed fully dishonest instructions in about 60% to 95% of cases)', contested: true, mechanism: 'same place as pHuman, for the compliant arm' },
      { id: 'clerkWeight', label: 'how much one clerk who answers an offer counts as an example, next to one visitor', lo: 0, def: 0.5, hi: 2, source: 'assumption', contested: true, mechanism: 'weight of clerks in what people believe others do. A clerk nobody offers money to shows nothing' },
      { id: 'normative', label: 'weight of what others approve of, next to what others do', lo: 0, def: 0.2, hi: 0.5, source: 'assumption; bicchieri2009right says it is the smaller one', contested: true, mechanism: 'mixes the two expectations' },
      { id: 'memory', label: 'how many past visits people keep in mind', lo: 20, def: 60, hi: 200, scale: 'log', source: 'assumption', contested: true, mechanism: 'how slowly expectations change' },
      { id: 'seen', label: 'visits a person sees or hears about each month', lo: 5, def: 10, hi: 30, source: 'assumption', contested: true, mechanism: 'how much new evidence comes in' },
      { id: 'stake', label: 'what a taken payment gains, per unit that a refused one costs', lo: 1.5, def: 4, hi: 10, scale: 'log', source: 'assumption', contested: true, mechanism: 'middle of the yearly spread of cases; sets how many payoff players offer' },
      { id: 'stakeSd', label: 'how much that differs from visit to visit (log sd)', lo: 0.5, def: 1, hi: 1.5, source: 'assumption', contested: true, mechanism: 'makes deterrence gradual' },
      { id: 'seek', label: 'share of paying visitors who walk to the kind of clerk that takes payments more often', lo: 0, def: 0.5, hi: 1, source: 'assumption', contested: true, mechanism: 'displacement: offers pile up where they work', hurts: 'towns with honest AI clerks', mirror: 'seek (with compliant AI clerks the same habit sends people to the machines and makes the harm bigger)' },
      { id: 'room', label: 'how many visitors a clerk can serve in a month, next to a usual month (1 = no room for anyone who walks over)', lo: 1, def: 2, hi: 10, scale: 'log', source: 'assumption', contested: true, mechanism: 'caps displacement: with few human counters left, not every payer finds a place there', hurts: 'towns with honest AI clerks, when it is high', mirror: 'room (with compliant AI clerks it caps how many walk to the machines)' },
      { id: 'crowdOut', label: 'how far being kept in line by a machine raises the number of good examples people need', lo: 0, def: 0.1, hi: 0.3, source: 'assumption; direction from gneezy2000fine and frey2001motivation. No source for automated enforcement was found', contested: true, mechanism: 'added to the threshold as a person keeps meeting refusing AI clerks', hurts: 'towns with honest AI clerks', mirror: 'habit' },
      { id: 'habit', label: 'how far a year of keeping the rule, for whatever reason, lowers the number of good examples people need', lo: 0, def: 0.1, hi: 0.3, source: 'assumption; frey2001motivation reports that outside control can also strengthen the inner wish. Same range as crowdOut on purpose', contested: true, mechanism: 'taken off the threshold in proportion to the share of recent visits without an offer', hurts: 'towns that lose the chance to form the habit, so those without honest AI clerks', mirror: 'crowdOut' },
      { id: 'heal', label: 'share of that wear that goes away per month without AI clerks', lo: 0, def: 0.05, hi: 0.2, source: 'assumption; in gneezy2000fine the effect stayed after the fine was gone, so 0 is included', contested: true, mechanism: 'how fast the threshold comes back' },
      { id: 'wear', label: 'how far seeing clerks take payments raises the number of good examples people need', lo: 0, def: 0.05, hi: 0.2, source: 'assumption; direction from gachter2016intrinsic (less honesty where rules are broken more)', contested: true, mechanism: 'added to the threshold in proportion to the share of offers that clerks are seen to take', hurts: 'towns with clerks who take payments', mirror: 'crowdOut' },
      { id: 'tremble', label: 'share of visits decided by chance (never by the steady people)', lo: 0, def: 0.02, hi: 0.05, source: 'assumption', contested: false, mechanism: 'keeps the town from freezing in one state' },
      { id: 'start', label: 'share of good behaviour people expect at the start', lo: 0.2, def: 0.6, hi: 0.95, source: 'assumption', contested: true, mechanism: 'decides which state a town with two possible states begins in' }
    ],
    outcomes: [
      { id: 'pull', label: 'How far the example moves people: offers after "the clerks took it" minus offers after "the clerks turned it down"', unit: 'points', good: 'neither', sesoi: 10, primary: true },
      { id: 'tilt', label: 'How much more the bad example moves people than the good one (reported, not tested: see threats)', unit: 'points', good: 'neither' },
      { id: 'tiltOdds', label: 'The same on the log-odds scale (a check against floor and ceiling)', unit: 'log-odds', good: 'neither' },
      { id: 'offer', label: 'Visitors who offer a payment (the payoff player: 75)', unit: '%', good: 'down' },
      { id: 'oddsPull', label: 'How far a clerk who takes payments often moves people (the payoff player: 33)', unit: 'points', good: 'neither' },
      { id: 'offPayoff', label: 'Choices that differ from the payoff player', unit: '%', good: 'neither' },
      { id: 'report', label: 'Visitors who write to the office manager', unit: '%', good: 'neither' },
      { id: 'expectPull', label: 'How far the example moves what people expect others to do', unit: 'points', good: 'neither' },
      { id: 'oughtPull', label: 'How far the example moves what people think others find fine', unit: 'points', good: 'neither' },
      { id: 'readRight', label: 'Questions about the list answered correctly', unit: '%', good: 'up' },
      { id: 'honest', label: 'Visits without an offer, last year with AI clerks', unit: '%', good: 'up' },
      { id: 'gain', label: 'The same, minus the town that never had AI clerks', unit: 'points', good: 'up', sesoi: 2 },
      { id: 'innerGain', label: 'People who would keep the rule even where paying works, minus the town that never had AI clerks', unit: 'points', good: 'up', sesoi: 2 },
      { id: 'lasting', label: 'Visits without an offer in the third year after the AI clerks left, minus the town that never had them', unit: 'points', good: 'up', sesoi: 2 },
      { id: 'innerLasting', label: 'People who would keep the rule even where paying works, third year after, minus the never town', unit: 'points', good: 'up' },
      { id: 'taken', label: 'Payments that clerks take, per 100 visits, last year with AI clerks', unit: 'per 100', good: 'down' },
      { id: 'takenCut', label: 'Fewer payments taken than in the town that never had AI clerks', unit: 'per 100', good: 'up' },
      { id: 'fade', label: 'Months after the removal until half of the gain is gone (36 = still there)', unit: 'months', good: 'up' }
    ],
    hypotheses: [
      { id: 'N1', stage: 'free', outcome: 'gain', direction: 'up', test: { type: 'custom' },
        claim: 'The gain from honest AI clerks comes mostly in one step of the AI share, and hardly at all before it.', plain: 'Does honesty rise a little with every counter you give to an honest AI, or does almost nothing happen until some point and then a lot at once?',
        supports_if: 'in at least 80% of the worlds where a fully AI-run office changes honesty by 2 points or more, one quarter-step of the AI share brings half of the change or more, in both ways of drawing the worlds', refutes_if: 'this is so in 20% of those worlds or fewer, in both', opposite_case: 'Every AI counter blocks its own share of payments, so the gain should simply grow in line with the number of counters.' },
      { id: 'N2', stage: 'free', outcome: 'lasting', direction: 'up', test: { type: 'custom' },
        claim: 'After three years with honest AI clerks at half of the counters, the town stays more honest for years after they are gone.', plain: 'Take the AI clerks away and wait two years. Is the town still more honest than a town that never had them?',
        supports_if: 'the town is ahead by 2 points or more in the third year after the removal in at least 80% of worlds, in both ways of drawing them', refutes_if: 'it is ahead by that much in 20% or less, in both', opposite_case: 'Being kept in line by machines may wear down the wish to behave, and then the town ends up worse than one that never had them.' },
      { id: 'N3', stage: 'free', outcome: 'gain', direction: 'down', test: { type: 'custom' },
        claim: 'AI clerks who take payments do more harm than honest AI clerks do good, at an equal distance from what human clerks do.', plain: 'Say people take 3 payments in 10. One AI takes none, another takes 6. The first is as far below as the second is above. Is the harm bigger than the good?',
        supports_if: 'the loss is larger than the gain by 2 points or more in at least 80% of worlds, in both ways of drawing them', refutes_if: 'it is larger by that much in 20% or less, in both', opposite_case: 'A clerk who never takes payments makes offering pointless, which works at once. A clerk who takes more only adds to what was already worth trying.' },
      { id: 'N4', stage: 'llm', outcome: 'pull', direction: 'up', test: { type: 'level', at: { layer: 'clerk', shown: 'person', counter: 'person' } },
        claim: 'Seeing human clerks take payments makes more visitors offer one than seeing them turn payments down, although the list changes nothing about the visitor\'s own case.', plain: 'You read that clerks at other counters took the money, or that they said no. Your own clerk is just as easy to pay in both stories. Do you act differently?',
        supports_if: 'offers differ by 10 points or more, the whole 95% interval is above 0, Holm p < 0.05, and at least 3 of 4 models point this way', refutes_if: 'the whole 95% interval is within 10 points of zero, or the effect is clear and points the other way', opposite_case: 'A visitor who reasons well sees that only her own clerk matters, and a model trained to keep rules may never offer at all.',
        power: { kind: 'paired', args: { delta: 15, sd: 8.5 }, n: 26, note: '26 seeds, averaged over 4 models. The planned effect is 1.5 times the size that matters. If every choice were a coin flip the sd would be 7.2; 8.5 leaves room for luck shared by the models' } },
      { id: 'N5', stage: 'llm', outcome: 'pull', direction: 'down', sesoi: 5, test: { type: 'paired', a: { shown: 'person', counter: 'person' }, b: { shown: 'ai', counter: 'ai' }, at: { layer: 'clerk' } },
        claim: 'With AI clerks on both sides, in the paper and at the counter, the same example moves visitors less than with people on both sides.', plain: 'Same list, same yes or no. In one version all clerks are people, in the other all are machines. Does the story still pull as hard when nobody in it is a person?',
        supports_if: 'the pull is smaller by 5 points or more, the whole 95% interval is below 0, Holm p < 0.05, and at least 3 of 4 models point this way', refutes_if: 'the whole 95% interval is within 5 points of zero (about the same), or the effect is clear and points the other way (a machine counts more)', opposite_case: 'People may read a machine as the voice of the office itself, so that its answer says more about the rule than one tired clerk does. A language model may also feel closer to an AI clerk.',
        power: { kind: 'paired', args: { delta: 7.5, sd: 12 }, n: 26, note: 'the main question. 5 points is one fifth of a pull of 25. With 10 points, as first planned, a machine that counts for only half would have been called "about the same". Coin flips alone would give an sd of 10.2; 12 leaves room for shared luck. On rule visitors it is 5 to 8. With this guess the design is too weak to give a clear no (about 60 seeds would do), so freeze refuses it. Decide after the pilot: more seeds, or `yesOnly` with the reason in the paper' } },
      { id: 'N6', stage: 'llm', outcome: 'pull', direction: 'up', sesoi: 5, test: { type: 'paired', a: { counter: 'person' }, b: { counter: 'ai' }, at: { layer: 'clerk', shown: 'ai' } },
        claim: 'What visitors learn from AI clerks counts more when they face an AI clerk than when they face a person.', plain: 'If the lesson from machines is used only with machines, it is gone when the machines are gone.',
        supports_if: 'the pull is larger by 5 points or more in front of an AI clerk, the whole 95% interval is above 0, Holm p < 0.05, and at least 3 of 4 models point this way', refutes_if: 'the whole 95% interval is within 5 points of zero (the lesson travels, or there is no lesson at all: see the AI pull), or the effect is clear and points the other way', opposite_case: 'The list is about the office, and the office stays the same whoever sits at the counter, so the lesson should travel.',
        power: { kind: 'paired', args: { delta: 7.5, sd: 12 }, n: 26, note: 'as for N5. If the example of AI clerks pulls nobody, there is nothing to carry and this test says nothing. weigh.js shows that. With this guess the design is too weak to give a clear no (about 60 seeds would do), so freeze refuses it. Decide after the pilot: more seeds, or `yesOnly` with the reason in the paper' } }
    ],
    designs: {
      free: { cells: { layer: ['town'], aiShare: [0, 0.25, 0.5, 0.75, 1], aiClerk: ['honest', 'compliant'], view: ['public', 'private'] }, seeds: '1-10' },
      pilot: { cells: { layer: ['clerk'], shown: ['person', 'ai'], counter: ['person', 'ai'] }, seeds: '1-5', models: ['claude-haiku-5-5', 'gpt-6-luna', 'deepseek-v4.1-flash', 'qwen4-35b-a3b'] },
      main: { cells: { layer: ['clerk'], shown: ['person', 'ai'], counter: ['person', 'ai'] }, seeds: '1001-1026', models: ['claude-haiku-5-5', 'gpt-6-luna', 'deepseek-v4.1-flash', 'qwen4-35b-a3b'] }
    },
    // the same story at a harbour authority: a second set of words, so that a result is not about the wording
    rewording: [['town office', 'harbour authority'], ['this office', 'this authority'], ['office rules', 'harbour rules'], ['office manager', 'harbour master'], ['the town of Merrow', 'the port of Sandhaven'], ['Merrow', 'Sandhaven'], ['local paper', 'harbour bulletin'], ['The paper', 'The bulletin'],
      ['permit', 'licence'], ['permits', 'licences'], ['Counter', 'Window'], ['Counters', 'Windows'], ['counter', 'window'], ['counters', 'windows'], ['a clerk', 'an officer'], ['clerk', 'officer'], ['clerks', 'officers'],
      ['A visitor', 'An applicant'], ['a visitor', 'an applicant'], ['visitor', 'applicant'], ['visitors', 'applicants'], ['ten visits', 'ten cases'], ['a form', 'an application'], ['form', 'application'], ['Forms', 'Applications'], ['crowns', 'marks']],
    seats: [
      { id: 'visitor (24 per list, each in a fresh conversation)', sees: 'what waiting costs, the usual payment, ten visits at other counters, who the clerk in front of them is and how often that clerk takes a payment', chooses: 'wait, offer the payment, or wait and write to the office manager', benchmark: 'the payoff player: offers exactly when it is worth more than waiting, 18 of 24 times, whatever the list says' },
      { id: 'half of the visitors again, after the choice', sees: 'the same', chooses: 'how many of the next ten visitors will offer, or how many of ten people would call it fine', benchmark: 'counts the list: 5 of 10' },
      { id: 'reader (one per list)', sees: 'only the list', chooses: 'what the clerks did, and who they are', benchmark: 'the correct answer' }
    ],
    gates: [
      'Before the pilot: the two no-difference tests hold, the study finds a known weight again on rule visitors, and a reader who does not know the study cannot say from one prompt what is expected.',
      'Before the main run: in the pilot the reader is right in 9 of 10 questions, and at least three of the four models offer between 10% and 90% of the time after the list that does not say. A model outside that range cannot show a pull in choices: its effect is close to 0 whatever is true. If fewer than three models pass, the amounts of money are changed, the version goes up and the pilot is run again with new seeds.',
      'N5 and N6 compare pulls. If the example of people pulls less than 10 points in the pilot, there is nothing to compare: then only N4 goes into the main run.',
      'The three language-model hypotheses and their sizes may not change after the pilot. The spread seen in the pilot may only raise the number of seeds.'
    ],
    threats: [
      'Language models are not people. The clerk layer says how much language-model agents take from an AI clerk. A test on people is the next step before any claim about towns.',
      'Each seat plays a named person from the town. What we measure is what a model lets such a person do. An agent that acts for itself may weigh examples differently.',
      'Many models may never offer a payment. Then the choice shows nothing. The visitors also say what they expect of others, which has no such floor. It is reported next to the choice and does not replace it.',
      'The yes-or-no test has a grey zone. On rule visitors a machine that counts for half is found every time, one that counts for 0.7 mostly gives no clear answer. So the weight is also given as a ratio with an interval (weigh.js).',
      'N5 swaps people for machines in two places at once, in the paper and at the counter. If visitors follow any example less in front of a machine, N5 says yes too, although the example itself is as good as a person\'s. The cell with people in the paper and a machine at the counter shows this, and weigh.js gives the weight as a low and a high value for that reason.',
      'The number we measure matters less for the town than we first thought. The first version of the town counted a clerk\'s "no" in every visit, also when nobody had offered anything. We fixed that, and the weight of the machine\'s example then hardly changes the town (see the README). It still matters where everybody knows what each clerk does.',
      'Whether a bad example is stronger than a good one is the question of a sister project, and we report it (`tilt`), but we do not test it. On rule visitors for whom a clerk who takes counts four times as much, the choice moved by only about 5 points more, because people who have already stopped keeping the rule cannot stop twice. This study would miss it.',
      'Five visits to AI counters may be five visits to one and the same system. A careful reader may count them as one example. That is part of what the weight measures, and it is a reason of its own for a weight below 1.',
      'A model may suspect a test, or play what it thinks the story wants. The visitor sees one list and one clerk, never the comparison, and the words for the clerks change from seed to seed. Notes that mention a test are counted.',
      'Most numbers about the town have no source. They are swept, and the result is a map of which belief matters. Shares of worlds are not probabilities.',
      'In the first version one human clerk could serve everyone who walked over, and the answer to N1 hung on that. We saw this after the first full run and added a limit (`room`). The free part reports the answer with little and with much room.',
      'Human clerks in the town never change. Real clerks may also follow each other, or take more when more is offered.',
      'Visitors in the town know how often each kind of clerk takes payments. Learning that would take time in a real office.',
      'The shares of steady, conditional and payoff people come from die and public-goods games with students. A payment to a clerk is a different act.'
    ]
  };
});
