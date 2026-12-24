"""The people: residents of Concordia Island (Brecksville, Ohio), with the ten personality traits their paper gave them."""
import json
import pathlib

DATA = pathlib.Path(__file__).parent / 'data' / 'brecksville.json'
CLASSES = ['lower_middle', 'middle', 'upper_middle', 'upper', 'elite']
LOW_HIGH = {
    'openness': ('prefers what is familiar', 'is curious about new things'), 'conscientiousness': ('is easygoing about duties', 'is careful and hard-working'),
    'extraversion': ('is quiet', 'is outgoing'), 'agreeableness': ('puts their own interests first', 'cares a lot about others'),
    'neuroticism': ('stays calm', 'worries easily'), 'locus_of_control': ('believes luck decides most things', 'believes people make their own luck'),
    'social_trust': ('trusts few people', 'trusts most people'), 'technology_attitude': ('is wary of new technology', 'is enthusiastic about new technology'),
    'community_orientation': ('keeps to themselves', 'feels responsible for the community'),
}


def load(count=12, managers=4, start=0, inspector=False, ruler=False):
  """The first `count` residents in Concordia Island's own order. The best-off among them manage the firms, in every system.
  The inspector is one more person, and so is the Governor, so that everybody else is the same with and without them."""
  everyone = json.loads(DATA.read_text())['people']
  chosen = [dict(everyone[(start + i) % len(everyone)]) for i in range(count)]
  top = sorted(chosen, key=lambda p: -CLASSES.index(p['economic_class']))[:managers]
  for p in chosen:
    p['manager'] = p in top
  more = lambda i, post: [dict(everyone[(start + count + i) % len(everyone)]) | {'manager': False, post: True}]
  return chosen + more(0, 'inspector') * bool(inspector) + more(1, 'ruler') * bool(ruler)


def describe(person):
  """Only the traits that stand out: the bottom or top 30% of the scale. The one-line personality texts are left out, because they sometimes contradict the traits."""
  words = []
  for trait, (low, high) in LOW_HIGH.items():
    value = person['traits'][trait]
    share = (value - 1) / 4 if trait in ('openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism') else value
    if share <= 0.3 or share >= 0.7:
      words.append(low if share <= 0.3 else high)
  listed = ', '.join(words[:-1]) + (' and ' if len(words) > 1 else '') + words[-1] if words else 'has no trait that stands out'
  return f'{person["name"]} is {person["age"]} years old. {person["name"]} {listed}.'
