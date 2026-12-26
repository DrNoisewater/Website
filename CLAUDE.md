# Noisewater Labs website: notes for Claude

Keep replies short and in plain words, with no code talk. Read `README.md` first.

## The idea (keep it)

A particle lab. **The front page is an overview, and every app has a page of its own.** It was one endless page until December 23, 2026; the owner found it far too long ("Stagehand forever, and then some other long stuff"), so keep the front page short (about 9 screens) and put anything long on the app's own page. **Stagehand is an area with chapters** (Overview, Piano, Drums, Songs, Practice, Sound) and a chapter bar that stays in reach.

**The stage (since 2.2.0).** Under the opening, one full-screen stage holds still while you scroll, and every app takes a turn on it: its own film or live scene, and under it the app's color with its name, one sentence and a round arrow. The owner asked for it: each app must show *at once, by moving*, what it is and **how it works** (Deepfield zooming out of the universe, a whole Rube Works machine being mended and run, Undertone writing a complicated phrase, Headsup's road and alert), and the cards had started to look mediocre. So no going back to rows of same-looking rounded cards. **The film is always seen whole, wide and sharp, and nothing covers it:** the owner found close-ups "too zoomed in, you can't see how it works". A tab at the film's corner says what you are looking at (`data-cues` on `.cap`: second, name, size). The logo and the menu button float; there is no strip across the top. **One push, one app:** a swipe, a roll of the wheel or a key moves exactly one app, however hard it is flicked (the owner asked for it: swiping skipped several). `home.js` turns the stage itself; `home.css` keeps the browser from scrolling there.

**The apps' two-letter tiles look like a real periodic table** (the owner asked for it): square colored cells with number, symbol and name, 2, 4 and 6 to a row with the gap in the middle. All the projects further down take the same shape, and the gap holds the card about the one you tapped. The number is the project's own number in that list; `number` and `short` in `apps` step in where there is none or the name is too long. **Names stay plain words:** spelling them in element tiles was tried and thrown out ("get rid of that completely").

At the top of the front page, the badge stands inside a particle accelerator, with every main app one tap away below it. **The page is for browsing; the smash is only a toy.** Hold its button, let go, and the crash builds a random project out of particles (`src/grains.js`). Nothing may ever be reachable only by smashing. The smash belongs to that button, and in small to a tap on an object. **Between everything else the page stays calm:** an object drifts apart into dust and the next one gathers, and pictures settle in grain by grain. The owner found smashes everywhere too strong, so don't bring them back.

The name is not a theme. Don't bring back water, waves, sound patterns or noise jokes; the owner asked for them to go.

Each app's page has a **stage** (full screen, its own flat colour, its object, one sentence, a short equation of what goes in and what comes out) and then **paper** (calm, light, near-black 18 px text). Readability comes first: particles fly over stages and pictures, never behind text for more than a moment. Fonts: Lexend for names, Atkinson Hyperlegible Next for reading. Slate and gold belong to the lab itself.

