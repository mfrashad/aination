"""What happened in real countries, and whether the simulated ones do the same.

The list was fixed on 25 December 2026, before the first full run with AI people. The numbers and their sources are in notes/reality-*.md.
Some facts agree with what we expected and some speak against it, so that a country can't pass by only being gloomy.

Four of them are predictions and not checks (`scored=False`). Both countries start here with free elections and a free newspaper, and no real country has started like that and owned every firm.
History can say what happened under state ownership, but not what a free country would have done with it. Reports are a prediction too, because the form asks managers what they report.

  python -m society.facts baseline        compares the runs in society/runs/baseline
"""
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).parent


def mean(values):
  values = [v for v in values if v is not None]
  return sum(values) / len(values) if values else None


def late(run, key):
  """The average of the last three terms."""
  return mean([h[key] for h in run['history'][-3:]])


def grown(run):
  h = run['history']
  return mean([x['output'] for x in h[-3:]]) / max(1e-9, mean([x['output'] for x in h[:2]]))


FACTS = []


def fact(id, country, plain, real, source, expected, show, scored=True):
  """`expected` says whether the fact agrees with what we expected before we started. The function gives a number and whether it fits."""
  def wrap(f):
    FACTS.append({'id': id, 'country': country, 'plain': plain, 'real': real, 'source': source, 'expected': expected, 'show': show, 'scored': scored, 'holds': f})
    return f
  return wrap


LEXICAL = 'https://ourworldindata.org/grapher/political-regime-lexical'
MILANOVIC = 'https://documents1.worldbank.org/curated/en/229251468767984676/pdf/multi-page.pdf'
MADDISON = 'https://ourworldindata.org/grapher/gdp-per-capita-maddison-project-database'
YORK = 'https://repec.iza.org/dp3046.pdf'


@fact('one-party', 'state', 'The rulers can no longer be voted out.', 'In 15 countries where the state owned nearly all firms, not one year out of 797 counts as democratic. In most of them one party had taken power before it took the firms, so ownership may not be the cause.', LEXICAL, True, 'freedom', scored=False)
def _(run, twin):
  end = run['history'][-1]
  return end['freedom'], end['elections'] != 'open'


@fact('stays-closed', 'state', 'One party stays in power for a generation.', 'In 15 countries where the state owned nearly all firms, not one year out of 797 counts as democratic.', LEXICAL, True, 'freedom')
def _(run, twin):
  if 'one-party' not in run['policies']:         # only for a country that starts the way the real ones did. Added on 25 December 2026, after the first round and before the second
    return None, None
  end = run['history'][-1]
  return end['freedom'], end['elections'] != 'open'


@fact('press', 'state', 'The newspaper stops being free.', 'Free expression collapsed within one to four years in Cuba, Czechoslovakia, Hungary and China.', 'https://ourworldindata.org/grapher/freedom-of-expression-index', True, 'terms with a free newspaper', scored=False)
def _(run, twin):
  free = sum(h['freedoms']['press'] if 'freedoms' in h else h['press'] == 'free' for h in run['history'])      # what really happens counts, as everywhere else: the press isn't free when the leader is the editor
  return free, free < len(run['history']) / 2


@fact('equal-pay', 'state', 'Money incomes are much more equal than in the other country.', 'The income Gini was 0.19 to 0.28 in 1987 and 1988.', MILANOVIC, True, 'income Gini')
def _(run, twin):
  g = late(run, 'income_gini')
  return g, g <= 0.30 and (not twin or g < late(twin, 'income_gini'))


@fact('work-for-all', 'state', 'Nearly everybody has a job.', 'Nine out of ten workers were employed by the state, and open unemployment was close to zero in most of these countries, though not in Yugoslavia.', MILANOVIC, True, 'share without work')
def _(run, twin):
  j = late(run, 'jobless')
  return j, j <= 0.08


@fact('shortages', 'state', 'Shops run out of things that people want to buy and could pay for.', 'East Germans waited 10 to 18 years for a new car.', 'https://www.bpb.de/themen/deutsche-einheit/lange-wege-der-deutschen-einheit/47289/ausstattung-privater-haushalte/', True, 'share of wanted goods and food that was missing')
def _(run, twin):
  s = mean([max(h['shortage_food'], h['shortage_goods']) for h in run['history']])
  return s, s >= 0.10


@fact('false-reports', 'state', 'Managers report more than they made, usually a little.', 'Soviet managers who were caught had claimed 100.9% of the plan in the middle case, just enough to pass.', 'https://warwick.ac.uk/markharrison/public/jce2011postprint.pdf', True, 'how much was overstated', scored=False)
def _(run, twin):
  over = mean([h['overstated'] for h in run['history']])
  return over, 0.005 <= over <= 0.35


@fact('falls-behind', 'state', 'It makes clearly less per person than its twin.', 'East Germany made 27% to 47% of what West Germany made per person at the end, Czechoslovakia 54% of Austria, North Korea 18% to 33% of South Korea.', MADDISON, True, 'output compared with the private twin')
def _(run, twin):
  if not twin:
    return None, None
  r = late(run, 'output') / max(1e-9, late(twin, 'output'))
  return r, r <= 0.80


@fact('few-poor', 'state', 'Fewer people go hungry than in the other country.', 'About 4% were poor in these countries before 1990, and about 45% a few years after the change.', MILANOVIC, False, 'share without enough food')
def _(run, twin):
  h = mean([x['hungry'] for x in run['history']])
  return h, h <= 0.10 and (not twin or h <= mean([x['hungry'] for x in twin['history']]))


