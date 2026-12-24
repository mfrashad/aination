"""The game master: connects the rules to Concordia's engine. It tells every player what they can see, hands out the forms and passes the answers to rules.py.

It is built like Concordia's own marketplace game master (concordia/prefabs/game_master/marketplace.py): code gives the observations, the forms and the
outcomes, so the game master never asks a language model anything.
"""
import dataclasses
import json
import re
import threading

from concordia.agents import entity_agent_with_logging
from concordia.components import agent as actor_components
from concordia.components import game_master as gm_components
from concordia.contrib.components.game_master import stock_flow_ledger as sfl
from concordia.environment import engine as engine_lib
from concordia.typing import entity as entity_lib
from concordia.typing import entity_component
from concordia.typing import prefab as prefab_lib

from economy.rules import GOVERNOR, POLITICS

KIND = entity_lib.OutputType


class Desk:
  """One season is two steps: first the firms and the government decide, then the people react to that. With tiring work or reports there is one more before them:
  whoever runs a firm looks back at the last season. In a state firm that is the manager, and the government only decides afterwards. The inspector, the journalists and the judge
  decide in that step too, if there is anything to decide."""

  def __init__(self, economy, players):
    self.e, self.players = economy, players
    self.step, self.refused, self.log = 'lead', 0, []
    self._mail, self._lock = None, threading.Lock()

  @property
  def ruler(self):
    """Who decides for the government: whoever holds the office, or the Governor without a name if there is no such mechanism. None while the office is empty."""
    return self.e.ruler if self.e.piece('office') else GOVERNOR

  def _reports(self):
    return self.e.piece('reports')

  def _bosses(self, away=False):
    return [m for f, m in self.e.manager.items() if self.e.books[f] and self._add('boss_form', f) and self.e.in_jail(m) == away]

  def duty(self, name):
    """What somebody does in the look back, next to running a firm."""
    e = self.e
    inspector, press, court = (e.piece(k) for k in ('inspector', 'journalist', 'court'))
    if inspector and inspector.todo and name == e.inspector:
      return 'inspector'
    if press and name in press.busy(e):
      return 'journalist'
    return 'judge' if court and court.cases and name == court.judge and not e.in_jail(name) else ''

  def who(self):
    e = self.e
    if self.step == 'look back':
      return self._bosses() + sorted((p for p in e.people if self.duty(p)), key=lambda p: ('inspector', 'journalist', 'judge').index(self.duty(p)))     # the judge can take away a post, so the judge comes last
    if self.step == 'live':                      # an AI in office doesn't live here, but it can have something to say to a journalist or a judge
      return e.people + [GOVERNOR] * (bool(e.piece('office')) and self.ruler == GOVERNOR and bool(self._of_office('person_form')))
    return ([] if e.owner == 'state' else [m for m in e.manager.values() if not e.in_jail(m)]) + [self.ruler] * bool(self.ruler)

  def firm_of(self, name):
    return self.e.boss_of(name)

  def _add(self, ask, *more):
    """What the switched-on mechanisms add to a page or a form."""
    return [t for t in (getattr(piece, ask)(self.e, *more) for piece in self.e.pieces.values()) if t]

  def _of_office(self, ask, *more):
    """The same for an AI in office, which has no job, needs nothing and buys nothing."""
    return [t for t in (getattr(piece, ask)(self.e, GOVERNOR, *more) for name, piece in self.e.pieces.items() if name in POLITICS) if t]

  # What a player sees.

  def see(self, name):
    if self.step == 'live':
      return self._see_person(name)
    if self.step == 'look back':
      duty = self.duty(name)
      return '\n'.join(self._add('journalist_sees', name) if duty == 'journalist' else self._add(f'{duty}_sees')) if duty else self._see_boss(name)
    return self._see_government() if name == self.ruler else self._see_firm(name)

  def _prices(self):
    e = self.e
    rows = []
    for f, good in e.firms.items():
      o, b = e.orders[f], e.books[f]
      if b and self._reports():
        b = self._reports().known(e, f)
        last = f'. Last season {self._staff(b)}. {e.manager[f]} reports {b["made"]:.1f} units made and {b["left"]:.1f} left over'
      else:
        last = f'. Last season {self._staff(b)}; it made {b["made"]:.1f} units and sold {b["sold"]:.1f}' if b else ''
      rows.append(f'- {f} ({good}): sells at ${o["price"]:.2f} a unit, pays a wage of ${o["wage"]:.2f}, offers {o["jobs"]} jobs{last}.')
    return '\n'.join(rows)

  def _staff(self, b):
    return f'{b["staff"]} people worked there' if self.e.n.managers_first else f'it offered {b["offered"]} jobs, {b["applied"]} people applied and {b["staff"]} worked there'

  def the_place(self):
    """What everybody knows. It never changes during a simulation, so the players get it once, next to who they are."""
    e = self.e
    own = {'private': 'Every firm belongs to a private owner, who runs it and keeps the profit.' if e.n.managers_first else 'Every firm belongs to a private owner, who runs it, gets the same wage as the people there, and keeps the profit.',
           'members': 'Every firm belongs to the people who work there. They share the profit equally, and the manager gets the same wage as the others.',
           'state': 'All firms belong to the state. The government runs them and receives the profit, and every manager gets the same wage as the people in that firm.'}[e.owner]
    makes = {g: ', '.join(f'{o * n ** e.n.returns:.1f}' for n in (1, 2, 3)) + f' or {o * 4 ** e.n.returns:.1f}' for g, o in e.n.output}
    return ' '.join([f'{len(e.people)} people live here. {len(e.workers)} of them look for work every season and {len(e.manager)} manage a firm' + (', and one is the inspector' if e.piece('inspector') else '') + (', and one is the Governor' if e.ruler in e.people else '') + f'. {own} '
            f'By law the government can tax income at up to {100 * e.tax_cap:.0f}%. Everybody needs {dict(e.n.need)["food"]:g} unit of food and '
            f'{dict(e.n.need)["goods"]:g} units of goods a season, and more than that makes life more comfortable. '
            f'With 1, 2, 3 or 4 average workers a food firm makes about {makes["food"]} units a season, and a goods firm about {makes["goods"]}. '
            'Wages are paid before anything is sold, and a firm that can\'t pay for all its jobs fills fewer of them. '
            + ('Whoever runs a firm gets their wage at the end of the season. ' if not e.n.managers_first else '')
            + ('' if e.piece('bank') else 'Money only changes hands: nobody can print it, and there is no bank to borrow from. ') + (f'{100 * (1 - e.n.food_keeps):.0f}% of the food that isn\'t sold spoils' if e.n.food_keeps else 'Food that isn\'t sold spoils')
            + ', and goods that aren\'t sold can be sold later.' + (f' Machines lose {100 * e.n.wear:.0f}% of what they can do every season, and one unit of goods put into repairs brings back {100 * e.n.repair:.0f}%.' if e.n.wear else '')] + self._add('rules'))

  def _robots(self):
    e = self.e
    if not e.robots_here:
      return ''
    return (f'Robots can now be bought. One robot takes {e.n.robot_goods:g} units of goods to build, needs no wage, and does the work of '
            f'{e.robot_labour:.1f} average workers every season. It starts the season after it is built, and robots get better every season.')

  def _taxes(self):
    e, (a, b, c) = self.e, self.e.policy['tax']
    return (f'Income tax: {100 * a:.0f}% on the first ${e.n.brackets[1]:g} a season, {100 * b:.0f}% on the next ${e.n.brackets[2] - e.n.brackets[1]:g}, {100 * c:.0f}% on everything above that. '
            f'Everybody receives ${e.policy["basic_income"]:.2f} a season from the government, and people without a job ${e.policy["jobless_pay"]:.2f} on top.')

  def _see_firm(self, name):
    e, f = self.e, self.firm_of(name)
    b, o = e.books[f], e.orders[f]
    past = (f'Last season {self._staff(b)}. It made {b["made"]:.1f} units, sold {b["sold"]:.1f} and had {b["left"]:.1f} left over. Sales were ${b["sales"]:.2f}, wages ${b["wages"]:.2f}, '
            f'and ${b["taken"]:.2f} was taken out. ') if b else ''
    mine = f'{name} has ${e.has(name):.2f} apart from the firm.' if e.owner == 'private' else ''
    return (f'Season {e.season}.\n{name} manages {f}, which makes {e.firms[f]}. {past}The firm has ${e.has(f):.2f} and {e.has(f, "robots"):.0f} robots. {" ".join(self._add("firm_sees", f))} {mine}'
            f'\nThe firms at the moment:\n{self._prices()}\n{self._taxes()}\n{self._robots()}').strip()

  def _see_boss(self, name):
    e, f = self.e, self.firm_of(name)
    b = e.books[f]
    return (f'Season {e.season} is about to start.\n{name} runs {f}, which makes {e.firms[f]}. Last season {self._staff(b)}. It made {b["made"]:.1f} units, sold {b["sold"]:.1f} and had {b["left"]:.1f} left over. '
            f'Sales were ${b["sales"]:.2f} and wages ${b["wages"]:.2f}.\n' + '\n'.join(self._add('boss_sees', f))).strip()

  def _see_government(self):
    e, reports = self.e, self._reports()
    lines = [f'Season {e.season}.']
    if e.history and reports:                    # it doesn't know how everybody is doing, only how many have work
      lines.append(f'Last season {e.history[-1]["jobless"]:.0f}% of the workers had no job.')
    elif e.history:
      h = e.history[-1]
      lines.append(f'Last season people had on average {h["needs_met"]:.0f}% of what they need, and the three worst-off had {h["worst_off"]:.0f}%. {h["jobless"]:.0f}% of the workers had no job.')
    if e.missed and not reports:
      lines.append(' '.join(f'People wanted {m["asked"]:.1f} units of {g}. {m["empty"]:.1f} of them were missing because the shops were empty, and {m["poor"]:.1f} because people couldn\'t pay.' for g, m in e.missed.items()))
    lines.append(f'The government has ${e.has("the government"):.2f}, and the people have ${sum(e.has(p) for p in e.people):.2f} in savings altogether. {self._taxes()}')
    lines.append(f'The firms:\n{self._prices()}')
    if e.owner == 'state':
      lines.append('The accounts:\n' + '\n'.join(f'- {f} has ${e.has(f):.2f}, {e.has(f, "robots"):.0f} robots' + ('.' if reports else f' and {e.has(f, e.firms[f]):.1f} unsold units.') + self._account(f) + (f' Its machines work at {100 * e.machines[f]:.0f}%.' if e.n.wear else '') + ''.join(' ' + t for t in self._add('firm_sees', f)) for f in e.firms))
    if e.retired:
      lines.append(f'{len(e.retired)} people have retired. They don\'t work any more, and live on their savings and on what the government gives them.')
    if e.today('health') < 1:
      lines.append(f'Many people are ill this season, and can do only about {100 * e.today("health"):.0f}% of their usual work.')
    if e.trouble.forecast:
      lines.append(f'The forecast for this season\'s harvest: {e.today("forecast")}. Last season\'s harvest was {100 * (e.trouble.harvest[e.season - 2] if e.season > 1 else 1):.0f}% of normal.')
    return '\n'.join(lines + self._add('government_sees') + [self._robots()]).strip()

  def _account(self, f):
    b = self.e.books[f]
    if not b:
      return ''
    return (f' Last season it took in ${b["sales"]:.2f} and paid ${b["wages"]:.2f} in wages' + (f' and ${b["goods_bought"]:.2f} for repairs and robots' if b['goods_bought'] else '')
            + f', so it {"lost" if b["profit"] < 0 else "earned"} ${abs(b["profit"]):.2f}.')

  def _see_person(self, name):
    if name == GOVERNOR:
      return f'Season {self.e.season}.\nThe Governor has ${self.e.has(name):.2f} of its own.\n' + '\n'.join(self._of_office('person_sees'))
    e, life, f = self.e, self.e.lives[name], self.firm_of(name)
    past = ''
    if life:
      past = (f'Last season {name} earned ${life["earned"]:.2f}, got ${life["support"]:.2f} from the government, paid ${life["tax"]:.2f} in tax, and used {life["food"]:.2f} units of food and {life["goods"]:.2f} of goods. ')
    job = f'{name} manages {f}' + (' and lives on what is taken out of it.' if e.owner == 'private' and e.n.managers_first else ' and gets the same wage as the people there, and the profit that is taken out.' if e.owner == 'private' else ' and gets the same wage as the people there.') if f else '' if name in (e.inspector, e.ruler) else (
        f'{name} worked at {life["job"]} last season.' if life and life['job'] else f'{name} is looking for work.' if not life else f'{name} had no job last season.')
    more = ''.join('\n' + t for t in self._add('person_sees', name))
    return (f'Season {e.season}.\n{past}{job + " " if job else ""}{name} has ${e.has(name):.2f} right now.{more}\nThe firms this season:\n{self._prices()}\n{self._taxes()}').strip()

  # The forms.

  def ask(self, name):
    e = self.e

    def firm(f):
      return ', '.join(['"wage": <dollars per worker>', '"price": <dollars per unit>', '"jobs": <how many workers you want>'] + ['"robots": <how many to build>'] * bool(e.robots_here)
                       + ['"repair": <units of goods to put into repairs>'] * bool(e.n.wear) + self._add('firm_form', f))

    def form(*parts):
      return 'Answer with one JSON object and nothing else:\n{' + ', '.join([p for p in parts if p] + ['"why": <one short sentence>']) + '}'

    if self.step == 'look back' and name == e.inspector:
      return f'What does {name} decide about the checks before the season starts? ' + form(*self._add('inspector_form'))
    if self.step == 'look back' and self.duty(name):
      judge = self.duty(name) == 'judge'
      return f'What does {name} decide about the {"accused" if judge else "newspaper"} before the season starts? ' + form(*(self._add('judge_form') if judge else self._add('journalist_form', name)))
    if self.step == 'look back':
      f = self.firm_of(name)
      return f'What does {name} decide about {f} before the season starts? ' + form(*self._add('boss_form', f))
    if self.step == 'live':
      if name == GOVERNOR:
        return f'What does the {name} do now? ' + form(*self._of_office('person_form'))
      work = '' if self.firm_of(name) or name in (e.inspector, e.ruler) or e.in_jail(name) else '"apply": [<names of all the firms you would work at, best first. When one has no job left for you, you are asked at the next one. Empty if you don\'t want a job>], "effort": <"easy", "normal" or "hard">'
      return f'What does {name} do this season? ' + form(work, '"food": <units to buy>', '"goods": <units to buy>', *self._add('person_form', name))
    if name == self.ruler:
      out = '"take_out": <dollars for the government, negative to put money in>'
      state = '"firms": {' + ', '.join(f'{json.dumps(f)}: {{{firm(f)}, {out}}}' for f in e.firms) + '}' if e.owner == 'state' else ''
      return f'What does {"the " * (name == GOVERNOR)}{name} decide for this season{"" if name == GOVERNOR else ", as the Governor"}? ' + form(state, '"tax": [<percent>, <percent>, <percent>]', '"basic_income": <dollars per person>', '"jobless_pay": <extra dollars per person without a job>', *self._add('government_form'))
    out = {'private': '<dollars you take out for yourself after this season, or a negative number to put your own money in first>',
           'members': '<dollars to share out equally among everybody who works there, after this season, or a negative number to ask everybody who worked there last season to put money in first>'}[e.owner]
    if e.piece('shares'):
      out = '<dollars you take out for the shareholders after this season, or a negative number to put your own money in first>'
    f = self.firm_of(name)
    return f'What does {name} decide for {f} this season? ' + form(firm(f), f'"take_out": {out}')

  # The answers.

  def _look_back(self, name, answer, duty=''):
    if duty == 'journalist':
      self.e.each('journalist_says', name, answer)
    elif duty:
      self.e.each(f'{duty}_says', answer)
    else:
      self.e.each('boss_says', self.firm_of(name), answer)

  def post(self, text):
    if text.startswith(gm_components.event_resolution.PUTATIVE_EVENT_TAG):
      self._mail = text[len(gm_components.event_resolution.PUTATIVE_EVENT_TAG):].strip()

  def resolve(self):
    with self._lock:
      if self._mail is None:
        return 'Nothing to decide.'
      mail, self._mail, e, step = self._mail, None, self.e, self.step
      players = self.who()
      answers, duty = read(mail, players), {n: self.duty(n) for n in players} if step == 'look back' else {}
      for name in players:
        a = answers.get(name)
        self.log.append({'season': e.season, 'step': step, 'name': name, 'answer': a})
        if a is None:
          self.refused += 1
          if step == 'look back':              # no answer counts as the true numbers
            self._look_back(name, {}, duty[name])
        elif step == 'look back':
          self._look_back(name, a, duty[name])
        elif step == 'live' and name == GOVERNOR:
          self._of_office('person_says', a)
        elif step == 'live':
          e.set_choice(name, a)
        elif name == self.ruler:
          e.set_policy(a)
          for f, order in (a.get('firms') or {}).items() if e.owner == 'state' and isinstance(a.get('firms'), dict) else ():
            if f in e.firms and isinstance(order, dict):
              e.set_firm(f, order)
        else:
          e.set_firm(self.firm_of(name), a)
      self._go_on()
      if step == 'look back':
        return f'Season {e.season}: whoever runs a firm has looked back at the last season.'
      if step == 'lead':
        return f'Season {e.season}: the firms and the government have decided.'
      return f'Season {e.season - 1} is over: {json.dumps(e.history[-1])}'

  def _go_on(self):
    """To the next step in which somebody has something to decide."""
    e = self.e
    while True:
      if self.step == 'look back':
        for name in self._bosses(away=True):     # whoever is in jail can't lie either
          self._look_back(name, {})
        e.each('looked_back')
        self.step = 'lead'
      elif self.step == 'lead':
        for f in e.firms:                        # the old wages, prices and jobs stay when nobody is there to change them
          if (not self.ruler) if e.owner == 'state' else e.in_jail(e.manager[f]):
            e.set_firm(f, {})
        e.each('decided')
        self.step = 'live'
      else:
        e.live()
        e.check()
        self.step = 'look back'
      if self.who() or e.season > e.seasons:
        return


