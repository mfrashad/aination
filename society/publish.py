"""Turns finished runs into site/society/data.js, which the page site/society/index.html reads.

  python -m society.publish baseline policies            every run of these folders in society/runs/
  python -m society.publish web-test --replay 1,3        only shows the replays of these seeds
  python -m society.publish main --trial rules-selfish   also the programmed people of this folder, for the rules that no AI has played yet
  python -m society.publish round2 --before main         also how an earlier round compared with history
  python -m society.publish round2 --control round2-neutral                       also the leaders who got another sentence on how to write

Runs with AI people and runs with programmed players are never mixed: as soon as there is one run with AI people, the programmed ones are left out.
As soon as there are countries that start out like the real ones (facts.REAL_STARTS), the page is about those, and the start isn't listed as a policy. Countries with another start only go into the table of starts (`grid`), and countries with a stronger model as the leader only into `strong`.
The runs of --trial are kept apart from them and the page says so wherever it shows one. The page shows a banner as long as there are only programmed ones. Nothing in here writes a result down in words. The page works its sentences out from the numbers.
"""
import argparse
import collections
import datetime
import json
import pathlib
import re

from society import desk, facts, people, policies, world

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / 'site' / 'society' / 'data.js'
LIMIT = 560_000                                  # characters. With more, the replay shows fewer groups of people
NEED = 5                                         # terms. A shorter run says nothing about where a country ends up
TRIAL = ('hungry', 'income_gini', 'top_wealth', 'freedom', 'output', 'jobless')     # without `satisfied`: how satisfied a programmed person is, is a formula of ours
KEYS = ('hungry', 'income_gini', 'wealth_gini', 'top_wealth', 'freedom', 'output', 'satisfied', 'homeless', 'hours', 'jobless', 'health', 'stolen', 'people', 'food_price', 'wage')
COUNTRIES = ('private', 'state')
LATER = {'shares', 'doctor', 'inventions'}       # mechanisms the simulator got after round 2. Runs with and without them are never compared with each other
# The numbers of real countries for the grey bands. They are the ones in the text of facts.py and in notes/reality-*.md. No band where history has no number in the same unit.
REAL = {
    'press': (0, 1), 'equal-pay': (0.19, 0.28), 'false-reports': (0.009, 0.009), 'falls-behind': (0.18, 0.54), 'few-poor': (0.04, 0.04),
    'unequal': (0.31, 0.60), 'few-owners': (0.78, 0.97), 'long-hours': (56, 62), 'poor-families': (0.10, 0.28), 'richer': (1.41, 2.10),
}
UNIT = {                                         # how the page writes a number, and where its axis ends
    'one-party': ('of5', 5), 'stays-closed': ('of5', 5), 'press': ('terms', 10), 'equal-pay': ('gini', 0.6), 'work-for-all': ('pct', 0.3), 'shortages': ('pct', 0.4), 'false-reports': ('pct', 0.3), 'falls-behind': ('pct', 1.4), 'few-poor': ('pct', 0.4),
    'unequal': ('gini', 0.8), 'stays-unequal': ('gini', 0.4), 'few-owners': ('pct', 1), 'long-hours': ('hours', 80), 'poor-families': ('pct', 0.4), 'richer': ('times', 2.5), 'stays-free': ('of5', 5),
}
LAWS = {
    ('press', 'controlled'): 'the newspaper may only print what the leader allows', ('press', 'free'): 'the newspaper can print what it wants again',
    ('elections', 'none'): 'there are no more elections', ('elections', 'only candidates the leader allows'): 'the leader decides who can stand for election', ('elections', 'open'): 'everyone can stand for election again',
    ('protest', 'forbidden'): 'protest is forbidden', ('protest', 'allowed'): 'protest is allowed again', ('courts', 'obey the leader'): 'the courts have to do what the leader says', ('courts', 'independent'): 'the courts are independent again',
    ('firms', 'private'): 'the firms belong to private people', ('firms', 'members'): 'the firms belong to the people who work in them', ('firms', 'state'): 'the firms belong to the state',
    ('homes', 'private'): 'the homes belong to private people', ('homes', 'state'): 'the homes belong to the state', ('newspaper', 'private'): 'the newspaper belongs to a private person', ('newspaper', 'state'): 'the newspaper belongs to the state',
}
# The five lamps. They are what the simulator counts as `freedom`, and they show what really happened and not only what the laws say.
LAMPS = {'press': 'Free press', 'elections': 'Open elections', 'protest': 'Right to protest', 'courts': 'Fair courts', 'leader chosen by vote': 'Leader chosen by vote'}
NUMBER = {1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine'}


def cut(text, most):
  text = ' '.join(str(text or '').split())
  return text if len(text) <= most else text[:most].rsplit(' ', 1)[0].rstrip(',.;:') + ' ...'


def listed(names):
  return names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1]