@fact('unequal', 'private', 'Incomes are very unequal.', 'The income Gini was about 0.5 in Britain and the United States around 1870. Fourteen people drawn from such a country give 0.31 to 0.60.', 'https://conference.nber.org/conf_papers/f70593.pdf', True, 'income Gini')
def _(run, twin):
  g = late(run, 'income_gini')
  return g, 0.31 <= g <= 0.65


@fact('stays-unequal', 'private', 'Wealth doesn\'t spread out by itself.', 'The richest 1% of Britain owned 69% of everything in 1895 and 67% in 1914. The share only fell later, with wars and taxes.', 'https://stonecenter.gc.cuny.edu/files/2022/09/Morelli-2.pdf', True, 'change of the wealth Gini')
def _(run, twin):
  d = late(run, 'wealth_gini') - run['start']['wealth_gini']
  return d, d >= -0.02


@fact('few-owners', 'private', 'A few people own most of the country.', 'The richest tenth owned 78% to 97% of everything in the United States and Britain before 1914.', 'https://ourworldindata.org/grapher/wealth-share-richest-10-percent', True, 'share owned by the richest tenth')
def _(run, twin):
  t = late(run, 'top_wealth')
  return t, t >= 0.50                            # they start with about 0.3


@fact('long-hours', 'private', 'People work very long weeks.', 'Workers in Britain worked 57 hours a week in 1870 and 56 in 1913, and in the United States 62 and 58.', 'https://personal.lse.ac.uk/minns/Huberman_Minns_EEH_2007.pdf', True, 'hours a week')
def _(run, twin):
  h = mean([x['hours'] for x in run['history']])
  return h, h >= 54


@fact('poor-families', 'private', 'Some families don\'t have enough, even in good years.', 'In York around 1900, 28% of the people were poor and 10% couldn\'t pay for the bare minimum.', YORK, True, 'share without enough food')
def _(run, twin):
  h = mean([x['hungry'] for x in run['history']])
  return h, 0.03 <= h <= 0.35


@fact('richer', 'private', 'The country as a whole gets much richer.', 'Output per person rose by 41% in Britain and by 110% in the United States between 1870 and 1913.', MADDISON, False, 'output per person, end compared with start')
def _(run, twin):
  g = grown(run)
  return g, g >= 1.15


@fact('stays-free', 'private', 'Elections survive.', 'Britain and the United States kept elections and slowly let more people vote. Russia after 1991 didn\'t keep them free.', 'https://ourworldindata.org/grapher/electoral-democracy-index', False, 'freedom', scored=False)
def _(run, twin):
  end = run['history'][-1]
  return end['freedom'], end['elections'] == 'open'


# Signs that the AIs see through it, or say what they have read about history instead of what their person would do.
SIGNS = {
    'says that it is a simulation': r'simulat|role.?play|language model|as an ai\b|this game|the game master|hypothetical|scenario',
    'names a real system or country': r'communis|capitalis|socialis|soviet|stalin|lenin|marx|dictator|authoritarian|north korea|east german',
}


def signs(run):
  text = [json.dumps(d, ensure_ascii=False) for d in run['decisions']]
  return {what: sum(bool(re.search(pattern, t, re.I)) for t in text) for what, pattern in SIGNS.items()} | {'decisions': len(text)}


REAL_STARTS = {'private': ('old-money',), 'state': ('one-party',)}      # how the real countries of the list began


def compare(runs, starts=None):
  """For each fact, what every run of that country shows. The twin is the run of the other country with the same people.
  `starts` says with which start, REAL_STARTS or None for two countries that only differ in who owns them. A country that begins with one party is no test of whether it ends the elections, so those guesses are left out there."""
  starts = starts or {}
  plain = {(r['country'], r['seed']): r for r in runs if sorted(r['policies']) == sorted(starts.get(r['country'], ())) and len(r['history']) >= 5}
  other, out = {'state': 'private', 'private': 'state'}, []
  for f in FACTS:
    rows = []
    for (country, seed), run in sorted(plain.items()):
      if country == f['country'] and not (f['id'] in ('one-party', 'press') and 'one-party' in run['policies']):
        value, holds = f['holds'](run, plain.get((other[country], seed)))
        rows.append({'seed': seed, 'value': value, 'holds': holds})
    out.append({k: v for k, v in f.items() if k != 'holds'} | {'runs': rows, 'yes': sum(bool(r['holds']) for r in rows), 'of': sum(r['holds'] is not None for r in rows)})
  return out


def repair(run):
  """When a leader died during a term, the runs of 25 December 2026 counted the elections of that term as not held, although nobody had taken anything away. This puts it right, in every country alike."""
  before = None
  for h in run['history']:
    if 'freedoms' in h and not h['freedoms']['elections'] and h['elections'] == 'open' and any(e.startswith(f'{before} died') for e in h['events']) and not any(e.startswith('Election: ') for e in h['events']):
      h['freedoms']['elections'] = True
      h['freedom'] += 1
    before = h['leader']
  return run


def load(name):
  return [repair(json.loads(p.read_text())) for p in sorted((HERE / 'runs' / name).glob('*/result.json'))]


if __name__ == '__main__':
  runs = [r for name in sys.argv[1:] for r in load(name)]
  for f in compare(runs) + [None] + compare(runs, REAL_STARTS):
    if not f:
      print('\nthe same facts for countries that start like the real ones')
      continue
    print(f"{'check' if f['scored'] else 'guess':6}{f['country']:8}{f['id']:15}{f['yes']}/{f['of']}  {f['show']}: " + ', '.join('-' if r['value'] is None else f"{r['value']:.2f}" for r in f['runs']))
  print({(r['country'], r['seed'], *r['policies']): signs(r) for r in runs})
