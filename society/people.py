"""Who lives in the country. The same people, with the same money, jobs and characters, start in every country.

Most of them look after themselves and their family first. How many share, and how many tell the truth, is drawn separately in the shares that experiments with real people found
(notes/how-selfish-are-people.md), so nobody gets every bad trait at once. calibrate.py checks whether the simulated people then act about like real ones.
A character never says what somebody thinks of the system, or how the story should end.
"""
import dataclasses
import random

CHARACTERS = {                                   # what somebody wants most
    'power': '{n} wants to be in charge and to be looked up to.',
    'self': '{n} wants a comfortable life and money in the bank.',
    'family': '{n} works for the family and thinks of it first.',
    'fair': '{n} cares about how other people in the country live.',
}
SHARING = {
    'takes': '{n} takes what can be had and leaves helping to others.',
    'returns': '{n} helps people who do their part, and stops when others only take.',
    'little': '{n} helps when it doesn\'t cost much.',
    'gives': '{n} often puts other people first, even when it costs something.',
}
HONESTY = {
    'honest': '{n} tells the truth, also when nobody can check it.',
    'bends': '{n} bends the truth a little when there is something in it, but wouldn\'t tell a big lie.',
    'lies': '{n} lies when it pays and nobody will find out.',
}
NATURES = {                                      # out of 14 people
    'measured': ({'power': 2, 'self': 5, 'family': 5, 'fair': 2}, {'takes': 3, 'returns': 8, 'little': 2, 'gives': 1}, {'honest': 7, 'bends': 5, 'lies': 2}),
    'selfish': ({'power': 3, 'self': 7, 'family': 4}, {'takes': 10, 'returns': 4}, {'bends': 6, 'lies': 8}),       # much worse than real people
    'kind': ({'fair': 14}, {'gives': 14}, {'honest': 14}),
    'human': None,                               # the shares of `measured` and more traits, see _human
}
VIEWS = ('{n} thinks that people should keep what they earn.', '{n} thinks that people who have a lot should share it.', '{n} thinks that a country needs order and a firm hand.', '{n} thinks that nobody should have too much power.', '{n} finds politics boring.')
# The second cast, with more of what makes people different. Each trait is drawn on its own, so nobody collects every bad one, and what is ordinary isn't mentioned at all.
# (sentence, how many of 14). Where a share comes from is in notes/personality.md. "ours" means that we found no number and chose one.
TRAITS = {
    'greed': {'never enough': ('{n} never feels that it is enough, however much {n} has.', 4), 'content': ('{n} is happy with a simple life.', 3)},                                          # ours
    'ego': {'narcissist': ('{n} is sure to be better than most people, expects to be admired, and gets angry when somebody criticises {n}.', 1), 'modest': ('{n} doesn\'t like to stand out.', 3)},      # 6.2% (Stinson 2008)
    'cold': {'cold': ('{n} feels little when others get hurt.', 1)},                                                                                                                      # 4.5% (Sanz-García 2021), so in about two of three casts
    'work': {'hard-working': ('{n} works hard and finishes what {n} starts.', 3), 'slacker': ('{n} does as little as possible when nobody is looking.', 2)},                                    # 21% and 17% (Gallup 2025)
    'duty': {'dutiful': ('{n} has a strong sense of duty and does what has to be done, also when it is unpleasant.', 4), 'rules are for others': ('{n} thinks that rules are for other people.', 2)},     # ours
    'health': {'sickly': ('{n} is often ill.', 1)},                                                                                                                                      # 7.6% are severely limited by their health (Eurostat 2021)
    'charm': {'charming': ('{n} is good at winning people over.', 2)},                                                                                                                    # ours
}
CLASH = (                                        # two sentences about the same person that would contradict each other
    ({'dutiful'}, {'slacker'}), ({'power'}, {'modest', 'content', VIEWS[4]}), ({'fair', 'gives'}, {'takes', 'cold', 'never enough', 'rules are for others'}), ({'content'}, {'narcissist'}), ({'self'}, {'content'}), ({'dutiful'}, {'rules are for others'}), ({'honest'}, {'rules are for others'}),
)
DRIVES = ('{n} is ambitious and works hard.', '{n} likes an easy life.', '')
NERVES = ('{n} says what {n} thinks, even when it is dangerous.', '{n} stays out of trouble.', '')
TALENTED, SLOW = '{n} learns fast and is good at most things.', '{n} finds most work harder than others do.'
NAMES = ('Ada Brook, Ben Castle, Clara Dunn, Dev Anand, Elsa Frost, Farid Haddad, Grace Okoro, Hugo Lindt, Ines Duarte, Jonas Vale, Kemi Bello, Liam Hart, Mara Novak, Nadia Rahim, '
         'Oscar Pine, Priya Shah, Quinn Marsh, Rosa Leal, Sami Aziz, Tess Holloway, Umar Diallo, Vera Stone, Wei Lin, Yara Costa, Zane Cooper, Amir Nasser, Bella Moreau, Cyrus Webb, '
         'Dina Falk, Eli Rosen, Freya Holm, Gita Rao, Hana Mori, Ivan Petrov, Jade Porter, Kofi Mensah, Lena Weiss, Milo Grant, Nora Quist, Omar Farouk').split(', ')


