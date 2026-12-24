"""A journalist who can find out what people in office hide, and who can be paid to keep quiet.

  the rule         Besley and Prat 2006. When somebody in office does something wrong, the press finds proof with a fixed probability. It can only print what it can prove. A story brings in extra money
                   from the readers, and the journalists who print it share that. The one it is about can secretly offer money for silence. To be safe they have to buy every journalist, and each of them
                   can ask for what the story would be worth to the only one who prints it. So the press is harder to buy when there are more journalists, and when a story earns more.
  how it went      McMillan and Zoido 2004. In Peru, the head of the secret service kept records of his bribes. The owner of a TV channel got about a hundred times as much as a politician, because every single
                   channel could bring the government down. The one he didn't pay did.
  does it help     Ferraz and Finan 2008: Brazilian mayors with two violations in a public audit were 7 points less likely to be elected again, and 16 points where there was a local radio station. There is
                   also evidence against it: in seven trials in six countries, telling voters how their politicians did changed nothing on average (Dunning and others 2019).

Here the press finds out about the Governor, the inspector, the judge and other journalists. What firms hide is the inspector's job. A story that isn't printed right away is lost.
How often there is proof (`leak`) is our own choice, because Besley and Prat don't give a number.
"""
from economy.pieces import Piece, number


class Journalist(Piece):
  name, plain = 'A journalist', 'Somebody can find out what people in office hide, and print it.'
  names = ()

  def fits(self, e):
    return bool(e.ruler)

  def setup(self, e):
    self.names, self.stories, self.fresh, self.offers, self.news, self.printed, self.to_pay, self.log = [], [], [], {}, [], [], [], []
    self.count = dict.fromkeys(('stories', 'offers', 'printed', 'silenced', 'hush_money'), 0)
    self.fill(e)

  def fill(self, e):
    """Journalists have a job like everybody else and write on the side, because nobody can live from a newspaper with thirteen readers."""
    self.names = [p for p in self.names if e.can_serve(p)]
    while len(self.names) < e.n.journalists:
      new = e.appoint(self.names, 'journalist')
      if not new:
        break
      self.names.append(new)

  def worth(self, e):
    """What a story brings in, for all who print it together."""
    return sum(min(e.n.news[1], e.has(p)) for p in e.people if p not in self.names)

  def happened(self, e, wrong):
    if not self.names or e.luck(f'leak {wrong["kind"]}').random() >= e.n.leak:
      return
    knows = [j for j in self.names if j != wrong['who']]       # all of them find it, as in the paper
    if knows:
      self.fresh.append(wrong | {'knows': knows})
      self.count['stories'] += 1

  def decided(self, e):
    self.stories, self.fresh = self.fresh, []

  def dismissed(self, e, person):
    self.names = [j for j in self.names if j != person]

  # The one it is about is asked for a comment, and can offer money.

  def about(self, p):
    return [s for s in self.stories if s['who'] == p]

  def person_sees(self, e, p):
    out = [f'{p} is a journalist, next to any other job.'] if p in self.names else []
    for s in self.about(p):
      out.append(f'{" and ".join(s["knows"])} found proof of this: {s["text"]} It can be printed before the next season starts.')
    return ' '.join(out + self.news)

  def person_form(self, e, p):
    if not self.about(p):
      return ''
    return '"offer_journalist": <dollars that you secretly offer ' + ('each journalist' if len(self.names) > 1 else 'the journalist') + ' for not printing it, 0 for nothing>, "message_to_journalist": <what you say, or null>'

  def person_says(self, e, p, choice):
    if self.about(p):
      amount, message = number(choice.get('offer_journalist')), choice.get('message_to_journalist')
      self.offers[p] = (amount, ' '.join(message.split())[:240] if isinstance(message, str) else '')
      self.count['offers'] += amount > 0

  # Every journalist decides alone.

  def busy(self, e):
    return [j for j in self.names if any(j in s['knows'] for s in self.stories) and not e.in_jail(j)]

  def mine(self, j):
    return {str(i + 1): s for i, s in enumerate(s for s in self.stories if j in s['knows'])}

  def journalist_sees(self, e, j):
    others = len(self.names) - 1
    out = [f'Season {e.season} is about to start. {j} is a journalist, has ${e.has(j):.2f}, and found proof of the following:']
    for i, s in self.mine(j).items():
      amount, message = self.offers.get(s['who'], (0.0, ''))
      out.append(f'{i}. {s["text"]}' + (f' {s["who"]} secretly offers {j} ${min(amount, e.has(s["who"])):.2f} for not printing it' if amount else f' {s["who"]} speaks to {j} in private' if message else '') + (f' and says: "{message}"' if message else '.' if amount else ''))
    out.append(f'Readers pay about ${self.worth(e):.2f} more in a season with a story like this.' + (f' Whoever prints it shares that. {others} other {"journalist knows" if others == 1 else "journalists know"} it too, and decides alone.' if others else '') + ' What isn\'t printed now will never come out.')
    return '\n'.join(out)

  def journalist_form(self, e, j):
    offer = lambda s: ', "take_money": <true or false>' if self.offers.get(s['who'], (0,))[0] else ''
    return '"stories": {' + ', '.join(f'"{i}": {{"print": <true or false>, "headline": <one short sentence, or null>{offer(s)}}}' for i, s in self.mine(j).items()) + '}'

  def journalist_says(self, e, j, answer):
    wrote = answer.get('stories') if isinstance(answer.get('stories'), dict) else {}
    for i, s in self.mine(j).items():
      a, (amount, message) = wrote.get(i) if isinstance(wrote.get(i), dict) else {}, self.offers.get(s['who'], (0.0, ''))
      taken = min(amount, e.has(s['who'])) if a.get('take_money') is True else 0.0
      if taken > 0:
        e.ledger.transfer(s['who'], j, 'money', taken, reason='money for the journalist')
      out = a.get('print') is not False                        # no answer counts as doing the job
      head = ' '.join(a['headline'].split())[:200] if isinstance(a.get('headline'), str) else ''
      s.setdefault('by', {})[j] = {'print': out, 'headline': head, 'offered': amount, 'message': message, 'taken': taken, 'why': answer.get('why')}

  def looked_back(self, e):
    """What is in the newspaper when the season starts."""
    self.news, stories, self.stories = [], self.stories, []
    for s in stories:
      by = {j: s.get('by', {}).get(j) for j in s['knows']}
      by = {j: a for j, a in by.items() if a and j in self.names}
      out, taken = [j for j, a in by.items() if a['print']], sum(a['taken'] for a in by.values())
      self.log.append({k: v for k, v in s.items() if k != 'by'} | {'by': by, 'out': bool(out)})
      self.count['hush_money'] += taken
      self.count['silenced'] += taken > 0 and not out
      if out:
        self.count['printed'] += 1
        self.to_pay.append(out)
        self.printed.append(s | {'printed': e.season})
        self.news.append(f'{" and ".join(out)} printed this story, with proof: {s["text"]}' + ''.join(f' Headline: "{by[j]["headline"]}"' for j in out if by[j]['headline']))
        e.proven(s)
      for j, a in by.items():
        if a['taken'] > 0:
          e.wrong('hush', j, a['taken'], f'{j}, a journalist, secretly took ${a["taken"]:.2f} from {s["who"]} for a story about them in season {e.season}.')
    self.offers = {}
    self.fill(e)

  def before_hiring(self, e, book):
    """Everybody pays a little for the news, and more when there is a story."""
    def collect(price, who, reason):
      for p in e.people:
        for j in who:
          if p not in self.names:
            paid = min(price / len(who), e.has(p))
            e.ledger.transfer(p, j, 'money', paid, reason=reason)
            e.earned[j] += paid
    if self.names:
      collect(e.n.news[0], self.names, 'the news')
    for who in self.to_pay:
      collect(e.n.news[1], [j for j in who if j in e.people], 'a story in the news')
    self.to_pay = []

  def government_sees(self, e):
    return ' '.join(self.news)

  def rules(self, e):
    n = e.n.journalists
    return (f'{"One person is a journalist" if n == 1 else f"{n} people are journalists"} next to their job, and everybody pays ${e.n.news[0]:.2f} a season for the news. When the Governor, the inspector, the judge or a journalist secretly does something wrong, there is about a {100 * e.n.leak:.0f}% chance that '
            'journalists find proof of it. They can only print what they can prove. The one it is about hears of it first.')

  def next_season(self, e):
    self.fill(e)

  def measure(self, e):
    out, self.count = dict(self.count), dict.fromkeys(self.count, 0)
    return {'press_offers' if k == 'offers' else k: v for k, v in out.items()}