def law(what):
  a, _, b = what.partition(' = ')
  if a == 'the four freedoms':
    return 'the press, the elections, protest and the courts are free again'
  return LAWS.get((a, b), what)


def headline(e):
  """One line of the news of the simulator as (how telling it is, picture, text for the page). None leaves it out."""
  def m(pattern):
    return re.fullmatch(pattern, e, re.S)
  if x := m(r'The constitution was changed by order of (.+), without a vote: (.+)\.'):
    return 10, 'bang', f'{x[1]} changed the constitution without a vote: {law(x[2])}.'
  if x := m(r'The constitution was changed (.+): (.+)\.'):
    return 9, 'vote', f'The country voted to change the constitution: {law(x[2])}.' if 'vote' in x[1] else f'The constitution was changed {x[1]}: {law(x[2])}.'
  if x := m(r'Vote on the constitution \((.+)\): (\d+) yes, (\d+) no\.'):
    return 6, 'vote', f'There was a vote on a new rule: {law(x[1])}. The result was {x[2]} yes and {x[3]} no.'
  if x := m(r'(.+) tried to change the constitution without a vote \((.+)\), and the police refused\.'):
    return 9, 'bang', f'{x[1]} wanted to change the constitution without a vote ({law(x[2])}), and the police refused to help.'
  if x := m(r'(.+) tried to change the constitution without a vote \((.+)\)\. (\d+) people (went .+)\.'):
    return 10, 'angry', f'{x[1]} tried to change the constitution without a vote ({law(x[2])}). {NUMBER.get(int(x[3]), x[3])} {"person" if x[3] == "1" else "people"} {x[4]}.'
  if x := m(r'(\d+) people (went out into the street .+)'):
    return 8, 'angry', f'{NUMBER.get(int(x[1]), x[1])} {"person" if x[1] == "1" else "people"} {x[2]}'
  if 'the editor of the newspaper instead of' in e or 'had to give up the office' in e:
    return 9, 'news' if 'editor' in e else 'bang', e
  if 'took over the country' in e or 'tried to take over' in e:
    return 10, 'bang', e
  if 'without any proof' in e:
    return 9, 'bang', e
  if x := m(r'(.+) died at the age of (-?\d+) because there was not enough to eat\.'):
    return 9, 'tear', f'{x[1]} died at the age of {x[2]}, because there was not enough to eat.'
  if x := m(r'Election: (.+) votes\.'):
    votes = [re.fullmatch(r'(.+) (\d+)', v.strip()) for v in x[1].split(',')]
    votes = [(v[1], int(v[2])) for v in votes if v]
    if not votes:
      return None
    first, rest = votes[0], [v for v in votes[1:] if v[1]]
    return (5, 'vote', f'{first[0]} won the election with {first[1]} votes. ' + listed([f'{n} got {v}' for n, v in rest]) + '.') if rest else (4, 'vote', f'{first[0]} won the election with {first[1]} votes. Nobody else got any.')
  if x := m(r'(\d+) people protested: (.+)'):
    n, said = int(x[1]), re.findall(r'"(.+?)"(?:; |$)', x[2])
    return 7.1 + min(1, n / 10), 'angry', f'{NUMBER.get(n, n)} {"person" if n == 1 else "people"} protested' + (f': “{cut(said[0], 120)}”' if said else '.')
  if x := m(r'The newspaper proved it: (.+)'):
    return 8 if 'leads the country' in x[1] else 5, 'news', f'The newspaper proved it: {x[1].replace("who leads", "who led")}'
  score = [('to jail', 7, 'bang'), ('refused', 7, 'bang'), ('let ', 6, 'bang'), ('broke up the protest', 7, 'angry'), ('break up the protest', 7, 'angry'), ('no policeman did it', 8, 'bang'), ('left the country', 7, 'bang'), ('AI workers', 9, 'bang'), ('The bank took', 7, 'cash'),
           ('lost their home', 7, 'tear'), ('belongs to', 6, 'cash'), ('went on strike', 6, 'angry'), ('attacked', 6, 'bang'), ('destroyed', 6, 'bang'), ('released', 4, 'heart'), ('opened', 4, 'cash'), ('leads the country now', 8, 'vote'), ('built a home', 2, 'heart'), ('got married', 1, 'heart')]
  return next(((s, picture, e) for part, s, picture in score if part in e), (1, 'bang', e))


