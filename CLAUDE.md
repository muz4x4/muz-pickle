# Pickle

Lists of things to do, and an app that picks one with a show. For anyone, on phones, tablets and computers. Plain static files on GitHub Pages at `/muz-pickle/`, with no server.

**Stage: building (0.x).** Small changes may merge once the `test` check passes. Ask Muz first about anything that touches saved lists, backup, security or cost, or that can't be undone.

## Where things are
Each folder in `src/` has one job, and lint enforces what it may use:
- `domain`: rules, as plain functions. Uses nothing else.
- `storage`: saved lists and device settings. `services`: joins storage to the screens.
- `features`: one folder per screen. `ui`: shared parts. `shows`: the 3D pickers, loaded when first used.

`docs/glossary.md` has the words. Keep files under about 200 lines, and remove unused code from whatever you touch.

## Commands
- `npm run check`: types, lint, unit tests and build. `npm run e2e`: the built app in both engines.
- `npm run privacy`: looks for keys, email addresses and private words. It runs before every push. The words go in `.personal-words`, one a line, or on one line in the environment variable `PERSONAL_WORDS_LINE`, with `|` between them. Without a word list it checks patterns only, so also look for names by eye.

## Every change
1. Raise `version` in `package.json` and add a line to `CHANGELOG.md`.
2. Run the commands above and open a pull request. `main` publishes by itself once `test` passes.
3. Correct Help if it is now wrong, above all its section on where data is kept.
4. Say what still needs a real iPhone or iPad. Shaking, sound and speed always do.

## Pickers
- The winner is chosen first, with an equal chance for every item, by `domain/chance.ts`. A show must always land on it and never change it.
- A new picker needs an entry in `domain/pickers.ts`, a show in `shows/index.ts` and a picture in `public/pickers/`. Muz's limit is 12.
- Shaking the phone and the button both start every picker. Shows last 3 to 20 seconds.
- Muz wants them as close to the real thing as possible, with real sounds. Animals and birds are played from `public/film/`: real film, or a photo cut into jointed parts. A bent photo or an animal grown in code looked poor.

## Saved lists
- If saved lists can't be read, stop and say so. Never save over them.
- Old lists and old backups must always open. Raise `LIST_FORMAT` when their shape changes.
- All of Muz's apps share one browser storage. Keep the `muz-pickle` prefix, and never clear anything else.
- The demo is a separate book and is never backed up.

## Rules
- Nothing loads from other sites. Keep the Content Security Policy.
- This repo is meant to be public: no secrets, email addresses or people's names. The one exception is `public/photo-credits.txt`, which names photographers because their licence (CC BY 2.0) requires it. Those names appear only there and at the end of Help. A new photo needs its credit in that file.
- No open source licence. The copyright line shows on first use and in Help's licence section only.
- Never rename this repo: the address would change and saved lists would be left behind.
- Australian English. Short, direct answers to Muz with numbered points.
