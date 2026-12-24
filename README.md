# Far Haul

A 3D space game for desktop browsers, built with Three.js. You are a robot. You fly from a mothership down to the planets, mine minerals, sell them, and buy better robots, ships and gear.

**Play it:** https://leiser1234.github.io/farhaul/

Mouse and keyboard, or a gamepad. Best on a computer with a graphics card.

## What is in here

- `v17` is the newest version. Every version has its own folder, and older ones are never changed.
- `vN/site` is the game. `vN/far-haul-offline.html` is the whole game in one file: download it and double-click.
- `vN/GAME.md` explains the game. `vN/KNOWLEDGE_BASE.md` explains the code. `vN/NEW_WORLD_PROMPT.md` is for building a new planet with an AI model.
- `GeminiWorlds` and `AstraWorlds` are planets made by other AI models, as they were delivered.

## Run it on your own computer

    cd v17/site
    python -m http.server 8000

Then open http://localhost:8000

## Add a new version

1. Put it in its own folder, for example `v18`.
2. Change `v17` to `v18` in the two places in `index.html`, and in this file.
3. `git add -A`, `git commit -m "Version 18"`, `git push`