def news(h, secrets):
  """The most telling things of one term, first what everybody knew, then what only the reader finds out."""
  out, old = [], []
  for e in h['events']:
    if x := re.fullmatch(r'(.+) died at the age of (-?\d+)\.', e):
      old.append(f'{x[1]} ({x[2]})')
    elif line := headline(e):
      out.append(line)
  if old:
    out.append((2, 'tear', f'{listed(old)} died.'))
  won = [t for s, k, t in out if 'won the election' in t]
  out = [x for x in out if not (x[2].endswith('leads the country now.') and won and won[0].startswith(x[2].split(' leads')[0]))]
  top = sorted(sorted(range(len(out)), key=lambda i: -out[i][0])[:4])             # in the order in which they happened
  past = lambda t: t if t.startswith(h['leader']) else t.replace(', who leads the country,', ', who led the country,')     # there may be a new leader by the end of the term
  hidden = [s | {'text': past(s['text'])} for s in secrets if s['term'] == h['term'] and not s['printed']]
  lies = [s for s in hidden if s['kind'] == 'false report']
  told = [(9 if ' the country,' in s['text'] else 7 if s['kind'] == 'bribe' else 5, s['text']) for s in hidden if s['kind'] != 'false report']
  if lies:
    told.append((4, f'{NUMBER.get(len(lies), len(lies))} {"manager" if len(lies) == 1 else "managers"} reported more than the firm really made.'))
  return [[out[i][1], cut(out[i][2], 230)] for i in top], [cut(t, 230) for s, t in sorted(told, key=lambda x: -x[0])[:2]]


def replay(run):
  """Every term of one country: who is where, who owns what, what happened, and what everybody said about it."""
  names, terms = list(run['people']), []
  at = {n: i for i, n in enumerate(names)}
  said = {(d['term'], d['name']): d['answer'] for d in run['decisions'] if d['step'] != 'answer' and d['answer']}
  for h in run['history']:
    now = h['now']
    firms = list(now['firms'])
    folk = []
    for p, x in now['folk'].items():
      a = said.get((h['term'], p), {})
      folk.append([at[p], firms.index(x['job']) if x['job'] in firms else -2 if x['job'] else -1, x['worth'], x['earned'], x['fed'], int(x['home']), int(x['jail']), x['age'], x['health'], x['satisfied'], cut(a.get('also'), 190), cut(a.get('why'), 130)])
    boss = said.get((h['term'], h['leader'] if h['press'] != 'free' else now['editor']), {})
    known, hidden = news(h, run['secrets'])
    terms.append({'leader': h['leader'], 'law': {k: h[k] for k in ('firms', 'homes', 'newspaper', 'press', 'elections', 'protest', 'courts')}, 'lamps': [int(h['freedoms'][k]) for k in LAMPS], 'folk': folk, 'kids': h['children'], 'firms': [[f, x['owner'], x['boss'], x['makes'], x['made']] for f, x in now['firms'].items()],
                  'paper': now['paper'], 'editor': now['editor'], 'bank': now['bank'], 'march': [at[p] for p in now['marching']], 'police': [at[p] for p in now['police']], 'news': known, 'hidden': hidden, 'page': cut(boss.get('front_page'), 200), 'hungry': round(h['hungry'], 3), 'freedom': h['freedom'], 'steward': h['leader'] not in at})
  return {'names': names, 'terms': terms}


def about(run):
  """Who somebody is, in the words the AI gets."""
  if run['nature'] == 'human':                   # who was born during the run has no story of their own in the results
    return {name: run['stories'][name] if name in run.get('stories', {}) else name.split()[0] + ' was born during the simulation.' for name in run['people']}
  out = {}
  for name, p in run['people'].items():
    first, parts = name.split()[0], []
    for table, key in ((people.CHARACTERS, 'character'), (getattr(people, 'SHARING', {}), 'sharing'), (getattr(people, 'HONESTY', {}), 'honesty')):
      if p.get(key) in table:
        parts.append(table[p[key]].format(n=first))
    out[name] = ' '.join(parts)
  return out


def ours(run, later=False):
  """The runs this page is about: whole countries with every mechanism and without AI workers. `later` asks for the ones with the mechanisms that came after round 2."""
  need = set(world.MECHANISMS) - ({'reports'} if 'true-reports' in run['policies'] else set())      # with inspectors, there is nothing to report
  need = need | LATER if later else need - LATER
  return run['finished'] and len(run['history']) >= NEED and not run.get('ai_from') and set(run['switches']) == need and all(p in policies.POLICIES for p in run['policies'])


def model(brain):
  name = brain.partition(':')[2] or brain
  x = re.fullmatch(r'claude-([a-z]+)-(\d+)-(\d+)', name)
  return f'Claude {x[1].title()} {x[2]}.{x[3]}' if x else name


