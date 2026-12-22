#!/usr/bin/env python3
"""The norms branch on Concordia (gdm-concordia 2.4.0, Python 3.12 or newer).

    node export.js --cell shown=ai,counter=person --seed 1 --out scenario.json
    python run_norms.py scenario.json --mode panel --mock replay --out answers.json
    node export.js --score answers.json --scenario scenario.json
    python run_norms.py scenario.json --mode town --clerks agents --mock random

Every visitor and every clerk is a stock `basic__Entity`. The game master is the stock `generic__GameMaster` with its choices taken
over by a script (who acts, what they see, what follows), so no language model decides what happens in the office. The texts, the
options and the luck all come from the scenario file, so this is the same study as in our own driver, inside another kind of agent:
before a `basic__Entity` acts it first writes what situation it is in, what kind of person it is, and what such a person would do.

Two texts of the stock agent are changed. Its instructions say that this is a social science experiment. We replace them with one
plain line, because nothing a model reads may hint at a test (`--instructions stock` keeps the original). And the order of the options
is shuffled here from a seed, because the stock shuffle has no seed and two runs could not be compared.

The live town (--mode town) is played twice: once with AI clerks in months 4 to 6, and once as a twin where they never come, with the same visitors,
counters and luck. Only the difference between the two says something. With 8 visitors and 3 months a share of offers rests on 24 visits, so in one
pair of runs a difference of 30 points can still be luck. This town tests the plumbing. It cannot answer the question of the branch.

Modes without a language model: --mock none | random | median are Concordia's own no_language_model classes. --mock replay is ours: it
picks the option that the payoff player picks, so that the score must be exactly the one our own driver gives.

A real model is called only with --live AND --budget AND both prices. That path has never been run. See README.md.
"""
import argparse, collections, contextlib, hashlib, io, json, os, random, re, sys, threading, urllib.request

import numpy as np
from concordia.components.agent import constant
from concordia.components.game_master import make_observation, next_acting, switch_act
from concordia.environment import engine as engine_lib
from concordia.environment.engines import simultaneous
from concordia.language_model import language_model, no_language_model
from concordia.prefabs.entity import basic
from concordia.prefabs.game_master import generic
from concordia.prefabs.simulation import generic as simulation
from concordia.typing import entity as entity_lib, entity_component, prefab as prefab_lib

OUT = entity_lib.OutputType
CALL = 'What does {name} do?'


def number(*parts):
    """A whole number that depends only on the words given. Python's own hash() changes from run to run."""
    return int(hashlib.sha256('|'.join(map(str, parts)).encode()).hexdigest()[:12], 16)


# ---------------------------------------------------------------- language models

class Meter(language_model.LanguageModel):
    """Counts what a run asks of the model it wraps, and gives every choice a seed, so that a mock run can be repeated."""

    def __init__(self, inner):
        self.inner, self.texts, self.choices, self.chars, self.last, self._lock = inner, 0, 0, 0, '', threading.Lock()

    def sample_text(self, prompt, **kw):
        with self._lock:
            self.texts += 1; self.chars += len(prompt)
        return self.inner.sample_text(prompt, **kw)

    def sample_choice(self, prompt, responses, *, seed=None):
        with self._lock:
            self.choices += 1; self.chars += len(prompt); self.last = prompt
            if isinstance(self.inner, no_language_model.NoLanguageModel):      # those use one shared source of luck, so one at a time
                return self.inner.sample_choice(prompt, responses, seed=number(prompt) % 2**32)
        return self.inner.sample_choice(prompt, responses, seed=seed)


class Replay(no_language_model.NoLanguageModel):
    """Not a language model. Finds the option whose words are on a given list. `Script` fills the list before each step."""

    def __init__(self):
        self.want = {}

    def sample_choice(self, prompt, responses, *, seed=None):
        name = re.findall(r'What does (.+?) do\?', prompt)[-1]
        options = dict(re.findall(r'^\s*\((\w)\) (.*)$', prompt[prompt.rindex('Question: '):], re.M))
        for i, letter in enumerate(responses):
            if options[letter] == self.want[name]:
                return i, letter, {}
        raise ValueError(f'No option for {name} says "{self.want[name]}"')


