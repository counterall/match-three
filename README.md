# Neon Cascade

A neon-styled match-3 puzzle game that runs in the browser, built with TypeScript and Vite.

Swap neighbouring gems to line up three or more of the same kind. Matched gems burst, the gems above fall into the gaps, and new matches made by the fall cascade for bigger scores.

## How to play

- **Swap:** click or tap a gem, then click a neighbouring gem. You can also drag a gem up, down, left or right.
- **Match:** a swap only counts if it makes a line of 3 or more. Otherwise the gems slide back.
- **Score:** 10 points per gem cleared, plus 20 for each gem beyond 3 in a line. Every cascade step multiplies the points (×2, ×3, …).
- **Bombs:** a line of 5 or more leaves a bomb of that colour behind (the gem you moved, or the middle one in a cascade). It keeps its look and wears a small bomb badge in the corner. Bombs also drop in now and then (at most one per refill, about 1 in 12 refills). A bomb matches like a normal gem of its colour; when it's cleared it blasts the 3×3 square around it, setting off any special gem the blast reaches. Each blasted gem scores 10 and each bomb 50, times the cascade step.
- **Line gems:** a line of exactly 4 leaves a line gem behind (picked the same way as a bomb). It wears a corner badge whose arrow shows the way it fires: along the row, down the column, or along the diagonal of the line that made it. It matches like a normal gem of its colour; when it's cleared a beam clears its whole line, edge to edge, setting off any bomb or line gem in the way. Each gem the beam clears scores 10 and each line gem 30, times the cascade step. Line gems never drop in at random.
- **Combo callouts:** each cascade step after the first gets a word that climbs with the chain: *Nice!* ×2, *Great!* ×3, *Superb!* ×4, *Incredible!* ×5 and up, in a colour that heats up. A step that makes a bomb or line gem shows a *Bomb!* / *Line!* tag (on the first step too), and bonus time shows as +20s under it. A move that ran 3 or more steps shows its total (*Move +1,240*) once the board settles.
- **Diagonal matches** (Settings, off by default): when on, 3 or more of a colour in a line along either diagonal match too, a diagonal line of 5 makes a bomb, and a diagonal line of 4 makes a line gem that fires along that diagonal. Swaps stay up, down, left and right. It applies from the next game, or straight away if you haven't moved yet.
- **Daily challenge:** the calendar button starts today's challenge: a 3-minute round whose board, refills and random bombs come from today's date, so everyone on the same date (and board size) starts from the same board. The weekday sets a twist: Monday and Thursday *Classic*, Tuesday and Friday *Diagonal* matches, Wednesday and Saturday *Bomb rain* (random bombs 3× as often), Sunday both. Your Settings for time limit and diagonal matches don't apply to it. Play it as often as you like: the best of the day counts, and finishing a daily on consecutive days builds a streak, shown on the game-over card. A dot on the button means you haven't finished today's daily yet. A round that runs past midnight counts for the day it started. **New game** (or **Free play** on the card) goes back to normal games, whose bests are kept apart from daily scores.
- **Controls and score bar** are icons: pause, daily (calendar), hint (bulb), new game (restart arrow) and settings (gear); hover for a tooltip. Above the board, the star is your score, the trophy your best (a calendar in a daily: today's best) and the clock the time left.
- **Time limit:** each round lasts 3 minutes by default (5 or 10 in Settings). The clock starts with your first move and pauses while Settings is open or the tab is hidden. Every 1,000 points adds 20 seconds. When time runs out, a cascade already falling still scores, then the round ends and **Play again** starts a new one.
- **Pause:** once the clock is running, tap the pause button (the first control) to stop it. The board stays visible, lightly dimmed, but you can't move while paused; tap **Resume** (or the button again) to carry on. Switching away (another tab, or minimising the home-screen app on iOS/Android) pauses automatically.
- **Hint:** press the bulb, or wait a few seconds, and two gems you can swap will bounce.
- **Stuck?** When no moves are left, the board shuffles itself.
- **Board size** adapts to the screen: 8×8 on desktops and tablets, 6 columns × 8 rows on phones for bigger gems.
- **No accidental zoom:** tapping quickly on a phone never zooms the page. In a browser tab, pinch zoom still works outside the board. In the home-screen app, the page doesn't zoom at all, like a native app.
- Your best score is saved in the browser, separately for each round length (3, 5 and 10 minutes), and for diagonal games separately again. The single best saved by earlier versions is not carried over.
- **Settings:** pick a colour theme (Neon, Pastel, Midnight for night, Daylight for day, or Auto, which follows your device's light/dark mode and is the default), the gem style, the round's time limit, diagonal matches and the language. Your choices are remembered. A new time limit applies from the next game, or straight away if you haven't moved yet.
- **Gem style:** **Shapes** (geometric gems) or **Animals**: flat animal faces in their natural colours, in every theme. There are eight animals (wire fox terrier, husky, frog, parrot, black Shiba, elephant, bear, tiger), and each new game picks seven of them at random, so one sits out. Switching style redraws the board straight away, mid-game, with this game's animals.
- **Languages:** English and Simplified Chinese (简体中文). The first visit follows your browser's language (any Chinese variant gets Simplified Chinese, everything else English). Switching in Settings changes the page straight away.
- **Home screen:** on a phone, use *Share → Add to Home Screen* (iOS) or *Add to Home screen / Install app* (Android) to get a Neon Cascade app icon that opens full screen.

## Getting started

Requires [Node.js](https://nodejs.org/) 20+ and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev        # start the dev server, then open the printed URL
```

## Scripts

| Command          | What it does                                   |
| ---------------- | ---------------------------------------------- |
| `pnpm dev`       | Start the Vite dev server with hot reload      |
| `pnpm build`     | Type-check and build a static site into `dist/` |
| `pnpm preview`   | Serve the production build locally             |
| `pnpm test`      | Run the unit tests (Vitest)                    |
| `pnpm typecheck` | Run the TypeScript compiler without emitting   |

## Project structure

```
index.html          Page shell: header, board container, buttons, icon/manifest links
public/             Static files copied as-is into dist/
  icon.svg          App icon source (also the favicon)
  apple-touch-icon.png, icon-192.png, icon-512.png   PNGs generated from icon.svg
  manifest.webmanifest   Web app manifest for "Add to Home Screen"
scripts/icons.sh    Regenerates the PNG icons from icon.svg
src/
  board.ts          Pure game logic: matching, gravity, refill, moves, shuffle
  board.test.ts     Unit tests for the game logic
  gems.ts           Gem SVG shapes (colours come from the theme)
  animals.ts        Animal gem style: pool of eight flat animal faces, seven drawn per game
  settings.ts       Settings model: themes, gem style, time limits, diagonal matches, language, parsing, persistence
  i18n.ts           UI text in English and Simplified Chinese, browser-language detection
  pause.ts          Pause rules (when pausing is allowed, auto-pause on hide)
  settings-ui.ts    Settings popup (theme, gem-style, time-limit, diagonal and language pickers)
  timer.ts          Round timer rules: countdown with pauses, time bonus, m:ss
  best.ts           Best score per round length and mode, saved in localStorage
  daily.ts          Daily challenge: date seed, weekday twists, daily bests and streak
  main.ts           Rendering, input, animations and game flow
  style.css         Theme tokens, layout and animations
```

## App icons

`public/icon.svg` is the single source for every icon. After editing it, regenerate and commit the PNGs:

```bash
scripts/icons.sh    # needs Google Chrome or Chromium; set CHROME=/path/to/browser to override
```

It writes `apple-touch-icon.png` (180×180, iOS home screen), `icon-192.png` and `icon-512.png` (manifest; the 512 is also the Android maskable icon). Keep the background full-bleed and opaque, since iOS and Android apply their own rounded masks, and keep the artwork inside the central circle of radius 40% so maskable crops don't clip it.

## Deploying

**Live:** https://counterall.github.io/match-three/

Every push to `main` runs `.github/workflows/deploy.yml`: it installs dependencies, type-checks, runs the tests, builds and publishes `dist/` to GitHub Pages. Pull requests run the same checks without deploying. A deploy can also be started by hand from the repo's **Actions** tab (*Run workflow*).

The build uses relative asset paths (`base: './'` in `vite.config.ts`), so `dist/` also works on any other static host.

## Roadmap

- Special gems for 4-in-a-row matches (the line gem)
- Sound effects
- Levels
- Keyboard controls