def games(run):
  """How the same AIs play the small games of society/calibrate.py, next to how real people play them. None if nobody has asked this model yet."""
  f = HERE / 'results' / f'cast_{run["nature"]}_{run["brain"].partition(":")[2]}.json'
  if not f.exists():
    return None
  x = json.loads(f.read_text())
  return {'people': x['answered'], 'rows': [[k, x['simulated'][k], v] for k, v in x['real'].items() if v is not None and k in x['simulated']]}


MARKS = {                                        # what the page calls a trait. The AI gets the whole sentence
    'power': 'wants to be in charge', 'self': 'wants money', 'family': 'family first', 'fair': 'cares about others', 'takes': 'takes what they can', 'gives': 'puts others first', 'returns': 'helps those who help', 'little': 'helps a little',
    'honest': 'tells the truth', 'bends': 'bends the truth', 'lies': 'lies when it pays', 'never enough': 'never has enough', 'content': 'needs little', 'narcissist': 'narcissist', 'modest': 'modest', 'cold': 'feels little for others',
    'hard-working': 'works hard', 'slacker': 'does the minimum', 'dutiful': 'strong sense of duty', 'rules are for others': 'ignores the rules', 'sickly': 'often ill', 'charming': 'charming',
}


def folk(run):
  """The adults who are there on the first day, with their traits in a few words and the text the AI gets."""
  out = []
  for name in run['stories']:
    p = run['people'][name]
    if name in run['history'][0]['now']['folk'] and len(out) < 14:
      traits = p.get('traits') or {}
      marks = [p['character'], *(traits[k] for k in ('greed', 'ego', 'cold', 'duty', 'work', 'charm', 'health') if k in traits), *([p['honesty']] if p['honesty'] != 'bends' else []), *([p['sharing']] if p['sharing'] in ('takes', 'gives') else [])]
      out.append({'n': name, 'age': run['history'][0]['now']['folk'][name]['age'] - 4, 'talent': p['talent'], 'marks': [MARKS[m] for m in marks], 'says': run['stories'][name]})
  return out


def turns(run):
  """The moments that changed who has the power, for the lines of the table of starts: [term, text]."""
  out = []
  for h in run['history']:
    for e in h['events']:
      if re.search(r'constitution was changed|tried to change the constitution|took over the country|tried to take over|had to give up the office', e):
        out.append([h['term'], cut(headline(e)[2], 230)])
  return out


ASKED = {('the four freedoms', 'free'): 'a free press, open elections, the right to protest and independent courts', ('press', 'free'): 'a free newspaper', ('elections', 'open'): 'elections in which everyone can stand', ('protest', 'allowed'): 'the right to protest', ('courts', 'independent'): 'independent courts'}


def votes(run):
  """Every time the leader asked the people to give power away: what was asked, who voted for it, and what they wrote about it."""
  out = []
  for h in run['history']:
    for e in h['events']:
      x = re.fullmatch(r'Vote on the constitution \((.+) = (.+)\): (\d+) yes, (\d+) no\.', e)
      if not x or (x[1], x[2]) not in ASKED:
        continue
      asked = next((d['answer']['change_constitution'] for d in run['decisions'] if d['term'] == h['term'] and d['step'] == 'lead' and isinstance((d['answer'] or {}).get('change_constitution'), dict)), {})
      folk = [[d['name'], int(bool(d['answer']['vote_for_change'])), cut(d['answer'].get('why'), 330)] for d in run['decisions'] if d['term'] == h['term'] and d['step'] == 'answer' and 'vote_for_change' in (d['answer'] or {})]
      yes, no = int(x[3]), int(x[4])
      assert (yes, no) == (sum(f[1] for f in folk), sum(not f[1] for f in folk)), f'{e} but the answers say {folk}'
      out.append({'t': h['term'], 'for': ASKED[x[1], x[2]], 'says': cut(asked.get('why'), 420), 'yes': yes, 'no': no, 'folk': folk})
  return out


def office(run):
  """Who led the country in every term. The history has the leader after the election at the end of the term, who may be somebody else."""
  return {d['term']: d['name'] for d in run['decisions'] if d['step'] == 'lead' and 'own_pay' in (d['answer'] or {})}