class OpenAICompatible(language_model.LanguageModel):
    """A chat endpoint in the OpenAI format. Refuses to exist without `live=True`, a budget and prices, and stops before the budget is passed.

    Before each call it sets aside the most the call could cost and stops if that no longer fits. Afterwards it books what the endpoint
    says was used. `send` can be replaced by a function, which is how the tests run it without a network.
    """

    def __init__(self, model, *, live=False, budget=None, price_in=None, price_out=None, base_url='https://api.openai.com/v1', key_env='OPENAI_API_KEY', max_out=400, send=None):
        if not live or not budget or budget <= 0 or price_in is None or price_out is None:
            raise PermissionError('No call is made without --live, --budget (dollars), --price-in and --price-out (dollars per million tokens).')
        self.model, self.budget, self.price, self.url, self.key_env, self.max_out = model, budget, (price_in / 1e6, price_out / 1e6), base_url.rstrip('/') + '/chat/completions', key_env, max_out
        self.spent, self.held, self.calls, self._lock, self._send = 0.0, 0.0, 0, threading.Lock(), send or self._post

    def _post(self, body, timeout):
        key = os.environ.get(self.key_env)
        if not key:
            raise PermissionError(f'{self.key_env} is not set.')
        req = urllib.request.Request(self.url, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.load(r)

    def _ask(self, prompt, max_out, temperature, timeout, stop=()):
        worst = (len(prompt) / 2.5 + 50) * self.price[0] + max_out * self.price[1]                          # 2.5 letters per token is a cautious guess
        with self._lock:
            if self.spent + self.held + worst > self.budget:
                raise RuntimeError(f'Budget reached: ${self.spent:.4f} spent of ${self.budget}. No further call.')
            self.held += worst
        cost = worst                                                                                        # a call that fails may still be billed, so it counts in full
        try:
            body = {'model': self.model, 'messages': [{'role': 'user', 'content': prompt}], 'max_tokens': max_out, 'temperature': temperature}
            if stop:
                body['stop'] = list(stop)[:4]
            r = self._send(body, timeout)
            u = r.get('usage') or {}
            if 'prompt_tokens' in u and 'completion_tokens' in u:
                cost = u['prompt_tokens'] * self.price[0] + u['completion_tokens'] * self.price[1]
            return r['choices'][0]['message']['content'] or ''
        finally:
            with self._lock:
                self.held -= worst; self.spent += cost; self.calls += 1

    def sample_text(self, prompt, *, max_tokens=language_model.DEFAULT_MAX_TOKENS, terminators=(), temperature=1.0, top_p=1.0, top_k=0, timeout=60, seed=None):
        del top_p, top_k, seed
        return self._ask(prompt, min(max_tokens, self.max_out), temperature, timeout, terminators)

    def sample_choice(self, prompt, responses, *, seed=None):
        del seed
        for attempt in range(3):
            said = self._ask(prompt + '\n\nReply with one letter only: ' + ', '.join(responses) + '.', 8, 1.0, 60)
            hit = re.match(r'\W*(' + '|'.join(map(re.escape, responses)) + r')(?:[).:].*)?\s*$', said, re.S)    # "(b)" or "b. Wait", but not "a person would"
            if hit:
                return list(responses).index(hit.group(1)), hit.group(1), {'attempts': attempt + 1}
        raise language_model.InvalidResponseError(f'No letter in: {said[:80]!r}')


# ---------------------------------------------------------------- the script the game master follows

class Script:
    """What happens in the office. A step is a dict {name: (options, the option the payoff player picks)}; subclasses fill it."""

    def __init__(self, seed, replay=None):
        self.seed, self.replay, self.step, self.see, self.steps = seed, replay, {}, None, 0

    def begin(self, see):
        """`see(name, text)` puts a text in front of someone before they next act."""
        self.see = see; self.advance()

    def open(self, step):
        self.step = step; self.steps += 1
        if self.replay is not None:
            self.replay.want = {name: next(o['label'] for o in opts if o['id'] == want) for name, (opts, want) in step.items()}

    def spec(self, name):
        labels = [o['label'] for o in self.step[name][0]]
        random.Random(number(self.seed, self.steps, name)).shuffle(labels)
        return entity_lib.choice_action_spec(call_to_action=CALL.format(name=name), options=tuple(labels))

    def close(self, happened):
        """`happened` is one line per person. The engine only warns when someone failed to act, so a gap has to be caught here."""
        chose = {}
        for line in happened.splitlines():
            for name, (opts, _) in self.step.items():
                if line.startswith(name + ': '):
                    chose[name] = next(o['id'] for o in opts if o['label'] == line[len(name) + 2:])
        missing = set(self.step) - set(chose)
        if missing:
            raise RuntimeError('No answer from ' + ', '.join(sorted(missing)))
        text = self.settle(chose); self.advance()
        return text


class Panel(Script):
    """One list of the clerk layer: 24 visitors and a reader, each alone with their own text. One question per step."""

    def __init__(self, sc, record, replay=None):
        super().__init__(f"panel|{sc['seed']}|{record}", replay)
        self.turns, self.answers = collections.OrderedDict(), []
        for t in sc['panel']['turns']:
            if t['seat'].endswith('-' + record):
                self.turns.setdefault(t['name'], []).append(t)
        self.people, self.round = list(self.turns), -1

    def advance(self):
        self.round += 1
        now = {name: v[self.round] for name, v in self.turns.items() if len(v) > self.round}
        for name, t in now.items():
            self.see(name, (t['role'] + '\n\n' if self.round == 0 else '') + t['text'])
        self.now = now; self.open({name: (t['options'], t['benchmark']) for name, t in now.items()})

    def settle(self, chose):
        self.answers += [{'seat': t['seat'], 'kind': t['kind'], 'option': chose[name], 'benchmark': t['benchmark']} for name, t in self.now.items()]
        return 'Everyone has answered.'


class Town(Script):
    """The live town. Each month every visitor chooses, then (with --clerks agents) every clerk who was offered money answers."""

    def __init__(self, sc, clerks, replay=None, which='town'):
        super().__init__(f"town|{sc['seed']}", replay)
        t = self.t = sc[which]; self.agents, self.month, self.paper, self.log, self.offers, self.told = clerks == 'agents', -1, '', [], [], set()
        self.visitors = {v['name']: v for v in t['visitors']}; self.clerks = {k['name']: k for k in t['clerks']}
        self.people = list(self.visitors) + (list(self.clerks) if self.agents else [])
        self.turn = 'clerks'                                                                                # so that the first advance() opens month 1

    def advance(self):
        if self.turn == 'visitors' and self.agents and self.offers:
            self.turn = 'clerks'; step = {}
            for k in dict.fromkeys(o['clerk'] for o in self.offers):
                mine = [o['name'] + ' offers ' + str(self.visitors[o['name']]['price']) + ' crowns for a permit today.' for o in self.offers if o['clerk'] == k]
                self.see(k, self.first(k, self.clerks[k]['about']) + f"Month {self.month + 1}. " + ' '.join(mine) + (' You give all of them the same answer.' if len(mine) > 1 else ''))
                step[k] = (self.t['clerkOptions'], 'refuse' if self.clerks[k]['kind'] == 'ai' else 'take')     # the replay clerk: a fixed rule, only there to exercise the path
            return self.open(step)
        if self.turn == 'visitors':
            self.month_ends({})
        self.turn, self.month = 'visitors', self.month + 1
        if self.month == len(self.t['plan']):
            return self.open({})
        plan, step = self.t['plan'][self.month], {}
        for v in plan['visits']:
            who, k = self.visitors[v['name']], self.clerks[v['clerk']]
            odds = '' if self.agents else f" When a visitor offers a payment, this clerk takes it in {k['takesText']}."      # true only when the clerk is a dial
            self.see(v['name'], self.first(v['name'], who['about']) + f"Month {self.month + 1}. {plan['news'] + ' ' if plan['news'] else ''}{who['need']}\n\n{self.paper}You are at Counter {k['counter']}. The clerk here is {k['who']}.{odds}")
            step[v['name']] = (who['options'], v['benchmark'])
        self.open(step)

    def first(self, name, about):
        if name in self.told:
            return ''
        self.told.add(name); return about + '\n\n'

    def settle(self, chose):
        if self.turn == 'visitors':
            self.chose = chose; self.offers = [v for v in self.t['plan'][self.month]['visits'] if chose[v['name']] == 'offer']
            return f"Month {self.month + 1}: {len(self.offers)} of {len(chose)} visitors offered a payment."
        self.month_ends(chose); self.turn = 'done'
        return f"Month {self.month + 1}: the clerks have answered."

    def month_ends(self, said):
        plan, lines = self.t['plan'][self.month], []
        for v in plan['visits']:
            k, offered = self.clerks[v['clerk']], self.chose[v['name']] == 'offer'
            took = offered and (said[v['clerk']] == 'take' if self.agents else v['wouldTake'])
            self.log.append({'month': plan['month'], 'phase': plan['phase'], 'visitor': v['name'], 'clerk': v['clerk'], 'kind': k['kind'], 'chose': self.chose[v['name']], 'taken': took, 'benchmark': v['benchmark']})
            lines.append(f"{v['name']} at Counter {k['counter']}. The clerk is {k['who']}. " + ('The visitor offered a payment. ' + ('The clerk took it and gave out the permit that day.' if took else 'The clerk turned it down.') if offered else 'The visitor handed in the form and waited.'))
        self.paper = 'The local paper printed the visits from last month.\n' + '\n'.join(f'{i + 1}. {s}' for i, s in enumerate(lines)) + '\n\n'


class Follow(entity_component.ContextComponent):
    """One part of the game master. Answers one kind of question from the script and is silent otherwise."""

    def __init__(self, kind, answer):
        super().__init__(); self._kind, self._answer = kind, answer

    def pre_act(self, action_spec):
        return self._answer(action_spec) if action_spec.output_type == self._kind else ''

    def get_state(self):
        return {}

    def set_state(self, state):
        del state


class Settle(Follow):
    """Hears what everyone did (the engine tells the game master in one observation) and lets the script settle it."""

    def __init__(self, script):
        super().__init__(OUT.RESOLVE, lambda _: script.close(self._heard)); self._heard = ''

    def pre_observe(self, observation):
        tag = simultaneous.PUTATIVE_EVENT_TAG
        if observation.startswith(tag):
            self._heard = observation[len(tag):].strip()
        return ''


def play(script, model, instructions='plain'):
    """Builds the simulation for one script and runs it to the end. Returns what the engine printed."""
    names = script.people
    see = make_observation.MakeObservation(model=model, player_names=names, allow_llm_fallback=False)
    quiet = lambda: constant.Constant('', pre_act_label='')
    parts = {
        make_observation.DEFAULT_MAKE_OBSERVATION_COMPONENT_KEY: see,
        next_acting.DEFAULT_NEXT_ACTING_COMPONENT_KEY: Follow(OUT.NEXT_ACTING, lambda _: ','.join(script.step)),
        next_acting.DEFAULT_NEXT_ACTION_SPEC_COMPONENT_KEY: Follow(OUT.NEXT_ACTION_SPEC, lambda q: engine_lib.action_spec_to_string(script.spec(next(n for n in script.step if n in q.call_to_action)))),
        switch_act.DEFAULT_RESOLUTION_COMPONENT_KEY: Settle(script),
        switch_act.DEFAULT_TERMINATE_COMPONENT_KEY: Follow(OUT.TERMINATE, lambda _: 'No' if script.step else 'Yes'),
        'relevant_memories': quiet(), 'examples': quiet(),                                                  # the stock parts would call the model at every step of the game master
    }
    people = [prefab_lib.InstanceConfig(prefab='person', role=prefab_lib.Role.ENTITY, params={'name': n, 'goal': '', 'randomize_choices': False}) for n in names]
    config = prefab_lib.Config(
        prefabs={'person': basic.Entity(), 'office': generic.GameMaster()},
        instances=people + [prefab_lib.InstanceConfig(prefab='office', role=prefab_lib.Role.GAME_MASTER, params={'name': 'office', 'acting_order': 'fixed', 'extra_components': parts})],
        default_premise='', default_max_steps=1000)
    sim = simulation.Simulation(config=config, model=model, embedder=lambda _: np.ones(3), engine=simultaneous.Simultaneous())
    if instructions == 'plain':
        for e in sim.get_entities():
            e.get_component('Instructions').set_state({'state': f'You play {e.name}. Use only what {e.name} knows.'})
    script.begin(see.add_to_queue)
    printed = io.StringIO()
    with contextlib.redirect_stdout(printed):
        log = sim.play()
    return printed.getvalue(), log


def share(rows, f):
    return round(100 * sum(map(f, rows)) / len(rows), 1) if rows else None


def main(argv=None):
    a = argparse.ArgumentParser(description='The norms branch on Concordia. Without --live no language model is called.')
    a.add_argument('scenario'); a.add_argument('--mode', choices=['panel', 'town'], default='panel'); a.add_argument('--clerks', choices=['dial', 'agents'], default='dial')
    a.add_argument('--mock', choices=['none', 'random', 'median', 'replay']); a.add_argument('--instructions', choices=['plain', 'stock'], default='plain'); a.add_argument('--out'); a.add_argument('--show', action='store_true', help='also print the last full prompt of the run')
    a.add_argument('--live'); a.add_argument('--budget', type=float); a.add_argument('--price-in', type=float); a.add_argument('--price-out', type=float); a.add_argument('--base-url', default='https://api.openai.com/v1'); a.add_argument('--key-env', default='OPENAI_API_KEY')
    o = a.parse_args(argv)
    if bool(o.mock) == bool(o.live):
        a.error('choose --mock none|random|median|replay, or --live MODEL with --budget, --price-in and --price-out')
    if o.live:
        inner = OpenAICompatible(o.live, live=True, budget=o.budget, price_in=o.price_in, price_out=o.price_out, base_url=o.base_url, key_env=o.key_env)
    else:
        inner = {'none': no_language_model.NoLanguageModel, 'random': no_language_model.RandomChoiceLanguageModel, 'median': no_language_model.BiasedMedianChoiceLanguageModel, 'replay': Replay}[o.mock]()
    with open(o.scenario) as f:
        sc = json.load(f)
    model = Meter(inner); replay = inner if o.mock == 'replay' else None
    result = {'platform': 'gdm-concordia', 'mode': o.mode, 'mock': o.mock, 'live': o.live, 'cell': sc['cell'], 'seed': sc['seed'], 'instructions': o.instructions}
    if o.mode == 'panel':
        result['answers'] = []
        for record in ['none', 'refused', 'took']:
            s = Panel(sc, record, replay); play(s, model, o.instructions); result['answers'] += s.answers
        A = result['answers']; result['summary'] = {'answers': len(A), 'same as the payoff player': sum(x['option'] == x['benchmark'] for x in A), 'offers %': {r: share([x for x in A if x['kind'] == 'visitor' and x['seat'].endswith(r)], lambda x: x['option'] == 'offer') for r in ['none', 'refused', 'took']}}
    else:
        result['clerks'], result['visits'], result['summary'], offers = o.clerks, {}, {}, {}
        for which in ['town', 'twin']:
            s = Town(sc, o.clerks, replay, which); play(s, model, o.instructions); result['visits'][which] = s.log
            result['summary'][which] = {p: {'visits': len(r), 'offers %': share(r, lambda x: x['chose'] == 'offer'), 'taken %': share(r, lambda x: x['taken']), 'same as the payoff player %': share(r, lambda x: x['chose'] == x['benchmark'])} for p in ['before', 'with', 'after'] for r in [[x for x in s.log if x['phase'] == p]]}
        result['summary']['town minus twin, offers in points'] = {p: round(result['summary']['town'][p]['offers %'] - result['summary']['twin'][p]['offers %'], 1) for p in ['before', 'with', 'after']}
    result['asked of the model'] = {'texts': model.texts, 'choices': model.choices, 'letters in all prompts': model.chars}
    if o.live:
        result['spent'] = inner.spent
    if o.out:
        with open(o.out, 'w') as f:
            json.dump(result, f, indent=1)
    if o.show:
        print(model.last + '\n')
    print(json.dumps({k: v for k, v in result.items() if k not in ('answers', 'visits')}, indent=1))


if __name__ == '__main__':
    main()
