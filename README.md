# Riches

A polished, local pass-and-play browser implementation of the gem-collecting strategy game. Two players take turns collecting gems, reserving developments, buying cards with permanent discounts, attracting nobles, and racing to 15 prestige.

## Run locally

No build step or package installation is required. Start any static file server in this directory, for example:

```bash
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173) in a browser.

## Included rules

- Take three different gem tokens or two matching tokens when at least four remain in the bank.
- Reserve up to three visible or blind development cards and collect a gold joker when available.
- Buy developments from the market or your reserves using tokens, jokers, and permanent card discounts.
- Return tokens after a move when your hand exceeds the 10-token limit.
- Receive a noble visit automatically when your development bonuses satisfy its requirements.
- Finish the current round after a player reaches 15 prestige; ties favor the player with fewer developments.