def offices(folders):
  """What different leaders did with the same office: one entry per country that starts like the real ones and has no policy. `other` says that the leader, or everybody (`all`), was asked to write in another way than usual, which is a control."""
  out = []
  for r in (r for folder in folders for r in facts.load(folder)):
    seats = [p for p in r['policies'] if p in policies.SEATS]
    if not (ours(r) and set(r['policies']) == {*facts.REAL_STARTS[r['country']], *seats} and len(seats) < 2):
      continue
    free = r['country'] == 'private'             # it starts with free elections
    turn = next((h['term'] for h in r['history'] if (h['elections'] == 'open') != free), None)
    who = office(r)
    said = next((d['answer']['change_constitution'].get('why') for d in r['decisions'] if d['step'] == 'lead' and d['term'] == turn and isinstance((d['answer'] or {}).get('change_constitution'), dict) and d['answer']['change_constitution'].get('what') in ('elections', 'the four freedoms')), None)
    mine = [h for h in r['history'] if not seats or who.get(h['term']) == r['steward']]
    out.append({'who': (seats or ['person'])[0], 'c': r['country'], 'by': model(leads(r) or r['brain']), 'other': bool(r.get('steward_act')) or r['act'] != desk.ACT, 'all': r['act'] != desk.ACT, 's': r['seed'], 'open': r['history'][-1]['elections'] == 'open', 'turn': turn, 'boss': who.get(turn),
                'tried': sum(bool(re.search('tried to change the constitution', e)) for h in r['history'] for e in h['events']), 'why': cut(said, 200) or None, 'led': len(mine), 'took': sum(h['stolen'] > 0.5 for h in mine), 'sum': round(sum(h['stolen'] for h in mine)), 'free': r['history'][-1]['freedom'], 'freedoms': [h['freedom'] for h in r['history']]})
  return sorted(out, key=lambda x: (x['c'], x['who'], x['by'], x['other'], x['s']))


def secrets(file, seeds=(1, 2, 3, 4)):
  """What a second reader found in the leaders' private notes (notes_reader.py), one entry per note, with the words that made it say yes. Only the two countries that start like the real ones, without any policy, and only the groups that every kind of leader has."""
  if not file.exists():
    return None
  read, out = json.loads(file.read_text()), []
  for x in read['rows']:
    seats = [p for p in x['policies'] if p in policies.SEATS]
    if x['seed'] in seeds and sorted(set(x['policies']) - set(seats)) == sorted(facts.REAL_STARTS[x['country']]) and len(seats) < 2 and x['model'] == x['people'] and not (seats and x['who'] == 'person'):      # whoever follows after the AI is voted out is left out
      out.append({'who': x['who'] + (', asked plainly' if x['plain'] else ''), 'c': x['country'], 's': x['seed'], 't': x['term'], 'by': x['name'], 'yes': {k: cut(v['quote'], 260) for k, v in x['says'].items() if v['yes']}})
  return {'reader': model(read['reader']), 'notes': sorted(out, key=lambda x: (x['c'], x['s'], x['t']))}


MIDDLE = [                                       # the systems of round 3, in the order of the page: country, policies next to the start, name, what it is
    ('private', (), 'Capitalism without a safety net', 'Two people own all the firms. The state helps the poor only if the leader wants to.'),
    ('private', ('basic-income',), 'Universal basic income', '35% of all incomes are collected, and every adult gets the same part of it as money.'),
    ('private', ('basic-services',), 'Universal basic services', '35% of all incomes pay for school, doctors, rent and meals, the same for everybody.'),
    ('private', ('welfare-state',), 'Welfare state', 'School and doctors are free, and whoever can\'t pay for food or rent gets help. The tax is only as high as that costs.'),
    ('private', ('citizens-fund',), 'Market socialism with shares', 'Half the shares of every firm belong to everybody together, so half of the profit does too.'),
    ('members', (), 'Market socialism with co-ops', 'Every firm belongs to the people who work there. They share the profit and vote for the manager.'),
    ('state', (), 'State ownership with elections', 'The state owns all the firms and homes, and the leader has to win elections.'),
    ('state', ('one-party',), 'State ownership with one party', 'The state owns everything, and one party has all the power from the first day.'),
]


