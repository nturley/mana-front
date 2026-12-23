# ManaFront

A turn-based 3D grid tactics game that runs in the browser. Two armies of frogs, imps, storm mages, druids and golems fight over a wooden tray of soil and sand. Pick two elements to launch attack lines or raise walls, and break through the enemy back line until they run out of hearts.

Play against the computer (Easy, Medium or Hard), with a friend on the same screen, or watch two computers fight. New players can start with the nine-lesson tutorial.

This is a 3D remake of [MageGrid](https://github.com/paturley/MageGrid).

The [character viewer](viewer/) shows each mage up close, with animations and spells to play.

## Run it on your computer

The game has no build step, but it must be served over HTTP. Opening `index.html` directly won't work.

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. An internet connection is needed, because the 3D library (three.js 0.160.1) and the fonts load from public hosts.

## Host it on GitHub Pages

In the repository, open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.

## Files

| Path | Contents |
| --- | --- |
| `index.html` | The page, 3D scene, effects and turn flow |
| `js/engine.js` | Game rules, spells, heroes and a simple backup computer player |
| `js/ai.js`, `js/model.json` | The computer player and its trained model |
| `js/awards.js` | Player profiles, statistics and achievements |
| `models/` | Characters |
| `portraits/` | Commander portraits |
| `music/`, `sfx/` | Sound |
| `viewer/` | Character viewer: the five mages with their animations and spells |

Profiles and achievements are saved in each player's own browser.
