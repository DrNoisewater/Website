# Noisewater Labs website

The site updates itself. Every morning, and on every push to `main`, GitHub collects fresh numbers from every public repo, rebuilds the page, opens it in Chrome to check it, and publishes it. If the check fails, the old page stays up.

## What happens on its own

- Start dates, lines of code, project count and saved changes
- **The list of games in Game Night**, read from its code. Add a game there and it shows up here
- **New public repos appear in the table by themselves** and in the collider toy, with a stand-in line until you write one

Numbers always come from a repo's `main` branch when it has one.

## What you change

| You want to | Do this |
|---|---|
| Write up a new repo, or fix a line in the table | Edit `content/projects.json` |
| Hide a repo | Add its name to `hide` in `content/projects.json` |
| Swap or add a picture | Put a PNG in `shots/`, then list it under `pictures` or `tabs` in `content/projects.json` |
| Change the words under the song, the piano films or the silent films | `song` and `captions` in `content/projects.json` |
| Retake pictures of the browser apps | Actions → **Site** → Run workflow → tick the box |
| Give a project its own full section | Ask Claude (below) |

You can do all but the last from the GitHub app or website on your phone. Commit to `main` and the site follows a few minutes later.

## With Claude

Open this repo in Claude Code and say what you want in plain words, for example:

> Add a section for Boo & Breakfast, with a particle ghost.

`CLAUDE.md` tells Claude how everything fits together.

## On a computer

```bash
npm install
npm run update   # collect, make pictures, build, check
npm start        # look at it
```

## First-time setup

1. Settings → Pages → Source: **GitHub Actions**
2. Actions → **Site** → Run workflow

The site is then at https://drnoisewater.github.io/Website/

## Where things are

| | |
|---|---|
| `content/projects.json` | Every project and its line, the pictures, tabs, captions and song words |
| `content/live.json` | Numbers from GitHub. Written by the collector; don't edit |
| `shots/` | Original screenshots |
| `src/index.html`, `src/site.css` | The page and its look. `{{count}}`, `{{games}}`, `{{commits}}`, `{{lines}}`, `{{asOf}}`, `{{Stagehand.version}}` are filled in when it's built |
| `src/grains.js` | The particles: the accelerator, the bursts and every shape |
| `src/site.js` | Everything else that moves |
| `src/room.js`, `src/room.css`, `src/img/room/` | The sample room in FengShui |
| `src/ctl.js`, `src/ctl.css` | The controls: arrows, tabs, buttons, menu and the dock on phones |
| `tools/capture/` | How the app pictures were staged |
| `CHANGELOG.md` | What changed in each version |
| `src/sims.js` | The eight small live sketches |
| `src/tools.js` | The small tools, each one something to play with |
| `song/` | The demo song: the tune, and how the sound and the films were made |
| `src/audio/`, `content/stems.json` | The song's separate parts for the mixer, made by `song/stems.py` |
| `scripts/` | collect, shoot, pictures, build, check |