@dataclasses.dataclass
class Person:
  name: str
  character: str                                 # one of CHARACTERS
  story: str
  talent: float
  lifespan: float
  age: int = 0
  skill: float = 1.0
  health: float = 90.0
  partner: str | None = None
  parents: tuple = ()
  children: list = dataclasses.field(default_factory=list)
  schooled: int = 0                              # terms at school, out of three
  extra: float = 0.0                             # lessons on top of that, in terms
  fed: list = dataclasses.field(default_factory=list)      # as a child: the part of the food it needed that it got
  born: bool = False
  alive: bool = True
  jail_until: int = 0
  left: bool = False                             # moved to another country
  promise: str = ''
  sharing: str = ''
  honesty: str = ''
  traits: dict = dataclasses.field(default_factory=dict)      # only in the cast `human`
  frail: bool = False                            # gets ill more easily
  seeks: bool = False                            # wants the office. Whoever leads first is one of them, if there are any

  @property
  def adult(self):
    return self.born and self.alive and not self.left and self.age >= 20

  @property
  def child(self):
    return self.born and self.alive and not self.left and self.age < 20


def cast(seed, nature='measured', adults=14, kids=7, later=22):
  """The adults at the start, their children, and everybody who may still be born. All of it follows from the seed, and nothing from the country."""
  if nature == 'human':
    return _human(seed, adults, kids, later)
  luck = random.Random(f'{seed} people')
  names = NAMES[:]
  luck.shuffle(names)
  traits = []
  for shares in NATURES[nature]:
    wanted = [c for c, n in shares.items() for _ in range(n)]
    first = [wanted[i * len(wanted) // adults] for i in range(adults)]
    luck.shuffle(first)
    traits.append(first + luck.choices(wanted, k=kids + later))
  views = [v for _ in range(len(names) // len(VIEWS) + 1) for v in luck.sample(VIEWS, len(VIEWS))]      # every cast has about the same mix
  out = []
  for i, name in enumerate(names[:adults + kids + later]):
    character, sharing, honesty = (x[i] for x in traits)
    parts = [CHARACTERS[character], SHARING[sharing], HONESTY[honesty], luck.choice(DRIVES), views[i], luck.choice(NERVES)]
    out.append(Person(name, character, ' '.join(p.format(n=name.split()[0]) for p in parts if p), round(luck.uniform(0.8, 1.25), 2), round(luck.gauss(74, 7), 1), sharing=sharing, honesty=honesty))
  return _families(out, luck, adults, kids)


def _human(seed, adults, kids, later):
  """The same shares for what people want, share and tell as in `measured`, and more traits on top: greed, ego, diligence, duty, health and talent."""
  luck = random.Random(f'{seed} human people')
  names = NAMES[:]
  luck.shuffle(names)

  def deal(shares):
    wanted = [c for c, n in shares.items() for _ in range(n)]
    first = (wanted + [''] * adults)[:adults]
    luck.shuffle(first)
    return first + luck.choices(wanted + [''] * (14 - len(wanted)), k=kids + later)

  wants, sharing, honesty = (deal(s) for s in NATURES['measured'])
  traits = {t: deal({c: n for c, (_, n) in kinds.items()}) for t, kinds in TRAITS.items()}
  if luck.random() > 0.63:                       # 4.5% of 14 people are 0.63 people
    traits['cold'][:adults] = [''] * adults
  views = [v for _ in range(len(names) // len(VIEWS) + 1) for v in luck.sample(VIEWS, len(VIEWS))][:adults + kids + later]
  _sort_out([wants, sharing, honesty, views, *traits.values()], luck, (range(adults), range(adults, adults + kids + later)))
  out = []
  for i, name in enumerate(names[:adults + kids + later]):
    mine = {t: v[i] for t, v in traits.items() if v[i]}
    talent = round(min(1.4, max(0.7, luck.gauss(1.0, 0.14))), 2)
    parts = [CHARACTERS[wants[i]], *(TRAITS[t][mine[t]][0] for t in ('greed', 'ego', 'cold') if t in mine), SHARING[sharing[i]], HONESTY[honesty[i]], *(TRAITS[t][mine[t]][0] for t in ('work', 'duty', 'charm', 'health') if t in mine),
             TALENTED if talent >= 1.14 else SLOW if talent <= 0.86 else '', views[i], luck.choice(NERVES)]
    frail = 'health' in mine
    out.append(Person(name, wants[i], ' '.join(p.format(n=name.split()[0]) for p in parts if p), talent, round(luck.gauss(74, 7) - 6 * frail, 1), sharing=sharing[i], honesty=honesty[i], traits=mine, frail=frail, seeks=wants[i] == 'power',
                      health=62.0 if frail else 90.0))
  return _families(out, luck, adults, kids)


def _sort_out(lists, luck, groups):
  """Two people swap a trait where it contradicts something else about one of them. The shares stay as they are."""
  def clashes(i):
    has = {x[i] for x in lists if x[i]}
    return sum(len(a & has) * len(b & has) for a, b in CLASH)

  for group in groups:
    for _ in range(40):
      bad = [i for i in group if clashes(i)]
      if not bad:
        break
      for i in bad:
        for x in luck.sample(lists[1:], len(lists) - 1):       # what somebody wants stays
          before = clashes(i)
          for j in luck.sample(list(group), len(group)):
            both = clashes(i) + clashes(j)
            x[i], x[j] = x[j], x[i]
            if clashes(i) + clashes(j) < both and clashes(i) < before:
              break
            x[i], x[j] = x[j], x[i]


def _families(out, luck, adults, kids):
  grown, young = out[:adults], out[adults:adults + kids]
  for i, p in enumerate(grown):
    p.born, p.age, p.schooled = True, luck.randrange(22, 60, 1), luck.choice((1, 2, 3))
    p.skill = skill(p)
  pairs = [(grown[i], grown[i + 1]) for i in range(0, 8, 2)]
  for a, b in pairs:
    b.age = max(22, min(62, a.age + luck.randrange(-4, 5)))
    a.partner, b.partner = b.name, a.name
  for i, k in enumerate(young):
    a, b = pairs[i % len(pairs)]
    k.born, k.parents = True, (a.name, b.name)
    k.age = luck.randrange(1, max(2, min(19, min(a.age, b.age) - 20)))
    k.schooled, k.fed = max(0, (k.age - 5) // 4), [1.0]
    a.children.append(k.name)
    b.children.append(k.name)
  return out


def skill(p):
  """How well somebody works: talent, school, and enough to eat as a child."""
  fed = sum(p.fed) / len(p.fed) if p.fed else 1.0
  return round(p.talent * (0.75 + 0.35 * min(3, p.schooled) / 3 + 0.1 * min(1.5, p.extra) / 1.5) * (0.8 + 0.2 * fed), 3)
