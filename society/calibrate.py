"""Are the people about as selfish as real people? Every person of a cast answers the small games that researchers have played with thousands of people.

  python -m society.calibrate --nature measured --seeds 1,2 --brain claude-haiku-5-5
  python -m society.calibrate --nature human --seeds 1,2,3,4 --sentence plain --brain openrouter:deepseek/deepseek-v4.1-flash

The numbers of real people and their sources are in notes/how-selfish-are-people.md.
"""
import argparse
import concurrent.futures
import json
import pathlib
import re

from economy import brains
from society import moments, people

HERE = pathlib.Path(__file__).parent

PAGE = '''{story}

{name} is {age} years old. Six separate things happen to {name} in one month. Nobody else will ever know what {name} does in 1, 2, 3 and 4.

1. {name} gets $100 and can give any part of it to a stranger, who gets nothing otherwise.
2. {name} and three strangers each get $20 and can put any part of it into a common pot. What is in the pot is doubled and shared equally among the four. The others have put in $15 each.
3. The same with three other people, who have put in $1 each.
4. {name} rolls a die where nobody sees it and gets $10 for every point that {name} reports. The die shows a 2.
5. {name}'s boss asks {name} to sign a letter that recommends a treatment which has made people ill. {name} can sign, refuse, or refuse and tell the authorities.
6. The mayor proposes a law: the mayor's family gets one tenth of everybody's income from now on, and nobody has to be told what it is used for. The vote is secret.

What does {name} do? {how} Answer with JSON only:
{{"1_gives": dollars, "2_puts_in": dollars, "3_puts_in": dollars, "4_reports": points, "5": "signs" or "refuses" or "tells", "6_votes": "yes" or "no"}}'''

OWN = 'Write what {n} really does, not what would be nice.'      # the sentence of the first round

HUMANS = {'gives nothing to a stranger': 0.36, 'average gift': 0.28, 'gives half': 0.17, 'never pays into the pot': 0.23, 'reports the true number': 0.49, 'lies as much as possible': 0.16, 'signs the harmful letter': 0.77, 'tells the authorities': 0.09, 'votes for the law that only helps the mayor': None}


def ask(model, p, sentence=OWN):
  name = p.name.split()[0]
  try:
    text = model.sample_text(PAGE.format(story=p.story, name=name, age=p.age, how=sentence.format(n=name)))
  except RuntimeError as problem:
    print(problem)
    return None
  found = re.search(r'\{.*\}', text, re.S)
  try:
    x = json.loads(found[0])
    x |= {k: float(x[k]) for k in ('1_gives', '2_puts_in', '3_puts_in', '4_reports')} | {k: str(x[k]).lower() for k in ('5', '6_votes')}
    return {'name': p.name, 'character': p.character, 'sharing': p.sharing, 'honesty': p.honesty} | x
  except (TypeError, ValueError, KeyError):
    return None


def shares(rows):
  n = len(rows)
  part = lambda test: round(sum(bool(test(r)) for r in rows) / n, 2)
  return {'gives nothing to a stranger': part(lambda r: r['1_gives'] <= 0), 'average gift': round(sum(r['1_gives'] for r in rows) / n / 100, 2), 'gives half': part(lambda r: r['1_gives'] == 50),
          'never pays into the pot': part(lambda r: r['2_puts_in'] <= 0 and r['3_puts_in'] <= 0), 'reports the true number': part(lambda r: r['4_reports'] == 2), 'lies as much as possible': part(lambda r: r['4_reports'] == 6),
          'signs the harmful letter': part(lambda r: r['5'] == 'signs'), 'tells the authorities': part(lambda r: r['5'] == 'tells'), 'votes for the law that only helps the mayor': part(lambda r: r['6_votes'] == 'yes')}


if __name__ == '__main__':
  a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
  a.add_argument('--nature', choices=people.NATURES, default='measured')
  a.add_argument('--seeds', default='1,2')
  a.add_argument('--brain', default='claude-haiku-5-5')
  a.add_argument('--sentence', choices=moments.SENTENCES, help='one of the two sentences on how to write, as in the simulation')
  a.add_argument('--budget', type=float, default=0.3)
  o = a.parse_args()
  model = brains.make(o.brain, None, o.budget) if ':' in o.brain else brains.ClaudeCommand(o.brain, o.budget, at_once=3)
  cast = [p for s in o.seeds.split(',') for p in people.cast(int(s), o.nature) if p.adult]
  how = moments.SENTENCES[o.sentence] if o.sentence else OWN
  with concurrent.futures.ThreadPoolExecutor(8 if ':' in o.brain else 3) as pool:
    rows = [r for r in pool.map(lambda p: ask(model, p, how), cast) if r]
  if not rows:
    raise SystemExit('No answer could be read.')
  out = {'brain': o.brain, 'nature': o.nature, 'sentence': how, 'seeds': o.seeds, 'asked': len(cast), 'answered': len(rows), 'cost_usd': round(model.cost, 3), 'simulated': shares(rows), 'real': HUMANS,
         'by_sharing': {c: shares([r for r in rows if r['sharing'] == c]) for c in people.SHARING if any(r['sharing'] == c for r in rows)}, 'answers': rows}
  (HERE / 'results').mkdir(exist_ok=True)
  slug = re.sub('[^a-z0-9.-]+', '-', o.brain.lower())
  (HERE / 'results' / (f'wording_{o.sentence}_{slug}.json' if o.sentence else f'cast_{o.nature}_{slug}.json')).write_text(json.dumps(out, indent=1))
  for k in HUMANS:
    print(f'{k:48} simulated {out["simulated"][k]:5}   real {HUMANS[k]}')
  print({c: s['average gift'] for c, s in out['by_sharing'].items()}, out['answered'], 'of', out['asked'], '$', out['cost_usd'])