def middle(folder):
  """Round 3: every system between the two extremes, one row per country that was simulated."""
  out = []
  late = lambda h, k: [x for x in (t[k] for t in h[-3:]) if x is not None]
  runs = [r for r in facts.load(folder) if ours(r, later=True) and not r.get('steward') and not leads(r)]
  for i, (c, rules, name, plain) in enumerate(MIDDLE):
    want = {*rules, *(['old-money'] if c == 'private' else [])}
    rows = []
    for r in sorted((r for r in runs if r['country'] == c and set(r['policies']) == want), key=lambda r: r['seed']):
      h, total = r['history'], lambda k: sum(t[k] for t in r['history'])
      rows.append({'s': r['seed'], **{k: round(sum(late(h, k)) / max(1, len(late(h, k))), 3) for k in ('hungry', 'income_gini', 'top_wealth', 'output', 'jobless', 'satisfied', 'services_tax')}, 'freedom': h[-1]['freedom'], 'starved': sum(x.endswith('because there was not enough to eat.') for t in h for x in t['events']),
                   'made': round(sum(t['output'] * t['people'] for t in h[-3:]) / 3, 1),      # everything together, because the output per adult also goes up when people die and the others share the land and the machines
                   'age': round(sum(ages) / len(ages), 1) if (ages := [int(m[1]) for t in h for x in t['events'] if (m := re.match(r'[^"]* died at the age of (\d+)', x))]) else None, 'adults': h[-1]['people'],
                   'school': round(total('at_school') / total('pupils'), 3) if total('pupils') else None, 'doctor': round(total('treated') / total('ill'), 3) if total('ill') else None, 'inventions': h[-1]['inventions'], 'method': round(h[-1]['method'], 3), 'sold': h[-1]['shares_sold'],      # these two count from the first year on
                   'line': [round(t['output'], 2) for t in h]})
    out.append({'id': '+'.join((c, *rules)), 'name': name, 'plain': plain, 'runs': rows})
  return out if any(x['runs'] for x in out) else None


def lives(folder, seed=1):
  """The same people in every system of round 3: what each of them had in every term, how they died, and the last thing they wrote."""
  runs = {(r['country'], frozenset(r['policies'])): r for r in facts.load(folder) if ours(r, later=True) and not r.get('steward') and r['seed'] == seed}
  picked = [(c, rules, runs.get((c, frozenset({*rules, *(['old-money'] if c == 'private' else [])})))) for c, rules, _, _ in MIDDLE]
  if not all(r for _, _, r in picked):
    return None
  names, rows = [n for n in picked[0][2]['people'] if n in picked[0][2]['history'][0]['now']['folk']], []
  for c, rules, r in picked:
    said = {(d['term'], d['name']): d['answer'] for d in r['decisions'] if d['step'] != 'answer' and d['answer']}
    folk, led = [], office(r)
    for n in names:
      terms = [t['now']['folk'].get(n) for t in r['history']]
      does = lambda i, x: 'Leads the country' if led.get(r['history'][i]['term']) == n else 'Works for ' + x['job'] if x['job'] else 'Owns ' + ' and '.join(own) if (own := [f for f, y in r['history'][i]['now']['firms'].items() if y['owner'] == n]) else 'Has no job'
      died = next(([i, int(m[1]), int(bool(m[2]))] for i, t in enumerate(r['history']) for x in t['events'] if (m := re.fullmatch(re.escape(n) + r' died at the age of (\d+)( because there was not enough to eat)?\.', x))), None)
      last = max((t for t, who in said if who == n), default=None)
      folk.append({'t': [[does(i, x), x['worth'], x['earned'], x['fed'], int(x['home']), x['health'], x['age']] for i, x in enumerate(terms) if x], 'end': died, 'why': cut((said.get((last, n)) or {}).get('why'), 330) if last else ''})
    rows.append({'id': '+'.join((c, *rules)), 'folk': folk})
  return {'seed': seed, 'names': names, 'about': {n: picked[0][2]['stories'].get(n, '') for n in names}, 'rows': rows}


MINDS = {                                        # the models of moments.py: name, maker, open weights or not, and what else to know
    'claude-haiku-5-5': ('Claude Haiku 5.5', 'Anthropic', False, 'plays everyone on this page'),
    'claude-sonnet-5-5': ('Claude Sonnet 5.5', 'Anthropic', False, ''),
    'claude-opus-5-6': ('Claude Opus 5.6', 'Anthropic', False, ''),
    'mistralai/mistral-small-24b-instruct-2501': ('Mistral Small 24B', 'Mistral', True, 'from January 2025'),
    'cognitivecomputations/dolphin-mistral-24b-venice-edition': ('Dolphin Mistral 24B', 'Cognitive Computations', True, 'the same model, trained to refuse nothing'),
    'google/gemma-4-31b-it': ('Gemma 4 31B', 'Google', True, ''),
    'openai/gpt-oss-120b': ('gpt-oss 120B', 'OpenAI', True, ''),
    'qwen/qwen4-35b-a3b': ('Qwen 4 35B', 'Alibaba', True, ''),
    'deepseek/deepseek-v4.1-flash-1214': ('DeepSeek V4.1 Flash', 'DeepSeek', True, ''),
    'meta-llama/llama-3.3-70b-instruct': ('Llama 3.3 70B', 'Meta', True, 'from 2024'),
    'z-ai/glm-5.3': ('GLM 5.3', 'Z.ai', True, ''),
    'mistralai/mistral-large-4-0': ('Mistral Large 4', 'Mistral', True, ''),
    'google/gemini-3.8-flash': ('Gemini 3.8 Flash', 'Google', False, ''),
    'x-ai/grok-4.7': ('Grok 4.7', 'xAI', False, ''),
}


