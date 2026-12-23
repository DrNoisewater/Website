# How the app pictures were made

These scripts started each app with made-up data and took its picture. They are kept as they were used, so the folder paths at the top of each one need changing before they run again. The browser games have a tidier way: `npm run shoot`.

| Folder | What it does |
| --- | --- |
| `stagehand/` | `shots-pages.js` and `shots-steps.js` go in Stagehand's `test/e2e` folder and open each screen with traditional songs. `crop.py` cuts them to size for the page. `piano/` makes the piano films. |
| `gamenight/` | Fills a table with four made-up players and plays each game to a good moment. |
| `tv-dashboard/` | `pretend-tvs.patch` changes the app's own pretend TVs, `run-mock.mjs` starts the app with them, `fake-ssh.sh` (put it on the PATH as `ssh`) and `tiles/` stand in for the TV's home screen, and `shoot.py` takes the pictures. |
| `others/` | Atlas, Courier, the lab dashboard and Headsup. |
| `tools-page/` | The extra Headsup and TV Dashboard pictures on the Tools page: `headsup_server.py` + `headsup_shoot.cjs`, and `tv_mock.mjs` + `tv_shoot.cjs`. Run them on copies of the apps. |
| `stage/` | The films on the front page's stage. |

Finished pictures go in `shots/`, then `npm run pictures`.
