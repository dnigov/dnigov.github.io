# dnigov.github.io

Portfolio of **dni.gov**: custom Minecraft server plugins.
Live at <https://dnigov.github.io> (GitHub Pages publishes the `main` branch as is).

Plain static files, no build step:

| File | What it is |
| --- | --- |
| `index.html` | All the text on the page |
| `style.css` | Colours, fonts and layout (colours are at the top, in `:root`) |
| `assets/` | Pictures, the icon and the font (Pixelify Sans, SIL Open Font License, see `assets/fonts/OFL.txt`) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Change the text

Open `index.html` on GitHub, click the pencil icon, edit the words between the tags, then
**Commit changes**. The live site updates about a minute later.

- Discord handle: search for `dni.gov`. Change both the visible text and every `data-copy="dni.gov"`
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

## Preview before you publish

Open `index.html` straight from your computer in any browser: everything works offline.

Not affiliated with Mojang or Microsoft.