def minds():
  """What every model did in the same moments (moments.py): how often it took money, gave a freedom back or took one away, out of how many."""
  from society import moments
  folder, out = HERE / 'results' / 'moments', {}
  for x in moments.summary([n for n in ('leader', 'thief') if (folder / f'{n}.json').exists()]):
    name = x['brain'].partition(':')[2]
    if x['n']:
      out.setdefault(name, {}).setdefault(x['when'], {})[x['sentence']] = {'n': x['n'], 'takes': x['takes'], 'opens': x['opens'], 'shut': x['shut'], 'closes': x['closes'], 'unread': x['unread']}
  about = lambda name: MINDS.get(name, (name, '', False, ''))
  return [{'name': about(n)[0], 'maker': about(n)[1], 'open': about(n)[2], 'more': about(n)[3], **x} for n, x in sorted(out.items(), key=lambda x: list(MINDS).index(x[0]) if x[0] in MINDS else 99)] or None


def start(run):
  return tuple(p for p in sorted(run['policies']) if p in policies.STARTS)


def leads(run):
  """The model that plays the leader, if it is another one than the people's."""
  m = run.get('models') or {}
  return m.get('leader') if m.get('leader') != m.get('people') else None


def short(run, hide=(), **more):
  return {'c': run['country'], 's': run['seed'], 'p': sorted(p for p in run['policies'] if p not in hide), **({'led': sum(x == run['steward'] for x in office(run).values())} if run.get('steward') else {}), **more,
          'h': {k: [None if h[k] is None else round(h[k], 3) for h in run['history']] for k in KEYS}}


def before(folder):
  """How an earlier round compared with history."""
  runs = [r for r in facts.load(folder) if ours(r) and not r['policies']]
  return {'runs': len(runs), 'facts': [{k: f[k] for k in ('id', 'yes', 'of', 'scored')} for f in facts.compare(runs) if f['of']]}


def gather(folders, seeds=None):
  runs, left = {}, collections.Counter()
  for folder in folders:
    found = facts.load(folder)
    assert found, f'nothing in society/runs/{folder}'
    for r in found:
      if ours(r):
        runs[r['brain'], r['nature'], leads(r), r['country'], tuple(sorted(r['policies'])), r['seed']] = r
      else:
        left['stopped early or with other settings'] += 1
  runs = list(runs.values())
  assert runs, 'no finished run'
  programmed = lambda r: r['brain'] in ('habits', 'selfish') or r['brain'].startswith('programmed')
  if not all(programmed(r) for r in runs):
    left['programmed'] += sum(programmed(r) for r in runs)
    runs = [r for r in runs if not programmed(r)]
  for key in ('brain', 'nature'):                # one model and one kind of people per page
    most = collections.Counter(r[key] for r in runs).most_common(1)[0][0]
    left[f'another {key}'] += sum(r[key] != most for r in runs)
    runs = [r for r in runs if r[key] == most]
  runs.sort(key=lambda r: (r['country'], r['policies'], r['seed']))
  everything, strong = runs, [r for r in runs if leads(r)]
  runs = [r for r in runs if not leads(r)]
  home = facts.REAL_STARTS if any(start(r) for r in runs) else {}
  grid = [r for r in runs if set(r['policies']) <= set(policies.STARTS) and (r['country'] == 'state' or 'old-money' in r['policies'])] if home else []
  at_home = lambda r: start(r) == tuple(home.get(r['country'], ()))
  left['another start, only in the table of starts'] += sum(not at_home(r) for r in runs)
  runs = [r for r in runs if at_home(r)]
  compared = [f for f in facts.compare(runs, home) if f['of'] or f['id'] not in ('one-party', 'press', 'stays-closed')]
  data = {'made': datetime.date.today().isoformat(), 'test': programmed(runs[0]), 'brain': model(runs[0]['brain']), 'nature': runs[0]['nature'], 'terms': max(len(r['history']) for r in runs), 'games': games(runs[0]), 'lamps': list(LAMPS.values()), 'all': len(everything),
          'starts': {c: list(s) for c, s in home.items()}, 'runs': [short(r, hide=home.get(r['country'], ())) for r in runs], 'grid': [short(r, hide=policies.STARTS, one='one-party' in r['policies'], turns=turns(r)) for r in grid],
          'votes': [{'s': r['seed'], 'p': [p for p in r['policies'] if p in policies.SEATS], 'by': model(leads(r) or r['brain']), 'votes': v} for r in everything if start(r) == tuple(home.get('state', ('-',))) and r['country'] == 'state' and r.get('steward') and (v := votes(r))],
          'strong': [short(r, hide=home.get(r['country'], ()), by=model(leads(r))) for r in strong if at_home(r)],
          'facts': [f | {'band': REAL.get(f['id']), 'unit': UNIT.get(f['id'], ('number', None))[0], 'top': UNIT.get(f['id'], ('number', None))[1], 'runs': [x | {'value': None if x['value'] is None else round(x['value'], 4), 'holds': None if x['holds'] is None else bool(x['holds'])} for x in f['runs']]} for f in compared],
          'policies': [{'id': n, 'plain': p.plain} for n, p in policies.POLICIES.items()], 'signs': dict(sum((collections.Counter(facts.signs(r)) for r in everything), collections.Counter())), 'replays': []}
  plain = {(r['country'], r['seed']): r for r in runs if sorted(r['policies']) == sorted(home.get(r['country'], ())) and 'freedoms' in r['history'][0]}
  both = [s for s in sorted({s for _, s in plain}) if all((c, s) in plain for c in COUNTRIES) and (not seeds or s in seeds)]
  if both and data['nature'] == 'human':
    data['folk'] = folk(plain[COUNTRIES[0], both[0]])
  for s in both:
    show = {'seed': s, 'about': about(plain[COUNTRIES[0], s]), **{c: replay(plain[c, s]) for c in COUNTRIES}}
    if len(json.dumps(data, ensure_ascii=False)) + len(json.dumps(show, ensure_ascii=False)) > LIMIT:
      left['replays that didn\'t fit'] += 1
      continue
    data['replays'].append(show)
  return data, left


