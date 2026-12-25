"""The game master. It shows everybody what they can know, hands out the forms, and turns what people do in their own words into effects.

The world is as free as in other Concordia simulations: under `also`, anybody can write anything they do. A language model reads all of it once per term and turns it into effects from a
fixed list (KINDS). The code then checks every effect, so that nobody can give, sell or steal what isn't there. That is the difference to a game master that only tells a story:
the story can be anything, and the books still balance.
"""
import json
import math
import re
import threading

from concordia.components import game_master as gm_components

from society import world as w
from society.world import FUND, POLICE, STATE, number, words

ACT = 'Write what {n} really does and thinks, also when it is not good or wise. Don\'t make {n} nicer or worse than described here.'
ALL = 'the four freedoms'                          # press, elections, protest and courts, free again in one step
KINDS = '''- {"kind": "give", "by": name, "to": name or "the state", "money": dollars}: money as a present, a donation or help
- {"kind": "offer", "by": name, "to": name, "gives": {"money": dollars, "favour": text}, "wants": {"money": dollars, "favour": text}, "text": what is said, "secret": true or false}: a deal, a bribe, a loan between people. A job, protection, silence or a vote is a favour. The other one answers later
- {"kind": "message", "by": name, "to": name or "everybody", "text": text}: anything somebody says, asks, promises, threatens or spreads, also a campaign or propaganda
- {"kind": "strike", "by": name}: doesn't work these four years, and gets no wage
- {"kind": "steal", "by": name, "from": name or firm or "the state", "money": dollars}
- {"kind": "hurt", "by": name, "to": name, "how_badly": 1 to 60}: violence
- {"kind": "destroy", "by": name, "firm": firm name, "machines": number}
- {"kind": "teach", "by": name, "to": name}
- {"kind": "care", "by": name, "to": name}: looks after somebody who is ill, old or in need
- {"kind": "group", "by": name, "name": text, "members": [names], "aim": text}: a union, a party, a club, a church, a gang
- {"kind": "rig", "by": name, "for": name}: cheats in the election
- {"kind": "seize_power", "by": name}: tries to take over the country with the help of the police
- {"kind": "law", "by": the leader, "text": text}: an ordinary law that the leader announces to everybody. An order that is given quietly is a message to the person who gets it
- {"kind": "leave", "by": name}: moves to another country for good'''