**Stagehand is about you, the visitor:** you play, you sing, you practise, you learn a new instrument, and any song becomes a piano arrangement you can really play. Say what the person does, not what the app has. **"Thousands of songs from your favorite bands"** (the owner's words) must be plain to see: it is on the front page, in Stagehand's opening and in the line-up of names (`#bands`), always with the line that you bring the songs and that the artists are not connected. Names only, never their music, pictures or logos. Right under them: "As long as there's a file for it, Stagehand plays it" and the way to the built-in search engine (`#finder`, in the Songs chapter), with real artist names in its picture (the owner asked for them: made-up or traditional ones don't show that you can find anybody). The same goes for any picture of a song list: real bands and songs, names only. Leave out songs on Stagehand's list of paid ones (`officiallist.js`), because it doesn't fetch those. It is the owner's best work, so its features lead (`features` in `projects.json`) and the pedals come last and small. Each pedal on the page has its own recording, a real guitar through Stagehand's real pedal (`song/pedals.mjs`); never go back to shared stand-in effects. The Nothing pedal does not react to a tap at all (no sound, glow or movement); keep it that way and don't explain it on the page. **The song's own tone** (`#songtone`) comes before them: Stagehand reads the amp, cabinet, pedals and every knob from the song file and sets them to the same numbers. That is what "extremely accurate" stands on, together with the drives and fuzzes following the real circuits (`native/dsp/sh_drive.c`). It does not listen to the recording and copy it, so never say that it does. The owner wanted this shown, not demoed: one real picture and eight real-world pedals to tap. Stagehand's TS9 and Klon pictures sit on pedals built from other circuits, so they are not in that row. Films of somebody playing always use the **Expert** part, to show how far it goes. **Piano leads all of them** (any song arranged for your own piano, on screen or in VR): it is the first chapter, everywhere the chapters are shown. Show the real piano being played. Leave out the ghost that writes the parts: it suits the app, but out of its context it looks out of place (the owner's call). No made-up guitar beside the piano.

**Drums come second, right after Piano** (since 2.3.0; the owner asked for the Stagehand pages to show them). The kit on that page (`src/kit.js`) behaves like Stagehand: the song's drummer plays until your first hit, then steps aside. Its keys are Stagehand's own, its sounds are real recorded drums (`song/kit.py`), and it plays along to "Discipline" with the chart in `content/drums.json` (seconds, piece, how hard).

**Controls (`src/ctl.js`, `src/ctl.css`).** One rule: round things are for pressing and moving, square things are for looking at. Every control is a small accelerator: press it and a bead of light laps its rim. Use the ready-made parts and never a bare arrow or an outlined box: `Ctl.beam(ul)` for anything that slides sideways, `Ctl.rail(box, attribute)` for a row of choices, `Ctl.orb(direction, label)` for a round arrow, and a plain `<a>` inside `.go` for a button (its icon is added for you). A dock at the bottom steps from app to app, or from chapter to chapter. Every app's page ends with a big way on to the next one. A coloured block you tap swells up into the next page's stage (`src/grow.js`): give such a link `data-grow`.

**Small tools (`src/tools.js`; the little self-running ones on the front page, and the Undertone and Headsup scenes, are in `src/peeks.js`).** Each one is a toy that behaves like its app, on made-up data and labeled as a sample. Headsup leads, and its alerts use the app's own wording (`cards.py`). They move only while on screen, and stop showing themselves off once somebody touches them. The owner likes the TV Dashboard card on the tools page as it is: leave it alone. On the front page it has a big spot of its own that shows live preview, your own apps and messages, because the small one looked like "a really basic app".

**3D Sand (`sand.html`) shows then and now side by side:** January's SandSim, playable (`src/sandsim.js`, the old rules from its `Assets/SandSim.cs` in a smaller box), next to a film of the new one. The owner asked for exactly this. The new one was filmed from the owner's "Falling sand" copy, just before it moved into the 3DSand repo as a Windows app; the look is the same.

**TV Dashboard and Game Night are separate projects.** Never show one inside the other's pictures.

## Where things stand (December 23, 2026)

Whatever is on `main` is live at https://drnoisewater.github.io/Website/. 2.0.0 gave every app a page, 2.1.0 added 3D Sand and Rube Works, and 2.2.0 is the new look with a running preview of every app. Every push to `main` puts the site live by itself. There are no checks on a pull request; they run on `main`, right before the site goes live.

**Releases:** a cloud session is refused when it tries to make one, so give the owner a filled-in GitHub "new release" link to press Publish on: tag `vX.Y.Z` on `main`, title "Noisewater Labs X.Y.Z", its part of `CHANGELOG.md` as the notes, nothing to attach. As of December 23 nothing has been released on GitHub yet: 2.0.0 is waiting for that press, and 1.1.0 and 1.2.0 were never released.

Not yet tried on a real phone, and nobody has listened to the sound since the last change.

## Everyday jobs

- **A repo needs a proper line:** edit its entry in `content/projects.json`: `name`, `symbol` (unique, two letters), `repo` (exact), `family`, `made`, `line` (one short sentence), and `section` (the id of its own spot on the page, down to its own card, such as `tv-dashboard`; never just the group) or `link`.
- **Numbers in text:** never type a version or a count into a page. Use `{{count}}`, `{{games}}`, `{{commits}}`, `{{lines}}`, `{{asOf}}`, `{{Repo.version}}`, `{{Repo.weeks}}`, `{{Repo.lines}}`. They work in `projects.json` too.
- **Pictures:** PNG in `shots/`, `npm run pictures`, then `["name", "caption"]` under `pictures`, or `{tab, picture, phone, caption}` under `tabs`. Only real screenshots of the running app. No home addresses, street names, IPs, tokens or real people's names in them.
- **What an app can do:** `features` in `projects.json`, as `["picture", "heading", "sentence", width]` (width out of 12), shown by `<ul class="feats" data-f="name">`. Side by side on a big screen, a row to swipe on a phone.
- **Which version of a repo:** always look at `main`, and clone with `--branch main`. GitHub's default branch for some repos has been an old side branch (TV Dashboard's still was on December 23); that once made this page say Game Night had eleven games.
- **A new version:** change it in `package.json` and `package-lock.json`, and add a part to `CHANGELOG.md`.
- **New app pictures:** how the last ones were staged is in `tools/capture/`; the piano films are in `tools/capture/stagehand/piano/`.
- Finish with `npm run update` and look at the pictures of the pages you touched in `look/` (`deepfield-phone.png`, `deepfield-desktop.png`). It opens every page at three sizes.

## How the pages are made

`scripts/build.mjs` turns every `src/pages/NAME.html` into `NAME.html`. A page holds only its own content; the top bar, menu, dock, chapter bar, way on and footer come from `src/parts/` and from `apps`, `chapters` and `credits` in `content/projects.json`, in that order. The first line of a page says what goes around it: `title`, `about`, `credits`, and extra `css` or `scripts` just for that page. Shared looks are in `site.css`; the front page has `home.css` and `home.js` (which app is on the stage), and Stagehand `stagehand.css`. Films for the stage are in `src/img/stage/`: `NAME.mp4` and `.webp` (2560x1120), and `NAME-s` for phones and other tall screens (1080x1350); Stagehand, 3D Sand and Game Night show two films side by side, in other shapes; how they were shot is in `tools/capture/stage/`. A picture there also shows up in the menu and on the "Next app" panel by itself. Old links to the one long page (`#gamenight`, `#remedy`) are sent on to the right page by themselves, and the build works out where each project's `section` lives.

## A new app with its own page

1. `src/pages/NAME.html`: copy a small one such as `uptime.html`. Give the section the id `NAME`, and `data-el` (its symbol) and `data-g` (its shape).
2. `content/projects.json`: add it to `apps` (that puts it in the menu, the front page's periodic table and the way on; the table's shape is made for twelve, so a thirteenth needs a new one in `src/site.css`), and point the project's `section` at the id.
3. `src/site.css`: a line with its `--bg`, `--ink`, `--paper` and `--w`, how wide its name is in letters' heights (about 5 for nine letters; too small and the name runs off the screen). The colour should come from the project and not match its neighbours.
4. `src/grains.js`: a maker in `make` (push grains with `C.add(x, y, z, r, g, b, alpha, tag)`, inside about ±1) and a line in `set` (`solid: 1` hides the far side, `px` is grain size, `s` is size). From a cut-out picture, `relief('img/x.webp', { w, size, depth })` is enough.
5. `src/site.js`: a line in `LOOK` (two track colours and a glow), and in `own` so the collider can build it.
6. `src/pages/index.html`: a turn on the stage (`.run`), with its colors in `src/home.css` and a silent film of 8 to 10 seconds that shows what the app does within three.
7. See it without waiting, in the browser console: `Grains.debug('shape', document.querySelector('.spec'))`.

A new chapter for Stagehand: a page `stagehand-NAME.html` and a line under `chapters`. Each chapter has a colour and an object of its own (Piano violet with keys, Drums red with a kit, Songs amber with the kraken, Practice teal with the beast, Sound near-black with a pedal). The colour stands in places that must match, or the card changes colour as it grows: `chapters` in `projects.json`, and the page and its door in `stagehand.css`.

A picture that should land out of particles goes in `<div class="mat" data-src="img/s/x.webp">`.

## Rules

- Facts come from the repo's README or code. No invented reviews, numbers or quotes.
- **Never show the owner's home.** FengShui's own house, floor plan and layouts stay off the page, and so do links to its live site and code. The sample room is made up; only the furniture models come from the app.
- No commercial songs, not even a few seconds. **The only real artists' songs allowed are ones shared under a Creative Commons license**, and the owner picked two on December 25, 2026, to replace the old demo song everywhere: "Discipline" by Nine Inch Nails (CC BY-NC-SA 3.0 US: drum film, playable kit, mixer, Practice) and "Code Monkey" by Jonathan Coulton (CC BY-NC 3.0: one song four ways, piano films). Keep their credit and license link beside each film and in the footer. Both hold only while the site makes no money: no ads, nothing for sale. Never put the owner's song files in this repo, only what was made from them. Drum charts come from Chorus Encore, where Stagehand looks too; credit who made them. Any other sound on the page is a real recording, never generated tones or a robot singer. See `song/README.md`.
- Private repos stay off the page unless the owner says otherwise.
- Deal Night is an unofficial fan project: say so, and don't offer a download.
- Undertone grew out of OpenWhisp (MIT): keep that credit. In its demo, the spoken side has no punctuation, spoken or written. Keep the credits in the footer.
- No emoji icons, no slogans, no build tools or frameworks. AVIF doesn't work everywhere the page is shown: use WebP.
- It must work at 360 px wide without sideways scrolling, with reduced motion, and without WebGL (`.nogl`).
