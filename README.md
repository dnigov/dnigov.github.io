# dnigov.github.io

Portfolio of **checkcaller**: custom Minecraft server plugins.
Live at <https://dnigov.github.io> (GitHub Pages publishes the `main` branch as is).

Plain static files, no build step:

| File | What it is |
| --- | --- |
| `index.html` | All the text on the page |
| `style.css` | Colours, fonts and layout (colours are at the top, in `:root`) |
| `assets/` | Pictures, the icon and the font (Pixelify Sans, SIL Open Font License, see `assets/fonts/OFL.txt`) |
| `assets/motion.js` | The page's own motion: scroll reveals, the drifting pixels, grass and your character hunting each slime with an enchanted sword and picking up its slimeball in the top section, card hover, the copy-button sparkle. Delete its `<script>` line in `index.html` to turn it all off |
| `assets/intro/` | The opening animation: `intro.js` (all the drawing) and `skin.png` (your character) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Change the text

Open `index.html` on GitHub, click the pencil icon, edit the words between the tags, then
**Commit changes**. The live site updates about a minute later.

- Discord handle: search for `checkcaller`. Change both the visible text and every `data-copy="checkcaller"`
  (that is what the copy buttons put on the clipboard).
- Headline and intro: the `<section class="hero">` block near the top.
- How ordering works: the `<section class="order">` block.

## Add a plugin

1. In `index.html`, copy one whole `<article class="plugin"> … </article>` block (each starts
   with a `<!-- ===== Plugin N ===== -->` comment) and paste it below the last one.
2. Change the number, name (`<h3>`), one-line pitch, the bullet points and the two links
   (release download and GitHub repo).
3. Want the picture on the left? Use `<article class="plugin flip">`. Alternate them so the page zig-zags.
4. For a screenshot instead of the diagram, replace what is inside `<div class="plugin-visual">` with
   `<img src="assets/your-picture.png" alt="what it shows">` and upload the picture to `assets/`.

## The opening animation

When someone opens the site, a short scene plays (about 4.5 seconds): a dragon circles at the top over end crystals on the pillars,
an Ender Dragon boss bar sits at the top, your character walks in from the left with a bow, shoots it, the dragon bursts into light and the site appears.
It plays once per browser session, any click, tap or key skips it, and people who turned on
"reduce motion" on their device never see it. The footer has a "Replay intro" link.

- **Change your character:** replace `assets/intro/skin.png` with any normal 64x64 (or old 64x32)
  Minecraft skin file, keeping the name `skin.png`. Nothing else needs to change.
- **Turn the animation off:** delete the line `<script src="assets/intro/intro.js" defer></script>`
  near the bottom of `index.html`.
- **Timing:** the `T_...` numbers near the top of `assets/intro/intro.js`, in seconds.

The dragon, bow, sky, ground and effects are own pixel art drawn in code; the diamond sword is Minecraft's item texture in `assets/diamond-sword.png` (replace that file to change the sword).

## Preview before you publish

Open `index.html` straight from your computer in any browser: everything works offline.

Not affiliated with Mojang or Microsoft.
