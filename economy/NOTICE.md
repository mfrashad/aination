# Work by others in this folder

- `data/brecksville.json` comes from Concordia Island in [google-deepmind/concordia](https://github.com/google-deepmind/concordia) (Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0). We kept only the name, age, economic class, personality line and traits of each resident.
- `data/ai-economist-answers.json` holds results that we computed with [salesforce/ai-economist](https://github.com/salesforce/ai-economist) (BSD 3-Clause), to test our own formulas.
- `data/wonderecon-answers.json` holds results that we computed with the code of [WonderEcon](https://arxiv.org/abs/2612.24956) (Apache License 2.0), to test our own share auction.
- `markets.py` follows two rules written by others: how Concordia's `MarketPlace` matches buyers and sellers, and how WonderEcon's `StockMarket` finds one price for a share. Both are written again, and both projects use the Apache License 2.0.
- `master.py` follows the structure of Concordia's `prefabs/game_master/marketplace.py` (Apache License 2.0).