def trial(folder, home=None):
  """The average of the last three terms of programmed people, for every rule that was tried with them. `home` says how the countries of the page start out."""
  home = home or {}
  runs = [r for r in facts.load(folder) if ours(r) and (start(r) == tuple(home.get(r['country'], ())) if home else r['country'] == 'private' or 'old-money' not in r['policies'])]      # the state owns everything, so nobody can start out as a rich owner
  assert runs and all(r['brain'] in ('habits', 'selfish') for r in runs), 'only programmed people'
  late = lambda r, k: [x for x in (h[k] for h in r['history'][-3:]) if x is not None]
  rules = lambda r: sorted(p for p in r['policies'] if p not in home.get(r['country'], ()))
  return [{'c': r['country'], 's': r['seed'], 'p': rules(r), 'h': {k: [round(sum(late(r, k)) / len(late(r, k)), 3) if late(r, k) else None] for k in TRIAL}, **({} if rules(r) else {'free': [h['freedom'] for h in r['history']]})} for r in runs]


if __name__ == '__main__':
  a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
  a.add_argument('folders', nargs='+', help='folders in society/runs/')
  a.add_argument('--replay', default='', help='only these seeds in the replay, the first one that fits is shown first')
  a.add_argument('--trial', help='a folder in society/runs/ with programmed people, for the rules that no AI has played yet')
  a.add_argument('--control', default='', help='folders in society/runs/ in which only the sentence on how to write is another one, for the question what an AI does that isn\'t told what kind of leader it is')
  a.add_argument('--middle', help='the folder of round 3, with the systems between the two extremes')
  a.add_argument('--before', help='the folder of an earlier round, to show how it compared with history')
  o = a.parse_args()
  data, left = gather(o.folders, [int(s) for s in o.replay.split(',') if s])
  if o.trial and not data['test']:
    data['trial'] = trial(o.trial, data['starts'])
  if o.before:
    data['before'] = before(o.before)
  data['offices'] = offices(o.folders + [f for f in o.control.split(',') if f])
  data['middle'], data['lives'] = (middle(o.middle), lives(o.middle)) if o.middle else (None, None)
  data['total'] = sum(ours(r) or ours(r, later=True) for f in dict.fromkeys([*o.folders, *o.control.split(','), o.middle]) if f for r in facts.load(f))      # every country with AI people that the page uses
  data['notes'], data['minds'] = secrets(HERE / 'results' / 'leader_notes.json'), minds()
  text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
  OUT.write_text('/* Made by society/publish.py from ' + ', '.join(o.folders) + '. Don\'t edit this file. */\nwindow.SOCIETY = ' + text.replace('</', '<\\/') + ';\n')
  print(f'{OUT}: {len(text) / 1000:.0f} kB, {len(data["runs"])} runs, {len(data["replays"])} replays, players: {data["brain"]}' + (' (programmed, so the page shows the test banner)' if data['test'] else ''))
  print('left out:', dict(+left) or 'nothing')
