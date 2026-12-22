# Noisewater Labs website: notes for Claude

Keep replies short and in plain words, with no code talk. Read `README.md` first.

## The idea (keep it)

A particle lab. At the top, the badge stands inside a particle accelerator, with every main app one tap away below it. **The page is for browsing; the smash is only a toy.** Hold its button, let go, and the crash builds a random project out of particles (`src/grains.js`). Nothing may ever be reachable only by smashing. The smash belongs to that button, and in small to a tap on an object. **Between everything else the page stays calm:** an object drifts apart into dust and the next one gathers, and pictures settle in grain by grain. The owner found smashes everywhere too strong, so don't bring them back.

The name is not a theme. Don't bring back water, waves, sound patterns or noise jokes; the owner asked for them to go.

Each app gets a **stage** (full screen, its own flat colour, its object, one sentence, a short equation of what goes in and what comes out) and then **paper** (calm, light, near-black 18 px text). Readability comes first: particles fly over stages and pictures, never behind text for more than a moment. Fonts: Lexend for names, Atkinson Hyperlegible Next for reading. Slate and gold belong to the lab itself.

**Stagehand is about you, the visitor:** you play, you sing, you practise, you learn a new instrument, and any song becomes a piano arrangement you can really play. Say what the person does, not what the app has. **"Thousands of songs from your favorite bands"** (the owner's words) must be plain to see: it is in the opening and in the line-up of names (`#bands`), always with the line that you bring the songs and that the artists are not connected. Names only, never their music, pictures or logos. Right under them: "As long as there's a file for it, Stagehand plays it" and the built-in search engine (`#finder`), with real artist names in its picture (the owner asked for them: made-up or traditional ones don't show that you can find anybody). Leave out songs on Stagehand's list of paid ones (`officiallist.js`), because it doesn't fetch those. It is the owner's best work, so its features lead (`features` in `projects.json`) and the pedals come last and small. Each pedal on the page has its own recording, a real guitar through Stagehand's real pedal (`song/pedals.mjs`); never go back to shared stand-in effects. The Nothing pedal does not react to a tap at all (no sound, glow or movement); keep it that way and don't explain it on the page. **The song's own tone** (`#songtone`) comes before them: Stagehand reads the amp, cabinet, pedals and every knob from the song file and sets them to the same numbers. That is what "extremely accurate" stands on, together with the drives and fuzzes following the real circuits (`native/dsp/sh_drive.c`). It does not listen to the recording and copy it, so never say that it does. The owner wanted this shown, not demoed: one real picture and eight real-world pedals to tap. Stagehand's TS9 and Klon pictures sit on pedals built from other circuits, so they are not in that row. Films of somebody playing always use the **Expert** part, to show how far it goes. **Piano leads all of them** (any song arranged for your own piano, on screen or in VR), right under the song. Show the real piano being played. Leave out the ghost that writes the parts: it suits the app, but out of its context it looks out of place (the owner's call). No made-up guitar beside the piano.

**Controls (`src/ctl.js`, `src/ctl.css`).** One rule: round things are for pressing and moving, square things are for looking at. Every control is a small accelerator: press it and a bead of light laps its rim. Use the ready-made parts and never a bare arrow or an outlined box: `Ctl.beam(ul)` for anything that slides sideways, `Ctl.rail(box, attribute)` for a row of choices, `Ctl.orb(direction, label)` for a round arrow, and a plain `<a>` inside `.go` for a button (its icon is added for you). On phones a dock at the bottom steps from app to app.

**Small tools (`src/tools.js`).** Each one is a toy that behaves like its app, on made-up data and labeled as a sample. Headsup leads, and its alerts use the app's own wording (`cards.py`). They move only while on screen, and stop showing themselves off once somebody touches them. The owner likes the TV Dashboard card as it is: leave it alone.

**TV Dashboard and Game Night are separate projects.** Never show one inside the other's pictures.

## Where things stand (December 22, 2026)

Version 1.2.0 (piano first, 37 real pedal sounds, playable small tools) is live at https://drnoisewater.github.io/Website/. Every push to `main` puts the site live by itself. There are no checks on a pull request; they run on `main`, right before the site goes live.

**Releases:** a cloud session is refused when it tries to make one, so give the owner a filled-in GitHub "new release" link to press Publish on: tag `vX.Y.Z` on `main`, title "Noisewater Labs X.Y.Z", its part of `CHANGELOG.md` as the notes, nothing to attach. As of December 22, 1.2.0 was waiting for that press (with the 1.1.0 part in its notes too, as 1.1.0 was never released).

Not yet tried on a real phone, and nobody has listened to the sound since the last change.

## Everyday jobs

- **A repo needs a proper line:** edit its entry in `content/projects.json`: `name`, `symbol` (unique, two letters), `repo` (exact), `family`, `made`, `line` (one short sentence), and `section` (the id of its own spot on the page, down to its own card, such as `tv-dashboard`; never just the group) or `link`.
- **Numbers in text:** never type a version or a count into `index.html`. Use `{{count}}`, `{{games}}`, `{{commits}}`, `{{lines}}`, `{{asOf}}`, `{{Repo.version}}`, `{{Repo.weeks}}`, `{{Repo.lines}}`. They work in `projects.json` too.
- **Pictures:** PNG in `shots/`, `npm run pictures`, then `["name", "caption"]` under `pictures`, or `{tab, picture, phone, caption}` under `tabs`. Only real screenshots of the running app. No home addresses, street names, IPs, tokens or real people's names in them.
- **What an app can do:** `features` in `projects.json`, as `["picture", "heading", "sentence", width]` (width out of 12), shown by `<ul class="feats" data-f="name">`. Side by side on a big screen, a row to swipe on a phone.
- **Which version of a repo:** always look at `main`. GitHub's default branch for some repos has been an old side branch; that once made this page say Game Night had eleven games.
- **A new version:** change it in `package.json` and `package-lock.json`, and add a part to `CHANGELOG.md`.
- **New app pictures:** how the last ones were staged is in `tools/capture/`; the piano films are in `tools/capture/stagehand/piano/`.
- Finish with `npm run update` and look at `look/phone.png` and `look/desktop.png`.

## A new full section

1. `src/index.html`: copy an existing `<section>` with its `.stage` and `.paper`. Give it an id, and `data-el` (its symbol) and `data-g` (its shape).
2. `src/site.css`: a line with its `--bg`, `--ink` and `--paper`. The colour should come from the project and not match its neighbours.
3. `src/grains.js`: a maker in `make` (push grains with `C.add(x, y, z, r, g, b, alpha, tag)`, inside about ±1) and a line in `set` (`solid: 1` hides the far side, `px` is grain size, `s` is size). From a cut-out picture, `relief('img/x.webp', { w, size, depth })` is enough.
4. `src/site.js`: a line in `APPS`, and in `own` so the collider can build it.
5. `content/projects.json`: point the project's `section` at the new id.
6. See it without waiting, in the browser console: `Grains.debug('shape', document.querySelector('#id .spec'))`.

A picture that should land out of particles goes in `<div class="mat" data-src="img/s/x.webp">`.

## Rules

- Facts come from the repo's README or code. No invented reviews, numbers or quotes.
- **Never show the owner's home.** FengShui's own house, floor plan and layouts stay off the page, and so do links to its live site and code. The sample room is made up; only the furniture models come from the app.
- No commercial songs, not even a few seconds. The demo song is traditional ("Drunken Sailor"). It has to sound like a real band: real recorded instruments and natural voices, never generated tones or a robot singer. See `song/README.md`.
- Private repos stay off the page unless the owner says otherwise.
- Deal Night is an unofficial fan project: say so, and don't offer a download.
- Undertone grew out of OpenWhisp (MIT): keep that credit. In its demo, the spoken side has no punctuation, spoken or written. Keep the credits in the footer.
- No emoji icons, no slogans, no build tools or frameworks. AVIF doesn't work everywhere the page is shown: use WebP.
- It must work at 360 px wide without sideways scrolling, with reduced motion, and without WebGL (`.nogl`).
