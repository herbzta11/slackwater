# Slack Water

The promo site for the series, live at https://slackwater.tv. Plain files, no build step: Vercel publishes `main` as it is.

## Put the film on the site

Open `settings.js`, paste the Vimeo link between the quotes after `video:`, and commit to `main`. The amber light turns blue and "Episode one is coming soon" becomes "Watch episode one".

The same file holds the running time, your name for the credits and a contact address.

On Vimeo, the video must allow embedding on `slackwater.tv` (or anywhere).

## The 60 clips

`clips.html` (https://slackwater.tv/clips) plays the upright series as a feed of reels: swipe up for the next clip, tap to pause, tap twice to like, hold to see the bare picture. Likes stay on the visitor's own device and nobody counts them. The videos are `video/01.mp4` to `video/60.mp4` and `video/trailer.mp4`, their first seconds without sound for the title screen are in `video/loops/`, the first picture of each clip is in `img/first/`, the stills for the list are in `img/clips/`, the round portraits in `img/people/`. The code is `js/clips.js` (the line under each clip is in the list `LINES`) and `css/clips.css`. A link can open one clip: `/clips#12`, or `/clips#trailer`. The home page links to it with "Watch all 60 clips".

Watching all 60 clips once moves about 1.9 GB. Vercel's free plan includes 100 GB a month, so if the page gets popular, move the videos to Vimeo or use a paid plan.

## Link previews

Apps store the preview of a link when somebody first shares it, and the site can't replace a stored one. After a change to the title or picture, refresh it in the app: Facebook, Instagram and Messenger with Meta's Sharing Debugger ("Scrape Again"), LinkedIn with its Post Inspector, Telegram by sending the link to @WebpageBot.

## Pictures

| File | Shows | Size now | Best size |
|---|---|---|---|
| `img/cover.jpg` | The cover without its lettering; the site sets the title itself | 1920 × 1080 | 1920 × 1080 |
| `img/bridge.jpg` | Bridge with stopped cars | enlarged preview | 1920 wide, ratio 2.1 |
| `img/table.jpg` | June and the three plates | enlarged preview | 1920 × 1080 |
| `img/one-seat.jpg` | Ruth, Danny and the empty seat | enlarged preview | 1920 wide, ratio 2.15 |
| `img/share.jpg` | The cover with its title, shown when the link is shared | 1200 × 630 | 1200 × 630 |

The sea under the title (upright screens) and at the end of the page is drawn live in `js/sea.js`. `img/sea-night.jpg` and `img/sea-dawn.jpg` are its stills for visitors who prefer less motion.

## Look at it on your computer

Run `npx serve` in this folder, or open `index.html` in a browser.

## Licences

The typefaces are Tenor Sans, Sofia Sans and Sofia Sans Extra Condensed, all under the SIL Open Font License (`fonts/OFL-*.txt`). The film, its pictures and its text belong to the series.