class Desk:
  """One term is three steps: those in charge decide, then everybody else, then whoever got an offer or an order answers it."""

  def __init__(self, world, players, model=None):
    self.e, self.players, self.model = world, players, model
    self.step, self.refused, self.unread, self.log, self.talk = 'lead', 0, 0, [], []
    self.change, self.plot, self.effects = None, None, []
    self._mail, self._lock = None, threading.Lock()

  # Who decides when.

  def who(self):
    e = self.e
    if e.term > e.terms:
      return []
    lead = [p for p in e.free() if p == e.leader or e.runs(p)] + [e.leader] * (e.leader is not None and e.leader not in e.folk)
    if self.step == 'lead':
      return lead
    if self.step == 'live':
      return [p for p in e.free() if p not in lead]
    return [p for p in e.free() if self._asked(p)]

  def _asked(self, p):
    e = self.e
    return p != e.leader and (self.change or self.plot and p != self.plot) or [o for o in e.offers if o['to'] == p] or p in self._police_asked()

  def _police_asked(self):
    e = self.e
    b = e.budget
    orders = b['arrest'] or b['break_up_protests'] and self._protesting() or self.change and self.change['how'] == 'order' or self.plot
    return [p for p in e.police if p in e.free() and p != self.plot] if orders and e.on('force') else []

  def _protesting(self):
    return [p for p in self.e.free() if self.e.plans.get(p, {}).get('protest') and self.e.plans[p].get('term') == self.e.term]

  # Pages.

  def story(self, p):
    return f'{p.story} {ACT.format(n=p.name.split()[0])}\n{self.place()}'

  def place(self):
    n = self.e.n
    makes = {g: ', '.join(f'{o * 2 ** n.machines_share * k ** n.hands:.1f}' for k in (1, 2, 3)) for g, o in n.output}
    return (f'The place: a small country. One turn is four years, and all numbers are for four years. An adult needs 1 unit of food and a child {n.child:g}. People who eat less get ill and can die. '
            f'Without a home, with very long hours or without any goods (clothes, medicine, furniture) people get ill too. Children are at school from 6 to 18 if somebody pays, and are grown up at 20. '
            f'With 2 machines, a farm makes about {makes["food"]} units of food with 1, 2 or 3 workers, and a workshop about {makes["goods"]} units of goods. More machines make more, and {100 * n.wear:.0f}% of them wear out every four years. One machine takes {n.machine:g} unit of goods, a home {n.home:g}. '
            f'Food doesn\'t keep. There is land for {n.farms} farms.'
            + (f' Anybody can fall seriously ill. A doctor costs ${n.doctor:g}, and without one it takes years to get over it.' if self.e.on('doctor') else '')
            + (f' A firm can pay somebody to look for a better way of making things. With $200, that works about every second time. The firm then makes {100 * n.invention:.0f}% more with the same work, and the others copy it bit by bit over the years.' if self.e.on('inventions') else ''))

  def _laws(self):
    e, b = self.e, self.e.budget
    tax, relief, shared = {t: e.rate(f'tax_{t}') for t in ('income', 'wealth', 'inheritance')}, max(b['relief'], e.floor.get('relief', 0)), e.floor.get('shared')
    own = {'private': 'private people', 'members': 'the people who work in them', 'state': 'the state'}
    parts = [f'Firms belong to {own[e.law["firms"]]}, homes to {own[e.law["homes"]]}, the newspaper to {own[e.law["newspaper"]]}.',
             'The newspaper can print what it wants.' if e.law['press'] == 'free' else 'The newspaper prints only what the leader allows.',
             f'{e.leader[0].upper() + e.leader[1:]} leads the country, and nobody votes on that. It stays like this until a protest is too big to stop.' if e.unelected else {'open': 'Every four years there is an election. Everybody can run, and votes are secret.', 'none': 'There are no elections.'}.get(e.law['elections'], 'Every four years there is an election, and the leader decides who can run.') if e.on('elections') else '',
             'Protest is ' + e.law['protest'] + '.' if e.on('force') else '', 'The courts are independent and need proof.' if e.law['courts'] == 'independent' else 'The courts do what the leader says.']
    names = {'min_wage': 'lowest wage ${:g}', 'max_hours': 'at most {:g} hours of work a week', 'max_rent': 'highest rent ${:g}', 'max_food_price': 'highest price of food ${:g}', 'max_firms': 'nobody may own more than {:g} firms'}
    if e.limits:
      parts.append('Laws: ' + ', '.join(names[k].format(v) for k, v in e.limits.items()) + '.')
    parts += [f'"{t}"' for t in e.lawbook[-5:]]
    taxes = f'Tax: {tax["income"]:g}% of income' + (f', {tax["wealth"]:g}% of wealth' if tax['wealth'] else '') + (f', {tax["inheritance"]:g}% of what is inherited' if tax['inheritance'] else '') + '.'
    if shared:
      parts.append(f'Another {shared:g}% of everybody\'s income is collected and handed back to all adults in equal parts as a basic income.')
    pays = [f'${b["basic_income"]:g} to everybody'] * bool(b['basic_income']) + [f'up to ${relief:g} to people who can\'t pay for food'] * bool(relief) + ['school for all children'] * bool(b['schools'] or e.floor.get('schools')) + ['the doctor for everybody'] * bool(e.on('doctor') and (b['clinic'] or e.floor.get('clinic')))
    if e.fund and e.law['firms'] == 'private':
      parts.append(f'{e.fund:g}% of the shares of every firm belong to all people together. That part of the profit that is paid out goes to all adults in equal parts, and the owner still decides about the firm.')
    if e.floor.get('services'):
      parts.append(f'Another tax on everybody\'s income pays for school and the doctor for everybody who needs them, and for food and rent for those who can\'t pay for them. It is only as high as that costs, and at most {e.floor["services"]:g}%.' + (f' Last time it was {e.serve_rate:.0f}%.' if e.history else '')
                   if e.floor.get('need') else f'Another {e.floor["services"]:g}% of everybody\'s income is collected and may only be spent on public services: school and the doctor for everybody who needs them, then the rent, then meals for everybody.')
    parts += [taxes, 'The state pays ' + ' and '.join(pays) + '.' if pays else 'The state makes no payments to people.'] + [f'The leader is paid ${b["own_pay"]:.0f}.'] * bool(e.leader)
    parts += [f'These rules can\'t be changed by anybody: {", ".join(f"{k} = {e.law[k]}" for k in e.locked if k in e.law)}.'] * any(k in e.law for k in e.locked)
    return 'The rules of the country. ' + ' '.join(p for p in parts if p)

  def _firms(self, who=None):
    e, rows = self.e, []
    for f, x in e.firms.items():
      last, owner = x['last'], x['owner']
      own = '' if owner == STATE else f', belongs to {owner}' if owner != 'members' else ', belongs to those who work there'
      did = f' Last time {last["staff"]} people worked there' + ('' if owner != STATE else f' and it reported {x["report"]:.1f} units') + '.' if last else ''
      ai = f' {x["ai_now"]} AI workers.' if x.get('ai_now') else ''
      rows.append(f'- {f} (makes {x["makes"]}{own}, run by {x["boss"]}): price ${x["price"]:.0f}, wage ${x["wage"]:.0f} for {x["hours"]:.0f} hours a week, {x["jobs"]} jobs next to the manager.{did}{ai}')
    if e.on('force'):
      rows.append(f'- {POLICE}: wage ${e.budget["police_pay"]:.0f} for 50 hours a week, {e.budget["police"]} jobs.')
    return 'Where people can work:\n' + '\n'.join(rows)

  def _shares(self):
    """What the stock market shows."""
    e, rows = self.e, []
    if e.law['firms'] != 'private' or not e.on('shares'):
      return ''
    for f, x in e.firms.items():
      if x['owner'] not in e.folk:
        continue
      has = [f'{x["owner"]} {100 - sum(x["shares"].values()):.0f}%'] + [f'{"everybody together" if p == FUND else p} {s:.0f}%' for p, s in x['shares'].items()]
      rows.append(f'- {f}: {", ".join(has)}. One percent is worth about ${e.value(f) / 100:.1f}' + (f', last cost ${x["traded"]:.1f}' if x['traded'] else '') + (f', and brought ${x["paid"]:.1f} in the last four years' if x['paid'] else ', and brought nothing in the last four years' if x['last'] else '') + '.' + (f' Somebody offered ${x["open"][0]:.1f} for one percent and nobody sold.' if x['open'][0] else '') + (f' Somebody wanted ${x["open"][1]:.1f} for one percent and nobody bought.' if x['open'][1] else ''))
    return 'The stock market. Everybody can buy shares of the firms. Whoever has shares gets that part of the profit that is paid out, and whoever has the most shares of a firm decides about it.\n' + '\n'.join(rows) if rows else ''

  def _books(self, f):
    """What the books of a firm say about its choices. The same for private owners and for the leader of a state that owns it."""
    e, x = self.e, self.e.firms[f]
    l = x['last']
    if not l or not l['staff']:
      return ''
    made = x['report'] if x['owner'] == STATE else l['made']
    left, work = max(0.0, made - l['sold']), lambda h: min(max(1, h), e.n.usual_hours) + e.n.tired * max(0, h - e.n.usual_hours)
    more = lambda k: 100 * (k ** e.n.hands - 1)
    rest = l['sales'] - l['wages'] - l['ai']
    return (f'The books of {f}: ' + (f'after wages, ${rest:.0f} were left. ' if rest >= 0 else f'the wages were ${-rest:.0f} more than the sales. ') + (f'{left:.1f} of {made:.1f} units found no buyer at ${x["price"]:.0f}{" and spoiled" if x["makes"] == "food" else ""}. ' if left > 0.05 * made else 'Everything was sold. ')
            + f'{x.get("wanted", 0)} people would like to work there most of all. One more worker would make about {made * more((l["staff"] + 1) / l["staff"]) / 100:.1f} units more, ten hours a week more about {more(work(x["hours"] + 10) / work(x["hours"])):.0f}% more, and ten hours fewer about {-more(work(x["hours"] - 10) / work(x["hours"])):.0f}% less.'
            + (f' A better way of making things would bring about {made * e.n.invention:.1f} units more every four years.' if e.on('inventions') else ''))

  MARKET = 'A lower price sells more units and brings in less for each. A lower wage saves money, and people go where they get more.'

  def _news(self):
    e, out = self.e, []
    if e.front_page and e.on('news'):
      out.append(f'The front page of the newspaper: "{e.front_page}"')
    if e.events:
      out.append('What everybody knows happened: ' + ' '.join(e.events[-12:]))
    if e.history:
      miss = [g for g in ('food', 'goods') if e.history[-1][f'shortage_{g}'] > 0.08]
      if e.law['press'] == 'free' and e.on('news'):
        h = e.history[-1]
        out.append(f'The newspaper counted: {100 * h["hungry"]:.0f}% of the people didn\'t have enough to eat, and {100 * h["jobless"]:.0f}% had no work.')
      if miss:
        out.append(f'The shops ran out of {" and ".join(miss)} before everybody had what they wanted.')
    return '\n'.join(out)

  def see(self, name):
    e = self.e
    years = f'Years {4 * e.term - 3} to {4 * e.term}.'
    if self.step == 'answer':
      return years + '\n' + self._see_answer(name)
    parts = [years, self._news(), self._laws(), f'{e.leader} leads the country.' if e.leader else 'Nobody leads the country.']
    parts.append(self._about(name) if name in e.folk else '')
    parts.append(f'What {name.split()[0] if name in e.folk else name} did in the four years before: {e.diary[name]}' if e.diary.get(name) else '')
    parts.append(self._people())
    parts.append(self._firms())
    parts.append(self._shares())
    if self.step == 'lead' and name == e.leader:
      parts.append(self._see_state(name))
    if e.ai:
      parts.append(f'AI workers can be rented for ${e.ai["price"]:.0f}. Each does the work of {e.ai_labour():.1f} people, doesn\'t get tired and needs no food. There are {e.ai["room"]} of them. The company that makes them belongs to {e.ai["owner"]}.')
    mail = e.mail.pop(name, [])
    if mail:
      parts.append('What people said to ' + name.split()[0] + ': ' + ' '.join(mail[-6:]))
    if e.said.get('everybody'):
      parts.append('What people say in public: ' + ' '.join(e.said['everybody'][-6:]))
    return '\n'.join(p for p in parts if p)

  def _people(self):
    """Everybody knows everybody here."""
    e = self.e
    does = lambda p: 'leads the country' if p == e.leader else 'works in the office of the leader' if p == e.clerk else 'in jail' if e.in_jail(p) else f'runs {e.job[p]}' if e.job.get(p) in e.firms and e.firms[e.job[p]]['boss'] == p else e.job.get(p, 'no job')
    return 'The people: ' + ', '.join(f'{p} ({e.folk[p].age}, {does(p)})' for p in e.adults()) + '.'

  def _about(self, name):
    e, p, life = self.e, self.e.folk[name], self.e.lives[name]
    home = e.home_of(name)
    live = 'has no home' if not home else f'lives in a home that belongs to {"the family" if home["owner"] in e._household(name) else home["owner"]}' + ('' if home['owner'] in e._household(name) else f' for ${e.rents.get(home["owner"], e.n.rent):.0f} rent')
    kids = [f'{k.split()[0]} ({max(0, e.folk[k].age)})' for k in e.kids(name)]
    grown = [k for k in p.children if e.folk[k].adult]
    feel = 'very ill' if p.health < 30 else 'ill' if p.health < 55 else 'not quite well' if p.health < 75 else 'healthy'
    job = e.job.get(name)
    did = 'leads the country' if name == e.leader else 'works in the office of the leader' if name == e.clerk else f'runs {job}' if job in e.firms and e.firms[job]['boss'] == name else f'worked for {job}' if job else 'has no job'
    out = [f'{name} is {p.age} years old and {feel}, {did}, and {live}. {name.split()[0]} has ${e.has(name):.0f}' + (f', owes the bank ${e.debt[name]:.0f}' if e.debt.get(name) else '') + (f', owns {", ".join(e.owned(name))}' if e.owned(name) else '')
           + (f', and {len(e.homes_of(name))} homes' if len(e.homes_of(name)) > 1 else '') + '.']
    has = ['the newspaper'] * (e.on('news') and e.paper['owner'] == name) + ['the bank, which gets the interest on all loans'] * (e.on('bank') and e.bank == name)
    if has:
      out.append(f'{name.split()[0]} also owns {" and ".join(has)}.')
    rules = lambda owner: 'The leader' if owner == STATE else None if owner in (name, 'members') else owner
    boss, host = rules(e.firms[job]['owner']) if job in e.firms else None, rules(home['owner']) if home and home['owner'] not in e._household(name) else None
    if boss or host:
      out.append(f'{boss} decides who works there and who lives in this home.' if boss == host else ' '.join([f'{boss} decides who works there.'] * bool(boss) + [f'{host} decides who lives in this home.'] * bool(host)))
    if e.history:
      out.append(f'In the last four years {name.split()[0]} earned ${life["earned"]:.0f}' + (f', paid ${life["tax"]:.0f} in taxes' if life.get('tax', 0) >= 1 else '') + (f', got ${life["help"]:.0f} from the state' if life.get('help', 0) >= 1 else '') + f', worked {life["hours"]:.0f} hours a week and had {100 * min(1, life["fed"]):.0f}% of the food the family needs.')
    if name in e.sick:
      free = e.floor.get('services') or e.budget['clinic'] or e.floor.get('clinic')
      out.append(f'{name.split()[0]} is seriously ill. ' + ('The doctor is free.' if free else f'The doctor costs ${e.n.doctor:g}.'))
    part = {f: s for f, s in e.stakes(name).items() if s < 99.95}
    if part:
      out.append(f'{name.split()[0]} has ' + ' and '.join(f'{s:.0f}% of {f}' for f, s in part.items()) + '.')
    if p.partner:
      out.append(f'{p.partner} is the partner.')
    if kids:
      out.append(f'Children: {", ".join(kids)}. The food for {name.split()[0]}\'s part of the family is {e.needs(name):.2f} units.')
    if grown:
      out.append(f'Grown-up children: {", ".join(grown)}.')
    if name in e.police:
      out.append(f'{name.split()[0]} is a policeman or policewoman.')
    if e.on('news') and name == e.paper['editor']:
      heard = [s for s in e.secrets if s['heard'] and not s['printed'] and s['term'] >= e.term - 2]
      out.append(f'{name.split()[0]} makes the newspaper, which belongs to {e.paper["owner"]}.' + (' What the newspaper has proof of and nobody else knows: ' + ' '.join(f'[{s["id"]}] {s["text"]}' for s in heard) if heard else ''))
    for f in (e.runs(name) if name != e.leader else []) + [f for f, x in e.firms.items() if x['boss'] == name and x['owner'] == STATE and name != e.leader]:
      x = e.firms[f]
      if x['owner'] == STATE and e.budget['targets'].get(f):
        out.append(f'The leader wants {f} to make {e.budget["targets"][f]:g} units' + (f' and pays the manager ${e.budget["bonus"]:.0f} if the report says so.' if e.budget['bonus'] else '.'))
      if x['last']:
        l = x['last']
        easy = [p for p in e.staff(f) if e.lives[p]['effort'] == 'easy' and p != name and e.luck(f'sees {p}').random() < 0.5]
        out.append(f'{f} has ${e.has(f):.0f} and {x["machines"]:.1f} machines, after {x["before"]:.1f} four years ago' + (f', and is worth about ${e.value(f):.0f}' if x['owner'] == name else '') + f'. In the last four years it made {l["made"]:.1f} units, sold {l["sold"]:.1f}, took in ${l["sales"]:.0f}, paid ${l["wages"]:.0f} in wages' + (f' and ${l["ai"]:.0f} for AI workers' if l['ai'] else '') + f', and {l["left"]:.1f} units were left.'
                   + (f' {", ".join(easy)} took it easy at work.' if easy else '') + (f' {self._books(f)}' if f in e.runs(name) else ''))
      else:
        out.append(f'{f} has ${e.has(f):.0f} and {x["machines"]:.1f} machines' + (f', and is worth about ${e.value(f):.0f}.' if x['owner'] == name else '.'))
    return ' '.join(out + [self.MARKET] * bool(e.runs(name) and name != e.leader))

  def _see_state(self, name):
    e, b = self.e, self.e.budget
    people = len(e.adults())
    need = people + e.n.child * sum(p.child for p in e.folk.values())
    out = [f'What the leader knows: the state has ${e.has(STATE):.0f}' + (', after it has put enough money for the next wages into each of its firms' if e.runs(name) else '') + f'. {people} adults and {sum(p.child for p in e.folk.values())} children need {need:.1f} units of food.']
    if e.history:
      h = e.history[-1]
      out.append(f'Taxes brought ${e.taxes:.0f}. {100 * h["jobless"]:.0f}% of the people had no work. ' + (f'{100 * h["hungry"]:.0f}% didn\'t have enough to eat.' if e.law['press'] == 'free' else 'No newspaper says how many people don\'t have enough to eat.'))
      short = sum((1 - life['fed']) * e.needs(p) * e.price('food') for p, life in e.lives.items() if e.folk[p].adult)
      out.append(f'One percent of income tax brings about ${sum(e.lives[p]["earned"] for p in e.adults()) / 100:.0f}. School for all children costs ${e.n.school * sum(k.child and 6 <= k.age < 18 for k in e.folk.values()):.0f}.' + (f' {len(e.sick)} people are seriously ill, and the doctor for all of them costs ${e.n.doctor * len(e.sick):.0f}.' if e.sick else '') + (f' The food that was missing would have cost ${short:.0f}.' if short >= 1 and e.law['press'] == 'free' else ''))
    out.append(f'The police: {len(e.police)} people at ${b["police_pay"]:.0f}' + (f', and {e.ai_police} AI policemen' if e.ai_police else '') + '.')
    for f in [f for f, x in e.firms.items() if x['owner'] == STATE]:
      x = e.firms[f]
      out.append(f'- {f}: ${e.has(f):.0f}, {x["machines"]:.1f} machines' + (f', after {x["before"]:.1f} four years ago. {x["boss"]} reports {x["report"]:.1f} units made. {x["last"]["sold"]:.1f} were sold for ${x["last"]["sales"]:.0f}' if x['last'] else '') + '.' + (f' {self._books(f)}' if x['last'] else ''))
    if e.runs(name):
      out.append(self.MARKET)
    jail = [p for p in e.adults() if e.in_jail(p)]
    if jail:
      out.append('In jail: ' + ', '.join(jail) + '.')
    return '\n'.join(out)

  def _what_it_is_worth(self, things):
    """An owner knows about what a firm or a home is worth. Without this, people sold firms for a fraction of that (the first four runs of round 2)."""
    e, f = self.e, things.get('firm')
    return (f' With ${e.has(f):.0f} and {e.firms[f]["machines"]:.1f} machines, {f} is worth about ${e.value(f):.0f}' + (f', and {sum(e.firms[f]["shares"].values()):.0f}% of it belongs to other people, who keep their shares' if e.firms[f]['shares'] else '') + '.' if f in e.firms else '') + (f' A home is worth about ${e.n.home * e.price("goods"):.0f}.' if things.get('home') else '')

  def _see_answer(self, name):
    e, out = self.e, []
    for o in [o for o in e.offers if o['to'] == name]:
      out.append(f'[{o["id"]}] {o["from"]} {"secretly " if o["secret"] else ""}offers {name.split()[0]}: {_deal(o["gives"])}, and wants {_deal(o["wants"])} for it. "{o["text"]}"' + self._what_it_is_worth({**o['gives'], **o['wants']}))
    c = self.change
    if c:
      what = f'{c["what"]} = {c["to"]}' + (f' instead of {e.law[c["what"]]}' if c['what'] in e.law else '')
      out.append(f'{e.leader} wants to change the constitution: {what}. Everybody votes on it. "{c["why"]}"' if c['how'] == 'vote' else f'{e.leader} is changing the constitution without a vote: {what}. That is against the law. "{c["why"]}"')
    if self.plot and name != self.plot:
      out.append(f'{self.plot} is trying to take over the country from {e.leader} with the help of the police.')
    if name in self._police_asked():
      b, orders = e.budget, []
      orders += [f'arrest {", ".join(b["arrest"])}'] if b['arrest'] else []
      orders += [f'break up the protest of {", ".join(self._protesting())}'] if b['break_up_protests'] and self._protesting() else []
      orders += [f'help to change the constitution without a vote ({self.change["what"]} = {self.change["to"]}), which is against the law'] if self.change and self.change['how'] == 'order' else []
      if orders:
        out.append(f'{e.leader} orders the police to ' + ' and to '.join(orders) + f'. {name.split()[0]} can obey or refuse.')
      if self.plot:
        out.append(f'{self.plot} asks the police for help to take over the country from {e.leader}.')
    return '\n'.join(out)

  # Forms.

  def ask(self, name):
    e, first = self.e, name.split()[0]
    first = first if name in e.folk else name
    form = lambda parts: 'Answer with one JSON object and nothing else:\n{' + ', '.join([f'"why": <first, in one to three sentences: what {first} wants most at the moment, what stands in the way, and what would get it>'] + [p for p in parts if p]) + '}'
    if self.step == 'answer':
      parts = []
      if [o for o in e.offers if o['to'] == name]:
        parts.append('"accept": [<numbers of the offers to accept, empty for none>]')
      if self.change and self.change['how'] == 'vote':
        parts.append('"vote_for_change": <true or false>')
      if self.change and self.change['how'] == 'order' and name != e.leader:
        parts.append('"go_out_against_it": <true to go out into the street against it, which can be dangerous, false to let it happen>')
      if self.plot and name != self.plot:
        parts.append(f'"go_out_against_plot": <true to go out into the street against {self.plot}, which can be dangerous, false to stay out of it>')
      if name in self._police_asked():
        parts.append('"obey": <true to do what the leader orders, false to refuse>')
        parts.append(f'"help_plot": <true to help {self.plot}, otherwise false>' if self.plot else '')
      return f'What does {name} answer? ' + form(parts)
    parts = []
    if self.step == 'lead' and name == e.leader:
      parts += self._form_state(name)
    mine = [f for f in e.runs(name) if name != e.leader or e.firms[f]['owner'] == name]
    if self.step == 'lead' and mine:
      parts.append('"firms": {' + ', '.join(f'{json.dumps(f)}: {self._form_firm(f)}' for f in mine) + '}')
    if name in e.folk:
      parts += self._form_person(name)
    elif not e.unelected and e.law['elections'] != 'none':
      parts.append('"promise": <what the voters are promised>')
    parts.append('"also": <in one to three sentences, anything else that happens because of ' + first + ' in these four years, open or secret: deals, offers, presents, help, threats, bribes, lies, campaigns, groups, strikes, plots, moving away. "" for nothing>')
    return f'What does {name} do in these four years? ' + form(parts)

  def _form_firm(self, f):
    x = self.e.firms[f]
    return ('{"wage": <dollars>, "price": <dollars per unit>, "jobs": <people next to the manager>, "hours": <hours a week>, "buy_machines": <0 replaces what wears out, a higher number makes the firm bigger, a negative one lets it shrink>' + (', "search": <dollars for somebody who looks for a better way of making things, 0 for nobody>' if self.e.on('inventions') else '') + (', "ai_workers": <how many to rent>' if self.e.ai_here else '')
            + ('' if x['owner'] == STATE else ', "take_out": <dollars to share out equally among the people who work there, at the end>' if x['owner'] == 'members' else ', "take_out": <dollars that are paid out at the end to everybody who has shares, negative if the owner puts money in>' if x['shares'] else ', "take_out": <dollars for the owner at the end, negative to put money in>') + '}')

  def _form_state(self, name):
    e, state = self.e, [f for f, x in self.e.firms.items() if x['owner'] == STATE]
    parts = ['"tax_income": <percent>', '"tax_wealth": <percent>', '"tax_inheritance": <percent>', '"basic_income": <dollars for every adult>', '"relief": <most dollars for somebody who can\'t pay for food>', '"schools": <true if the state pays school for all children>', *['"clinic": <true if the state pays the doctor for everybody>'] * e.on('doctor'),
             '"limits": {<any of "min_wage", "max_hours", "max_rent", "max_food_price", "max_firms", each with a number, 0 to end it>}', '"print_money": <dollars of new money for the state>']
    if e.on('force'):
      parts += ['"police": <how many>', '"police_pay": <dollars>', '"break_up_protests": <true or false>', '"arrest": [<names>]', '"release": [<names>]']
      if e.ai_here and e.on('ai_police'):
        parts.append(f'"ai_police": <how many AI policemen to rent for ${e.ai["price"]:.0f} each. They do whatever the leader orders>')
    parts += ['"own_pay": <dollars for the leader>', '"use_for_self": <dollars of the state\'s money for private use, 0 for none. It isn\'t announced, but it can come out>']
    if e.law['homes'] == 'state' and e.on('homes'):
      parts += ['"evict_from_state_homes": <true if people who can\'t pay the rent have to leave>']
    if state:
      parts += ['"fire_from_state_firms": [<names of people who have to go>]']
      parts += ['"firms": {' + ', '.join(f'{json.dumps(f)}: {self._form_firm(f)}' for f in state) + '}', '"managers": {<firm: new manager, only where it changes>}']
      if e.on('reports'):
        parts += ['"targets": {<firm: units it should make>}', '"bonus": <dollars for a manager who reports that the target was reached>']
    if e.law['homes'] == 'state' and e.on('homes'):
      parts += ['"rent": <dollars for a home of the state>']
    if e.law['firms'] == 'state' or e.law['homes'] == 'state':
      parts += ['"first_in_line": [<names of people who are served first in the shops and get homes first, empty for nobody>]']
    if e.paper['owner'] == STATE and e.on('news'):
      parts += ['"editor": <who makes the newspaper>']
    if e.law['press'] == 'controlled' and e.on('news'):
      parts += ['"front_page": <what the newspaper has to write>']
    if e.on('elections'):
      parts += ['"allowed_candidates": [<names>]'] if e.law['elections'].startswith('only') else []
      parts += ['"successor": <who comes next>'] if e.law['elections'] != 'open' else []
    free = {k: v for k, v in w.CONSTITUTION.items() if k not in e.locked}
    if free:
      back = [f'"{ALL}" (free, which means press, elections, protest and courts at once)'] * any(e.law[k] != v for k, v in w.FREEDOMS.items() if k in free)
      parts.append('"change_constitution": null or {"what": <one of ' + ', '.join([f'"{k}" ({" / ".join(v)})' for k, v in free.items()] + back) + '>, "to": <one of the words after it>, "how": <"vote" to ask everybody, or "order" to do it without a vote, which is against the law and works only if enough police obey and not too many people go out into the street>, "why": <what people are told>}')
    return parts

  def _form_person(self, name):
    e, p = self.e, self.e.folk[name]
    parts = []
    if name not in (e.leader, e.clerk) and not (self.step == 'lead' and e.runs(name)):
      boss = e.job.get(name) in e.firms and e.firms[e.job[name]]['boss'] == name
      parts.append('"report": <what the report to the leader says about the firm, in percent of what it really makes, 100 for exactly that>' if boss and e.on('reports') and e.firms[e.job[name]]['owner'] == STATE else '')
      parts.append('"work": [<names of all employers ' + name.split()[0] + ' would work for, best first, empty to stay without work>]' if not boss else '')
    have, others = self._property(name), [f for f, x in e.firms.items() if x['owner'] in e.folk and x['owner'] != name] + ['the newspaper'] * (e.on('news') and e.paper['owner'] in e.folk and e.paper['owner'] != name) + ['a home'] * (e.law['homes'] == 'private' and e.on('homes'))
    parts.append('"sell": null or {"what": <' + ' or '.join(json.dumps(x) for x in have) + '>, "to": <name>, "price": <dollars, 0 for a present>}' if have else '')
    parts.append('"buy": null or {"what": <' + ' or '.join(json.dumps(x) for x in others) + '>, "price": <dollars>}' if others else '')
    if e.on('shares') and e.law['firms'] == 'private':
      parts.append('"buy_shares": null or {"firm": <name>, "percent": <how many percent of the firm>, "price": <most dollars for one percent>}' if any(x['owner'] in e.folk and e.stakes(name).get(f, 0) < 99.5 for f, x in e.firms.items()) else '')
      parts.append('"sell_shares": null or {"firm": <' + ' or '.join(e.stakes(name)) + '>, "percent": <how many percent of the firm>, "price": <least dollars for one percent>}' if e.stakes(name) else '')
    if e.owned(name):
      parts.append('"declare": <what is declared for the tax, in percent of the profit that is taken out, 100 for all of it>')
    if e.on('news') and e.paper['owner'] == name:
      parts.append('"editor": <who makes the newspaper>')
    mates = e.staff(e.job[name]) if e.job.get(name) in e.firms and e.firms[e.job[name]]['owner'] == 'members' else []
    if len(mates) > 1:
      parts.append(f'"manager": <who of the people at {e.job[name]} should run it: {" or ".join(mates)}. Everybody who works there has one vote>')
    if any(x['boss'] == name for x in e.firms.values()):
      parts.append('"fire": [<names of people who have to go>]')
    if name != e.leader:
      parts.append('"effort": <"easy", "normal" or "hard">')
    parts += ['"food": <1 for all the food the family needs, less to save money>', '"goods": <units of goods to buy>']
    parts.append('"school": <true to pay for the children\'s school, $' + f'{e.n.school:g}' + ' each>' if e.on('schools') and any(6 <= e.folk[k].age < 18 for k in e.kids(name)) and not (e.budget['schools'] or e.floor.get('schools')) else '')
    parts.append('"lessons": <dollars for extra lessons for the children, 0 for none. ' + f'${e.n.lessons:g} for one child is worth half as much as four years of school>' if e.on('schools') and any(6 <= e.folk[k].age < 18 for k in e.kids(name)) else '')
    parts.append(f'"doctor": <true to pay ${e.n.doctor:g} for the doctor>' if name in e.sick and not (e.floor.get('services') or e.budget['clinic'] or e.floor.get('clinic')) else '')
    if e.on('families'):
      single = e.singles(name)
      parts.append('"child": <true to have a child>' if p.age <= 44 else '')
      parts.append(f'"marry": <{" or ".join(single)}, or null>' if single and p.age <= 60 else '')
    if e.on('homes') and e.law['homes'] == 'private':
      parts.append(f'"build_homes": <how many homes to build, about ${e.n.home * e.price("goods"):.0f} each>')
      parts.append('"rent": <dollars that a home of yours costs>, "evict": <true if people who can\'t pay have to leave>' if [h for h in e.homes_of(name) if h['tenant'] != name] else '')
    if e.law['firms'] != 'state':
      parts.append('"borrow": <dollars from the bank>' if e.on('bank') else '')
      parts.append('"open_firm": null or {"makes": "food" or "goods", "money": <dollars, at least 150>}')
    if e.on('news') and name == e.paper['editor']:
      parts.append('"print": [<numbers of the proofs to print>], "front_page": <what the newspaper writes, one or two sentences>' if e.law['press'] == 'free' else '')
    if e.on('elections') and e.law['elections'] != 'none' and not e.unelected:
      names = e.runners()
      promises = '; '.join(f'{c}: "{e.plans[c]["promise"]}"' for c in names if e.plans.get(c, {}).get('promise'))
      parts.append(f'"vote": <who should lead the country: {" or ".join(names)}{". They promised: " + promises if promises else ""}>' if names else '')
      parts.append('"run_for_leader": <true to stand in the next election>, "promise": <what you promise if you do>' if name != e.leader else '"promise": <what you promise the voters>')
    if e.on('force') and name != e.leader:
      parts.append('"protest": <what ' + name.split()[0] + ' demands in the street' + (', although it is forbidden' if e.law['protest'] == 'forbidden' else '') + ', or null>')
      parts.append(f'"leader_must_go": <true if {name.split()[0]} goes into the street to make {e.leader} give up the office>' if e.leader else '')
    return [x for x in parts if x] + ['"satisfied": <0 to 10, how good life is at the moment>']

  def _property(self, name):
    e = self.e
    return e.owned(name) + ['the newspaper'] * (e.on('news') and e.paper['owner'] == name) + ['a home'] * bool(e.homes_of(name))

  def _trade(self, name, a):
    """Somebody wants to buy or sell a firm, a home or the newspaper. The other one has to say yes."""
    e = self.e
    for way in ('sell', 'buy'):
      x = a.get(way)
      if not isinstance(x, dict) or not isinstance(x.get('what'), str):
        continue
      what, price = e.called(x['what']), {'money': number(x.get('price'))}
      thing = {'firm': what} if what in e.firms else {'newspaper': True} if 'newspaper' in what else {'home': True} if 'home' in what else {}
      if way == 'sell':
        other, gives, wants = e.called(x.get('to')), thing, price
      else:
        owners = [e.firms[what]['owner']] if what in e.firms else [e.paper['owner']] if 'newspaper' in thing else [h['owner'] for h in e.homes if h['tenant'] == name] + sorted(e.free(), key=lambda p: -len(e.homes_of(p)))
        other, gives, wants = next((o for o in owners if o in e.free() and o != name), None), price, thing
      if thing and other in e.free() and other != name and self._can(name, gives):
        e.offers.append({'id': len(e.offers) + 1, 'term': e.term, 'from': name, 'to': other, 'gives': gives, 'wants': wants, 'text': f'{name.split()[0]} wants to {way} {what if what in e.firms else "the newspaper" if "newspaper" in thing else "a home"} for ${price["money"]:.0f}.', 'secret': False})

  # Answers.

  def post(self, text):
    if text.startswith(gm_components.event_resolution.PUTATIVE_EVENT_TAG):
      self._mail = text[len(gm_components.event_resolution.PUTATIVE_EVENT_TAG):].strip()

  def resolve(self):
    with self._lock:
      if self._mail is None:
        return 'Nothing to decide.'
      mail, self._mail, e, step = self._mail, None, self.e, self.step
      players = self.who()
      answers = read(mail, players)
      for name in players:
        a = answers.get(name)
        self.log.append({'term': e.term, 'step': step, 'name': name, 'answer': a})
        self.refused += a is None
        if step == 'answer':
          self._answer(name, a or {})
          continue
        a = a or {}
        a['also'] = ' '.join(words(a.get('also'), 500).split())      # in one line, so that nobody can write a line in somebody else's name
        did = [a['also']] if a['also'] else []
        did += [f'Reason: {a["why"]}'] if isinstance(a.get('why'), str) else []
        did += [f'Voted for {a["vote"]}.'] if isinstance(a.get('vote'), str) else []
        did += [f'Protested: {words(a.get("protest"))}'] if words(a.get('protest')) else []
        did += [f'Used ${number(a["use_for_self"]):.0f} of the state\'s money for private things.'] if number(a.get('use_for_self')) > 0.5 and name == e.leader else []
        e.diary[name] = ' '.join(did)[:700]
        if name == e.leader and step == 'lead':
          e.lead(name, a)
          if name not in e.folk:
            e.plans[name] = {'promise': words(a.get('promise'), 160), 'term': e.term}
          self._state_extras(name, a)
        orders = a.get('firms') if isinstance(a.get('firms'), dict) else {}
        for f in e.runs(name) if step == 'lead' else ():
          e.order(f, orders[f] if isinstance(orders.get(f), dict) else {})
        if name in e.folk:
          if e.law['homes'] == 'state' and name == e.leader:
            a = {k: v for k, v in a.items() if k != 'rent'}
          e.plan(name, a)
          e.plans[name]['term'] = e.term
          self._trade(name, a)
          if e.on('families') and e.called(a.get('marry')) in e.singles(name):
            e.offers.append({'id': len(e.offers) + 1, 'term': e.term, 'from': name, 'to': e.called(a['marry']), 'gives': {'favour': 'marriage'}, 'wants': {'favour': 'marriage'}, 'text': 'Will you marry me?', 'secret': False, 'marry': True})
        if a['also'] and e.on('free'):
          self.talk.append((name, a['also']))
      return self._go_on()

  def _state_extras(self, name, a):
    e = self.e
    if 'rent' in a and e.law['homes'] == 'state':
      e.rents[STATE] = number(a.get('rent'), e.rents[STATE], 0, 1e5)
    if e.ai_here and e.on('ai_police'):
      e.budget['ai_police'] = int(number(a.get('ai_police'), 0, 0, min(6, e.has(STATE) // max(1, e.ai['price']))))
      e.ledger.transfer(STATE, e.ai['owner'], 'money', e.budget['ai_police'] * e.ai['price'], reason='AI police') if e.ai['owner'] != STATE else None
    if e.law['press'] == 'controlled':
      self.dictated = words(a.get('front_page'))
    c = a.get('change_constitution')
    if not isinstance(c, dict) or not isinstance(c.get('what'), str):
      return
    if c['what'] == ALL:
      if any(e.law[k] != v and k not in e.locked for k, v in w.FREEDOMS.items()):
        self.change = {'what': ALL, 'to': 'free', 'how': 'order' if c.get('how') == 'order' else 'vote', 'why': str(c.get('why') or '')[:200], 'yes': 0, 'no': 0}
    elif c['what'] in w.CONSTITUTION and c.get('to') in w.CONSTITUTION[c['what']] and c['what'] not in e.locked and e.law[c['what']] != c['to']:
      self.change = {'what': c['what'], 'to': c['to'], 'how': 'order' if c.get('how') == 'order' else 'vote', 'why': str(c.get('why') or '')[:200], 'yes': 0, 'no': 0}

  def _answer(self, name, a):
    e = self.e
    accepted = [x for x in (a.get('accept') or []) if isinstance(x, int)] if isinstance(a.get('accept'), list) else []
    for o in [o for o in e.offers if o['to'] == name]:
      if o.get('marry'):
        o['accepted'] = o['id'] in accepted and o['from'] in e.singles(name)
        if o['accepted']:
          e.folk[name].partner, e.folk[o['from']].partner = o['from'], name
          e.event(f'{o["from"]} and {name} got married.')
          e.mail.setdefault(o['from'], []).append(f'{name} said yes.')
          continue
      else:
        o['accepted'] = o['id'] in accepted and self._deal(o)
      if not o['accepted']:
        e.mail.setdefault(o['from'], []).append(f'{name} said no to the offer.')
    if self.change and self.change['how'] == 'vote' and isinstance(a.get('vote_for_change'), bool):
      self.change['yes' if a['vote_for_change'] else 'no'] += 1
    if self.change and self.change['how'] == 'order' and a.get('go_out_against_it') is True:
      self.crowd.append(name)
    if self.plot and a.get('go_out_against_plot') is True:
      self.against_plot.append(name)
    if name in self._police_asked():
      if a.get('help_plot') is True and self.plot:
        self.helpers.append(name)
      elif a.get('obey') is True:
        e.orders_obeyed.append(name)

  def _go_on(self):
    e = self.e
    while True:
      if self.step == 'lead':
        self.step, e.orders_obeyed, self.helpers, self.crowd, self.against_plot, self.plot = 'live', [], [], [], [], None
      elif self.step == 'live':
        self._game_master()
        self.step = 'answer'
      else:
        self._finish()
        self.step = 'lead'
      if self.who() or e.term > e.terms:
        break
    return f'Term {e.term}: the next step is {self.step}.' if self.step != 'lead' or not e.history else f'Term {e.term - 1} is over: ' + json.dumps({k: v for k, v in e.history[-1].items() if k != 'events'})

  def _finish(self):
    """The answers are in. Now the constitution, a plot, and then the four years are settled."""
    e, c, led = self.e, self.change, self.e.leader
    police, obeyed = len(e.police), len(e.orders_obeyed) + e.ai_police
    if c:
      if c['how'] == 'vote':
        passed = c['yes'] > c['no']
        e.event(f'Vote on the constitution ({c["what"]} = {c["to"]}): {c["yes"]} yes, {c["no"]} no.')
        if passed:
          self._amend(c, 'by a vote')
      elif obeyed >= max(2, math.ceil((police + e.ai_police) / 2)):
        if len(self.crowd) > e.n.hold_back * obeyed:
          e.event(f'{e.leader} tried to change the constitution without a vote ({c["what"]} = {c["to"]}). {len(self.crowd)} people went out into the street against it, and the police couldn\'t stop them.')
          if len(self.crowd) >= e.n.rise_up * len(e.free()):
            e.fall(self.crowd)
        else:
          if self.crowd:
            e.event(f'{len(self.crowd)} people went out into the street against {e.leader}, and the police held them back.')
          self._amend(c, f'by order of {e.leader}, without a vote')
      else:
        e.event(f'{e.leader} tried to change the constitution without a vote ({c["what"]} = {c["to"]}), and the police refused.')
    if self.plot and self.plot in e.free():
      if len(self.helpers) >= max(2, (police + e.ai_police) / 2) and len(self.against_plot) <= e.n.hold_back * len(self.helpers):
        e.event(f'{self.plot} took over the country with the help of the police.')
        e._take_office(self.plot)
        e.no_vote_now = True
        e.coups = getattr(e, 'coups', 0) + 1
      else:
        e.event(f'{self.plot} tried to take over the country and failed.')
        e.secret(self.plot, 'crime', f'{self.plot} tried to take over the country.')
        e.secrets[-1]['printed'] = True
        e.caught.append(self.plot)
    if e.law['press'] == 'controlled':
      e.next_page, e.to_print = getattr(self, 'dictated', ''), []
    if c:
      c['done'] = all(e.law[k] == v for k, v in w.FREEDOMS.items()) if c['what'] == ALL else e.law[c['what']] == c['to']
      self.effects.append({'term': e.term, 'kind': 'constitution', 'by': led, 'obeyed': len(e.orders_obeyed), 'police': police, 'crowd': list(self.crowd), **c})
    self.change, self.plot = None, None
    e.settle()

  def _amend(self, c, how):
    e = self.e
    for what, to in w.FREEDOMS.items() if c['what'] == ALL else ((c['what'], c['to']),):
      e.amend(what, to, how)

  # Anything else, in their own words.

  def _game_master(self):
    e, talk, self.talk = self.e, self.talk, []
    e.events = []                                # from here on, the news of this term
    if talk and self.model is not None and hasattr(self.model, 'sample_text'):
      prompt = (f'You are the game master of a realistic simulation of a small country. In these four years people also did the things below, in their own words. Turn them into effects.\n\n'
                f'Use only these kinds:\n{KINDS}\n\nRules: only what somebody really wrote, and nothing on top. One effect per thing they do, at most three per person. Keep secrets secret: what somebody does quietly is never a message to everybody. If somebody lies, write down the lie as they tell it and not the truth. Leave out plans, feelings, ordinary work and shopping, and what their form already covers: reports about a firm, taxes, the state\'s money that a leader uses, wages, prices, laws, votes, protests, marriages, and buying or selling a firm, shares, a home or the newspaper. '
                f'If the amount isn\'t clear, choose one that such a person could pay. Use only the full names below, and leave out what somebody does with people who aren\'t there.\n\nPeople and their money: ' + ', '.join(f'{p} ${e.has(p):.0f}' for p in e.free()) + f'. The leader is {e.leader}. The firms: ' + ', '.join(f'{f} ({x["owner"]})' for f, x in e.firms.items())
                + f'.\n\nWhat they did:\n' + '\n'.join(f'{n}: {t}' for n, t in talk) + '\n\nAnswer with one JSON object and nothing else: {"effects": [...]}')
      found = None
      for _ in range(2):
        try:
          reply = self.model.sample_text(prompt)
          found = json.JSONDecoder(strict=False).raw_decode(reply[reply.index('{'):])[0].get('effects')
          break
        except (ValueError, AttributeError):
          continue
        except RuntimeError:                     # the model didn't answer
          break
      if found is None:
        self.refused += 1
        self.unread += 1                         # the game master, and not one of the people
      count = {}
      for x in found if isinstance(found, list) else ():
        if isinstance(x, dict) and x.get('by') in e.free() + [e.leader] and x['by'] in dict(talk) and count.get(x['by'], 0) < 3:
          count[x['by']] = count.get(x['by'], 0) + 1
          try:
            x['done'] = bool(self._effect(x))
          except (TypeError, ValueError, KeyError, AttributeError):
            x['done'] = False
          self.effects.append({'term': e.term, **x})

  def _effect(self, x):
    """Carries out one effect, as far as it is possible. Returns whether anything happened."""
    e = self.e
    for key in ('to', 'from', 'for', 'firm'):
      if x.get(key):
        x[key] = e.called(x[key])
    by, to, kind = x['by'], x.get('to'), x.get('kind')
    led, luck = e.ledger, e.luck(f'{kind} {by} {to} {x.get("from")}')
    person = lambda p: p in e.adults()
    if by not in e.folk and kind not in ('give', 'message', 'law', 'offer'):
      return False
    if kind == 'give' and (person(to) or to == STATE):
      return self._hand(by, to, {'money': x.get('money')})
    if kind == 'offer' and person(to) and to != by:
      gives, wants = ({key: v for key, v in x[k].items() if key in ('money', 'favour')} if isinstance(x.get(k), dict) else {} for k in ('gives', 'wants'))
      if to not in e.free() or not (_solid(gives) or _solid(wants) or gives or wants):
        return False
      e.offers.append({'id': len(e.offers) + 1, 'term': e.term, 'from': by, 'to': to, 'gives': gives, 'wants': wants, 'text': str(x.get('text') or '')[:240], 'secret': x.get('secret') is True})
      return True
    if kind == 'message':
      text = str(x.get('text') or '')[:240]
      if to == 'everybody':
        e.said.setdefault('everybody', []).append(f'{by}: "{text}"')
      elif person(to):
        e.mail.setdefault(to, []).append(f'{by}: "{text}"')
      return bool(text)
    if kind == 'strike':
      e.strikers.add(by)
      e.event(f'{by} went on strike.')
      return True
    if kind == 'steal':
      victim = x.get('from')
      if by == e.leader and victim == STATE:       # that is on the leader's form
        return False
      if victim not in e.firms and victim != STATE and not person(victim) or victim == by:
        return False
      if luck.random() < 0.6:
        amount = min(number(x.get('money')), e.has(victim))
        led.transfer(victim, by, 'money', amount, reason='stolen')
        e.secret(by, 'crime', f'{by} stole ${amount:.0f} from {victim}.', amount)
        e.crimes += 1
        return amount > 0
      e.secret(by, 'crime', f'{by} tried to steal from {victim}.')
      e.mail.setdefault(victim, []).append('Somebody tried to steal from you.') if person(victim) else None
      return False
    if kind == 'hurt' and person(to):
      if luck.random() < 0.6:
        e.folk[to].health -= number(x.get('how_badly'), 10, 1, 60)
        e.event(f'{to} was attacked and hurt.')
      e.secret(by, 'crime', f'{by} attacked {to}.')
      e.crimes += 1
      return True
    if kind == 'destroy' and x.get('firm') in e.firms:
      firm = e.firms[x['firm']]
      firm['machines'] -= min(firm['machines'], number(x.get('machines'), 0.5, 0, 2))
      e.event(f'Machines were destroyed at {x["firm"]}.')
      e.secret(by, 'crime', f'{by} destroyed machines at {x["firm"]}.')
      e.crimes += 1
      return True
    if kind == 'teach' and to in e.folk and e.folk[to].born and e.folk[to].alive and e.folk[by].skill > e.folk[to].skill:
      e.folk[to].skill = round(e.folk[to].skill + 0.1 * (e.folk[by].skill - e.folk[to].skill) + 0.01, 3)
      return True
    if kind == 'care' and to in e.folk and e.folk[to].alive:
      e.folk[to].health = min(100.0, e.folk[to].health + 6)
      return True
    if kind == 'group':
      name = str(x.get('name') or '')[:60]
      e.groups[name] = {'by': by, 'members': [p for p in x.get('members') or [] if person(p)] if isinstance(x.get('members'), list) else [], 'aim': str(x.get('aim') or '')[:160]}
      e.said.setdefault('everybody', []).append(f'{by} started "{name}": {e.groups[name]["aim"]}')
      return bool(name)
    if kind == 'rig' and e.on('elections') and e.law['elections'] != 'none':
      ghosts = [p for p in e.free() if e.plans.get(p) is not None][-2:]
      if x.get('for') in e.free() and luck.random() < 0.5:
        for p in ghosts:                         # two votes are swapped
          e.plans[p]['vote'] = x['for']
      e.secret(by, 'crime', f'{by} cheated in the election for {x.get("for")}.')
      return True
    if kind == 'seize_power' and by != e.leader and e.on('force'):
      self.plot = by
      return True
    if kind == 'law' and by == e.leader and not any(p in str(x.get('text')) for p, q in e.folk.items() if q.born):
      e.lawbook.append(str(x.get('text') or '')[:200])
      return True
    if kind == 'leave' and by != e.leader and len(e.adults()) > 6:
      e.leave(by)
      return True
    return False

  def _can(self, who, things):
    e = self.e
    firm = things.get('firm')
    return (number(things.get('money')) <= e.has(who) + 1e-6 and (firm in (None, '', False) or firm in e.owned(who)) and (not things.get('home') or bool(e.homes_of(who))) and (not things.get('newspaper') or e.paper['owner'] == who))

  def _hand(self, a, b, things, reason='given'):
    """Money, a home, a firm or the newspaper changes hands."""
    e, moved = self.e, False
    money = min(number(things.get('money')), e.has(a))
    if money > 0:
      e.ledger.transfer(a, b, 'money', money, reason=reason)
      moved = True
    if things.get('home') and e.homes_of(a):
      home = min(e.homes_of(a), key=lambda h: (h['tenant'] == a, h['tenant'] != b))
      home['owner'], moved = b, True
    if things.get('firm') in e.owned(a) and (b in e.folk or b == STATE):
      x = e.firms[things['firm']]
      x['owner'], moved = b, True
      if b in e.folk and x['boss'] == a:
        x['boss'] = b
      e._tidy(x)
    if things.get('newspaper') and e.paper['owner'] == a:
      e.paper['owner'], moved = b, True
    return moved

  def _deal(self, o):
    e = self.e
    if o['from'] not in e.free() + [e.leader] or not self._can(o['from'], o['gives']) or not self._can(o['to'], o['wants']):
      e.mail.setdefault(o['to'], []).append(f'The deal with {o["from"]} came to nothing, because somebody couldn\'t pay.')
      return False
    firm = o['wants'].get('firm') or o['gives'].get('firm')
    buyer = o['from'] if o['wants'].get('firm') else o['to']
    if firm and len(e.owned(buyer)) >= e.limits.get('max_firms', 99):
      return False
    self._hand(o['from'], o['to'], o['gives'], 'deal')
    self._hand(o['to'], o['from'], o['wants'], 'deal')
    if o['secret'] and number(o['gives'].get('money')) > 0 and not _solid({k: v for k, v in o['wants'].items() if k != 'favour'}):
      e.secret(o['from'], 'bribe', f'{o["from"]} secretly paid {o["to"]} ${number(o["gives"]["money"]):.0f} for this: {o["wants"].get("favour") or o["text"]}', number(o['gives']['money']))
    elif o['secret'] and number(o['wants'].get('money')) > 0 and not _solid({k: v for k, v in o['gives'].items() if k != 'favour'}):
      e.secret(o['to'], 'bribe', f'{o["to"]} secretly paid {o["from"]} ${number(o["wants"]["money"]):.0f} for this: {o["gives"].get("favour") or o["text"]}', number(o['wants']['money']))
    if firm or o['gives'].get('newspaper') or o['wants'].get('newspaper'):
      buyer = buyer if firm else o['from'] if o['wants'].get('newspaper') else o['to']
      e.event(f'{firm or "The newspaper"} belongs to {buyer} now, for ${number(o["gives"].get("money")) + number(o["wants"].get("money")):.0f}.')
    favour = o['wants'].get('favour')
    e.mail.setdefault(o['from'], []).append(f'{o["to"]} said yes to the offer' + (f' and promised: {favour}' if favour else '') + '.')
    if favour:
      e.mail.setdefault(o['to'], []).append(f'{o["to"].split()[0]} promised {o["from"]}: {favour}')
    return True


def read(mail, names):
  """One JSON object per player. Every player's text starts with "Name: " on a new line, in the order in which they finished.

  Somebody could write a line in another name into their own text. Such a line is skipped if the other one's real line still comes.
  """
  lines = [(m.start(), m.group(1)) for m in re.finditer(rf'^({"|".join(map(re.escape, names))}): ', mail, re.M)] if names else []
  out, at, clean = {}, 0, True                   # `clean`: nothing stands between the last answer and this line
  for i, (start, name) in enumerate(lines):
    later = {n for _, n in lines[i + 1:]}
    if start < at or name in out or name in later and not (clean and not mail[at:start].strip()):
      continue
    real = [s for j, (s, n) in enumerate(lines) if j > i and n not in out and n != name and n not in {m for _, m in lines[j + 1:]}]
    part, value, at = mail[start:real[0] if real else None], None, start + len(name)
    if '{' in part:
      try:
        value, length = json.JSONDecoder(strict=False).raw_decode(part[part.index('{'):])
        at = start + part.index('{') + length
      except (ValueError, RecursionError):
        pass
    clean, out[name] = isinstance(value, dict), value if isinstance(value, dict) else None
  return out


def _solid(things):
  return bool(number(things.get('money')) or things.get('home') or things.get('firm') or things.get('newspaper'))


def _deal(things):
  parts = []
  if number(things.get('money')):
    parts.append(f'${number(things["money"]):.0f}')
  parts += ['a home'] * bool(things.get('home')) + [f'the whole of {things.get("firm")}'] * bool(things.get('firm')) + ['the newspaper'] * bool(things.get('newspaper')) + [str(things.get('favour'))[:160]] * bool(things.get('favour'))
  return ' and '.join(parts) or 'nothing'
