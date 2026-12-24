"""Two ways to match buyers and sellers, taken from other projects and checked against their own code in test_pieces.py.

  clearing_house   Concordia, MarketPlace._clear_auction: the highest offer meets the lowest asking price, and they split the difference
  call_auction     WonderEcon, StockMarket.run_auction: one price for everybody, the one at which most shares change hands
"""


def clearing_house(bids, asks, can_pay):
  """bids and asks are (name, price, units). can_pay(name) is the money a buyer has left. Returns a list of (buyer, seller, units, price).

  Concordia turns a buyer down who can't pay for everything. Here they get as much as they can pay for, because food and goods can be split.
  """
  bids = [[n, p, q] for n, p, q in sorted(bids, key=lambda o: -o[1])]
  asks = [[n, p, q] for n, p, q in sorted(asks, key=lambda o: o[1])]
  spent, deals, i, j = {}, [], 0, 0
  while i < len(bids) and j < len(asks) and bids[i][1] >= asks[j][1]:
    buyer, seller, price = bids[i][0], asks[j][0], (bids[i][1] + asks[j][1]) / 2
    money = can_pay(buyer) - spent.get(buyer, 0)
    units = min(bids[i][2], asks[j][2], money / price if price > 0 else bids[i][2])
    if units > 1e-9:
      deals.append((buyer, seller, units, price))
      spent[buyer] = spent.get(buyer, 0) + units * price
      bids[i][2] -= units
      asks[j][2] -= units
    if asks[j][2] <= 1e-9:
      j += 1
    else:
      i += 1
  return deals


def call_auction(buyers, sellers, last_price):
  """buyers are (name, highest price, money to spend), sellers are (name, lowest price, shares). Returns (price, {name: shares bought, or below zero if sold})."""
  done = {o[0]: 0 for o in buyers + sellers}
  buyers, sellers = sorted(buyers, key=lambda o: -o[1]), sorted(sellers, key=lambda o: o[1])
  best, volume = last_price, 0
  for price in sorted({o[1] for o in buyers + sellers}) if buyers and sellers else ():
    now = min(sum(money // price for _, p, money in buyers if p >= price), sum(n for _, p, n in sellers if p <= price))
    if now > volume:
      best, volume = price, now
  for name, price, left in [(n, p, money // best) for n, p, money in buyers] if volume else ():
    if price >= best:
      done[name] = int(min(left, volume - sum(v for v in done.values() if v > 0)))
  for name, price, shares in sellers if volume else ():
    if price <= best:
      done[name] = -int(min(shares, volume + sum(v for v in done.values() if v < 0)))
  return best, done
