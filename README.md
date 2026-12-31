# Saltpine

The engine of [Saltpine Isles](https://saltpine-isles.github.io/), a cozy island-building game that runs entirely in the browser: found a company, claim an island, lay the roads by hand, feed a town, sail your goods between harbors, and light the Great Beacon.

By itself it is a whole game on two light boards seen from above, **Flat** and **Facts**. The 3D houses, the walk through town, the wardrobe and the workshop come from [saltpine-art](https://github.com/saltpine-isles/saltpine-art), which has a license of its own.

| Repository | |
|---|---|
| **saltpine** | The engine: rules, islands, companies, boards, sound. Apache-2.0 |
| [saltpine-art](https://github.com/saltpine-isles/saltpine-art) | Models, patterns, the walk, the wardrobe, the workshop. For noncommercial use |
| [saltpine-server](https://github.com/saltpine-isles/saltpine-server) | For playing together, on a machine of your own. Apache-2.0 |
| [saltpine-isles.github.io](https://github.com/saltpine-isles/saltpine-isles.github.io) | The public site, put together from the first two |

## Run it

Plain files, no build step, no packages. With Node 22 or later:

```sh
git clone https://github.com/saltpine-isles/saltpine
node saltpine/tools/serve.mjs                          # http://localhost:8000, the engine alone

git clone https://github.com/saltpine-isles/saltpine-art
node saltpine/tools/serve.mjs 8000 saltpine-art        # with the art

node saltpine/tools/join.mjs out saltpine-art          # both in one folder, for any static host (https or localhost)
```

## How it works

The world runs in a worker beside the page. The first tab you open hosts it, other tabs join in, and when the hosting tab closes another takes over.

| | |
|---|---|
| `site/js/config.mjs` | What this copy offers, where its art is, and the server it plays on, if any |
| `site/js/world/` | The game itself: goods, buildings, ships, how islands are made, the first steps, and the companies the computer plays. Knows no screen and no browser |
| `site/js/host/` | `host.mjs` keeps the clock, judges orders and tells pages what changed. Beside it: the worker it runs in, its storage, and how a page speaks to it |
| `site/js/board/` | Drawing the map, and the panels. An art part enters itself in `looks.mjs` and `view.mjs` |
| `site/js/pages/`, `site/js/sound/` | The window that holds the pages; what you hear |

Nothing in here may lean on the art part, and a test sees to it. An art part has two doors: `art/js/page.mjs`, loaded by the board, and `art/js/kit.mjs`, loaded by the host.

On a server the host can keep **fog**: every company has a chart of its own (`chartOf` in `rules.mjs`), and each browser is told only what its company may know (`snapshot` in `host.mjs`). Alone, everybody shares one chart, as ever. A company belongs to the browsers that founded it or picked its passcode, two pictures in the right order (`pick`), and a server may keep the worlds for admins (`role`).

Worlds live in the browser's own storage and are sent nowhere. **World → File** keeps a copy of one you care about. A world begins small and grows where your ships sail, as far as you allow under **World**.

## Tests

```sh
node test/base.mjs                                               # the engine alone, publishing, joining
node test/sea.mjs                                                # a sea that grows: orders, messages, saves, files
node test/lights.mjs                                             # the lights after the Great Beacon: a whole chain, in the fog and without it
node test/fog.mjs                                                # every company sees only what it charted, and is run only by its own
for n in 1 2 3 4; do PART=$n/4 node test/harm.mjs & done; wait   # world files that mean harm
for p in rules looks realm fields hills ai; do ONLY=$p node test/test.mjs -q & done; wait
```

`fields` and `hills` each play a whole game, from landfall to the Great Beacon. `test/tabs.mjs` checks two tabs in a real browser.

## License

[Apache License 2.0](LICENSE). The recordings in `site/sound/` are CC0, see [CREDITS.md](CREDITS.md). The worlds you make in the game are yours.

Contributions: see [CONTRIBUTING.md](CONTRIBUTING.md).
