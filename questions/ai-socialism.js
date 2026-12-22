/* The main question. Critics give three reasons why socialism fails. AI might have an answer to each of them, so we add those answers one at a time,
 * in both systems. Compare step by step, never the best version of one system with the worst version of the other. */
'use strict';
const STEPS = [
  { id: 'real', name: 'No AI', plain: 'A selfish mayor who only knows what gets reported, and people who look after themselves first.', set: { ruler: 'greedy', people: 'ordinary', sight: 'reports', robots: 'none' } },
  { id: 'kind', from: 'real', name: '+ a benevolent AI mayor', plain: 'The mayor now cares about everyone equally.', set: { ruler: 'kind', people: 'ordinary', sight: 'reports', robots: 'none' } },
  { id: 'sees', from: 'kind', name: '+ an all-knowing AI', plain: 'The AI also knows what everyone is good at, how hard they work and what they need.', set: { ruler: 'kind', people: 'ordinary', sight: 'everything', robots: 'none' } },
  { id: 'robots', from: 'sees', name: '+ robots', plain: 'Robots can do the work of all eight workers.', set: { ruler: 'kind', people: 'ordinary', sight: 'everything', robots: 'most' } },
  { id: 'ideal', from: 'sees', name: 'selfless people instead of robots', plain: 'There are no robots, but everyone in the village cares about everyone else equally.', set: { ruler: 'kind', people: 'kind', sight: 'everything', robots: 'none' } }
];
const SYS = [{ id: 'market', name: 'Free market' }, { id: 'plan', name: 'Socialism' }];
module.exports = {
  id: 'ai-socialism', world: 'village', title: 'Can a benevolent AI make socialism work?',
  ask: 'If a benevolent AI replaces the ruler, knows what everyone needs, and has robots to do the work, are people better off under socialism than in a free market?',
  why: 'Critics say that socialism fails because rulers become corrupt, nobody knows enough to plan an economy, and people stop working. AI might have an answer to each of those. We add the answers one at a time, and give the same AI to the free market as well.',
  steps: STEPS, systems: SYS, seasons: 16, needs: ['human-check', 'history-check', 'power'],
  versions: [].concat(...STEPS.map(s => SYS.map(y => ({ id: y.id + '-' + s.id, name: y.name + ': ' + s.name, cell: { system: y.id, step: s.id }, set: Object.assign({ system: y.id }, s.set) })))),
  outcomes: [
    { id: 'life', name: 'Wellbeing', plain: 'the village average, from 0 to 100', sesoi: 5, range: [0, 100] },
    { id: 'pie', name: 'The pie', plain: 'all the food and clothes produced, per person (for a country, this would be GDP)', sesoi: 0.3, range: [0, 12] },
    { id: 'worst', name: 'The worst-off', plain: 'the average wellbeing of the three worst-off people', sesoi: 5, range: [0, 100] },
    { id: 'gap', name: 'The gap', plain: 'the average wellbeing of the three best-off people minus that of the three worst-off', sesoi: 5, range: [0, 100] },
    { id: 'effort', name: 'Effort', plain: 'how hard people with a job work: 0.6 is taking it easy, 1 is normal, 1.4 is working hard', sesoi: 0.1, range: [0.6, 1.4] },
    { id: 'taken', name: 'Taken by the mayor', plain: 'the percentage of the taxes or the storehouse that goes into the mayor\'s own pocket', sesoi: 5, range: [0, 30] }
  ],
  guesses: [
    { id: 'ai-makes-it-work', plain: 'With a benevolent, all-knowing AI and robots, people are better off under socialism than in the free market.', why: 'By then, AI has dealt with the corrupt ruler, the missing information and the motivation, so not much is left to hold socialism back.', outcome: 'life', test: { type: 'paired', at: { step: 'robots' }, a: { system: 'market' }, b: { system: 'plan' } }, direction: 'up', yes: 'In this village, AI changes the answer to a very old argument. It also means that everything depends on the AI staying benevolent.', no: 'Even with everything that AI has to offer, socialism does no better than the free market, so its problems go deeper than these three.' },
    { id: 'ruler-breaks-it', argument: 1, plain: 'Without AI, with a selfish mayor, people are worse off under socialism than in the free market.', why: 'Under socialism everything passes through the mayor\'s hands, so there is more to steal.', outcome: 'life', test: { type: 'paired', at: { step: 'real' }, a: { system: 'plan' }, b: { system: 'market' } }, direction: 'up', yes: 'The first argument against socialism holds up, at least in this village.', no: 'A selfish mayor does about the same amount of damage in both systems, or the villagers find a way around it.' },
    { id: 'ruler-fixes-it', argument: 1, plain: 'Switching to a benevolent AI mayor helps socialism more than it helps the free market.', why: 'If the mayor was the main problem, then replacing the mayor should fix most of it.', outcome: 'life', test: { type: 'interaction', a: { step: 'real' }, b: { step: 'kind' }, over: { system: ['market', 'plan'] } }, direction: 'up', yes: 'Who is in charge matters more under socialism. That makes a benevolent AI more useful there, and a bad one more dangerous.', no: 'The mayor was not what was holding socialism back.' },
    { id: 'seeing-helps', argument: 2, plain: 'An all-knowing AI helps socialism more than it helps the free market.', why: 'A market gets most of its information from prices. A planned economy has to get it from somewhere else.', outcome: 'life', test: { type: 'interaction', a: { step: 'kind' }, b: { step: 'sees' }, over: { system: ['market', 'plan'] } }, direction: 'up', yes: 'An AI can do some of the work that prices normally do.', no: 'Either information was not the problem, or having it does not help.' },
    { id: 'smaller-pie', argument: 3, plain: 'Before the robots arrive, socialism still produces less than the free market, even with a benevolent, all-knowing AI.', why: 'When everything is shared, working harder gets you very little extra.', outcome: 'pie', test: { type: 'paired', at: { step: 'sees' }, a: { system: 'plan' }, b: { system: 'market' } }, direction: 'up', yes: 'A benevolent AI can fix the ruler, but it cannot fix the motivation. That part takes robots.', no: 'People worked hard anyway, or the AI found a way to reward them for it.' },
    { id: 'ideal-is-equal', argument: 0, plain: 'With selfless people instead of robots, people are about equally well off in both systems.', why: 'If everyone cares about everyone else, it should not matter much who owns the farm. The philosopher G. A. Cohen would expect socialism to win here, and Jason Brennan the free market.', outcome: 'life', test: { type: 'paired', at: { step: 'ideal' }, a: { system: 'plan' }, b: { system: 'market' } }, direction: 'none', yes: 'The debate is really about people and rulers, and much less about who owns the farm.', no: 'One system is better even when everyone behaves perfectly, and we need to find out why.' }
  ],
  pilot: [1], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
