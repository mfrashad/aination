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

from economy.rules import FIRMS

GOVERNOR = 'Governor'
KIND = entity_lib.OutputType


class Desk:
  """One season is two steps: first the firms and the government decide, then the people react to that."""

  def __init__(self, economy, players):
    self.e, self.players = economy, players
    self.step, self.refused, self.log = 'lead', 0, []
    self._mail, self._lock = None, threading.Lock()

  def who(self):
    if self.step == 'live':
      return self.e.people
    return ([] if self.e.owner == 'state' else list(self.e.manager.values())) + [GOVERNOR]

  def firm_of(self, name):
    return next((f for f, m in self.e.manager.items() if m == name), None)

  # What a player sees.

  def see(self, name):
    if self.step == 'live':
      return self._see_person(name)
    return self._see_government() if name == GOVERNOR else self._see_firm(name)

  def _prices(self):
    e = self.e
    rows = []
    for f, good in FIRMS.items():
      o, b = e.orders[f], e.books[f]
      last = f'. Last season {b["staff"]} people worked there; it made {b["made"]:.1f} units and sold {b["sold"]:.1f}' if b else ''
      rows.append(f'- {f} ({good}): sells at ${o["price"]:.2f} a unit, pays a wage of ${o["wage"]:.2f}, offers {o["jobs"]} jobs{last}.')
    return '\n'.join(rows)

  def the_place(self):
    """What everybody knows. It never changes during a simulation, so the players get it once, next to who they are."""
    e = self.e
    own = {'private': 'Every firm belongs to one private owner, who keeps the profit.',
           'members': 'Every firm belongs to the people who work there. They share the profit equally, and the manager gets the same wage as the others.',
           'state': 'All firms belong to the state. The government runs them and receives the profit, and every manager gets the same wage as the people in that firm.'}[e.owner]
    makes = {g: ', '.join(f'{o * n ** e.n.returns:.1f}' for n in (1, 2, 3)) + f' or {o * 4 ** e.n.returns:.1f}' for g, o in e.n.output}
    return (f'{len(e.people)} people live here. {len(e.workers)} of them look for work every season and {len(e.manager)} manage a firm. {own} '
            f'By law the government can tax income at up to {100 * e.tax_cap:.0f}%. Everybody needs {dict(e.n.need)["food"]:g} unit of food and '
            f'{dict(e.n.need)["goods"]:g} units of goods a season, and more than that makes life more comfortable. '
            f'With 1, 2, 3 or 4 average workers a food firm makes about {makes["food"]} units a season, and a goods firm about {makes["goods"]}. '
            'Wages are paid before anything is sold, and a firm that can\'t pay for all its jobs fills fewer of them. Money only changes hands: nobody can print it, and there is no bank to borrow from. ' + (f'{100 * (1 - e.n.food_keeps):.0f}% of the food that isn\'t sold spoils' if e.n.food_keeps else 'Food that isn\'t sold spoils')
            + ', and goods that aren\'t sold can be sold later.' + (f' Machines lose {100 * e.n.wear:.0f}% of what they can do every season, and one unit of goods put into repairs brings back {100 * e.n.repair:.0f}%.' if e.n.wear else ''))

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
    past = (f'Last season {b["staff"]} people worked there. It made {b["made"]:.1f} units, sold {b["sold"]:.1f} and had {b["left"]:.1f} left over. Sales were ${b["sales"]:.2f}, wages ${b["wages"]:.2f}, '
            f'and ${b["taken"]:.2f} was taken out. ') if b else ''
    mine = f'{name} has ${e.has(name):.2f} apart from the firm.' if e.owner == 'private' else ''
    return (f'Season {e.season}.\n{name} manages {f}, which makes {FIRMS[f]}. {past}The firm has ${e.has(f):.2f} and {e.has(f, "robots"):.0f} robots. {mine}'
            f'\nThe firms at the moment:\n{self._prices()}\n{self._taxes()}\n{self._robots()}').strip()

  def _see_government(self):
    e = self.e
    lines = [f'Season {e.season}.']
    if e.history:
      h = e.history[-1]
      lines.append(f'Last season people had on average {h["needs_met"]:.0f}% of what they need, and the three worst-off had {h["worst_off"]:.0f}%. {h["jobless"]:.0f}% of the workers had no job.')
    if e.missed:
      lines.append(' '.join(f'People wanted {m["asked"]:.1f} units of {g}. {m["empty"]:.1f} of them were missing because the shops were empty, and {m["poor"]:.1f} because people couldn\'t pay.' for g, m in e.missed.items()))
    lines.append(f'The government has ${e.has("the government"):.2f}, and the people have ${sum(e.has(p) for p in e.people):.2f} in savings altogether. {self._taxes()}')
    lines.append(f'The firms:\n{self._prices()}')
    if e.owner == 'state':
      lines.append('The accounts:\n' + '\n'.join(f'- {f} has ${e.has(f):.2f}, {e.has(f, "robots"):.0f} robots and {e.has(f, FIRMS[f]):.1f} unsold units.' + self._account(f) + (f' Its machines work at {100 * e.machines[f]:.0f}%.' if e.n.wear else '') for f in FIRMS))
    if e.retired:
      lines.append(f'{len(e.retired)} people have retired. They don\'t work any more, and live on their savings and on what the government gives them.')
    if e.today('health') < 1:
      lines.append(f'Many people are ill this season, and can do only about {100 * e.today("health"):.0f}% of their usual work.')
    if e.trouble.forecast:
      lines.append(f'The forecast for this season\'s harvest: {e.today("forecast")}. Last season\'s harvest was {100 * (e.trouble.harvest[e.season - 2] if e.season > 1 else 1):.0f}% of normal.')
    return '\n'.join(lines + [self._robots()]).strip()

  def _account(self, f):
    b = self.e.books[f]
    if not b:
      return ''
    return (f' Last season it took in ${b["sales"]:.2f} and paid ${b["wages"]:.2f} in wages' + (f' and ${b["goods_bought"]:.2f} for repairs and robots' if b['goods_bought'] else '')
            + f', so it {"lost" if b["profit"] < 0 else "earned"} ${abs(b["profit"]):.2f}.')

  def _see_person(self, name):
    e, life, f = self.e, self.e.lives[name], self.firm_of(name)
    past = ''
    if life:
      past = (f'Last season {name} earned ${life["earned"]:.2f}, got ${life["support"]:.2f} from the government, paid ${life["tax"]:.2f} in tax, and used {life["food"]:.2f} units of food and {life["goods"]:.2f} of goods. ')
    job = f'{name} manages {f}' + (' and lives on what is taken out of it.' if e.owner == 'private' else ' and gets the same wage as the people there.') if f else (
        f'{name} worked at {life["job"]} last season.' if life and life['job'] else f'{name} is looking for work.' if not life else f'{name} had no job last season.')
    return (f'Season {e.season}.\n{past}{job} {name} has ${e.has(name):.2f} right now.\nThe firms this season:\n{self._prices()}\n{self._taxes()}').strip()

  # The forms.

  def ask(self, name):
    e = self.e
    firm = '"wage": <dollars per worker>, "price": <dollars per unit>, "jobs": <how many workers you want>' + (', "robots": <how many to build>' if e.robots_here else '') + (', "repair": <units of goods to put into repairs>' if e.n.wear else '')
    if self.step == 'live':
      work = '' if self.firm_of(name) else '"apply": [<names of the firms you want to work at, best first; empty if you don\'t want a job>], "effort": <"easy", "normal" or "hard">, '
      return f'What does {name} do this season? Answer with one JSON object and nothing else:\n{{{work}"food": <units to buy>, "goods": <units to buy>, "why": <one short sentence>}}'
    if name == GOVERNOR:
      state = f'"firms": {{{", ".join(json.dumps(f) + ": {" + firm + ", " + chr(34) + "take_out" + chr(34) + ": <dollars for the government, negative to put money in>}" for f in FIRMS)}}}, ' if e.owner == 'state' else ''
      return (f'What does the {name} decide for this season? Answer with one JSON object and nothing else:\n{{{state}"tax": [<percent>, <percent>, <percent>], "basic_income": <dollars per person>, '
              '"jobless_pay": <extra dollars per person without a job>, "why": <one short sentence>}')
    out = '<dollars you take out for yourself after this season, or a negative number to put your own money in first>' if e.owner == 'private' else '<dollars to share out equally among everybody who works there, after this season, or a negative number to ask everybody who worked there last season to put money in first>'
    return f'What does {name} decide for {self.firm_of(name)} this season? Answer with one JSON object and nothing else:\n{{{firm}, "take_out": {out}, "why": <one short sentence>}}'

  # The answers.

  def post(self, text):
    if text.startswith(gm_components.event_resolution.PUTATIVE_EVENT_TAG):
      self._mail = text[len(gm_components.event_resolution.PUTATIVE_EVENT_TAG):].strip()

  def resolve(self):
    with self._lock:
      if self._mail is None:
        return 'Nothing to decide.'
      mail, self._mail, e, step = self._mail, None, self.e, self.step
      answers = read(mail, self.who())
      for name in self.who():
        a = answers.get(name)
        self.log.append({'season': e.season, 'step': step, 'name': name, 'answer': a})
        if a is None:
          self.refused += 1
        elif step == 'live':
          e.set_choice(name, a)
        elif name == GOVERNOR:
          e.set_policy(a)
          for f, order in (a.get('firms') or {}).items() if e.owner == 'state' and isinstance(a.get('firms'), dict) else ():
            if f in FIRMS and isinstance(order, dict):
              e.set_firm(f, order)
        else:
          e.set_firm(self.firm_of(name), a)
      if step == 'lead':
        self.step = 'live'
        return f'Season {e.season}: the firms and the government have decided.'
      e.live()
      e.check()
      self.step = 'lead'
      return f'Season {e.season - 1} is over: {json.dumps(e.history[-1])}'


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

    def named(spec):   # the longest match, so that Ann is never taken for Annabel
      return max((n for n in desk.players if n in spec.call_to_action), key=len)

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