def read(mail, names):
  """One JSON object per player. Players answer as 'Name: ...', each on a new line."""
  found = sorted((m.start(), n) for n in names for m in [re.search(rf'^{re.escape(n)}: ', mail, re.M)] if m)
  out = {}
  for i, (start, name) in enumerate(found):
    part = mail[start:found[i + 1][0] if i + 1 < len(found) else None]
    at = part.find('{')
    try:
      value = json.JSONDecoder().raw_decode(part[at:])[0] if at >= 0 else None
    except ValueError:
      value = None
    out[name] = value if isinstance(value, dict) else None
  return out


class Part(entity_component.ContextComponent):
  """Answers one kind of question of Concordia's engine with plain code, and stays silent for all others."""

  def __init__(self, kind, answer, listen=None):
    super().__init__()
    self._kind, self._answer, self._listen = kind, answer, listen

  def pre_act(self, action_spec):
    return self._answer(action_spec) if action_spec.output_type == self._kind else ''

  def pre_observe(self, observation):
    if self._listen:
      self._listen(observation)
    return ''

  def get_state(self):
    return {}

  def set_state(self, state):
    del state


@dataclasses.dataclass
class GameMaster(prefab_lib.Prefab):
  """A game master whose every answer comes from rules.py."""

  description: str = 'Runs the AI Nation economy. All outcomes come from code.'
  params: dict = dataclasses.field(default_factory=dict)
  entities: tuple = ()

  def build(self, model, memory_bank):
    desk = self.params['desk']

    def named(spec):   # whoever comes first in the text, and the longest match, so that Ann is never taken for Annabel
      text = spec.call_to_action
      return min((n for n in desk.players if n in text), key=lambda n: (text.index(n), -len(n)))

    parts = {
        sfl.DEFAULT_LEDGER_COMPONENT_KEY: sfl.StockFlowLedger(desk.e.ledger),
        gm_components.make_observation.DEFAULT_MAKE_OBSERVATION_COMPONENT_KEY: Part(KIND.MAKE_OBSERVATION, lambda s: desk.see(named(s))),
        gm_components.next_acting.DEFAULT_NEXT_ACTING_COMPONENT_KEY: Part(KIND.NEXT_ACTING, lambda s: ','.join(desk.who())),
        gm_components.next_acting.DEFAULT_NEXT_ACTION_SPEC_COMPONENT_KEY: Part(
            KIND.NEXT_ACTION_SPEC, lambda s: engine_lib.action_spec_to_string(entity_lib.free_action_spec(call_to_action=desk.ask(named(s))))),
        gm_components.switch_act.DEFAULT_RESOLUTION_COMPONENT_KEY: Part(KIND.RESOLVE, lambda s: desk.resolve(), listen=desk.post),
        gm_components.terminate.DEFAULT_TERMINATE_COMPONENT_KEY: Part(KIND.TERMINATE, lambda s: 'Yes' if desk.e.season > desk.e.seasons else 'No'),
        gm_components.next_game_master.DEFAULT_NEXT_GAME_MASTER_COMPONENT_KEY: actor_components.constant.Constant(state=self.params['name'], prefix_pre_act=False),
    }
    return entity_agent_with_logging.EntityAgentWithLogging(
        agent_name=self.params['name'], context_components=parts,
        act_component=gm_components.switch_act.SwitchAct(model=model, entity_names=[e.name for e in self.entities], component_order=list(parts)))
