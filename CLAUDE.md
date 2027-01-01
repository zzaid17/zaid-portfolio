# Notes for Claude

Personal portfolio site for Zaid Hoda. Plain HTML/CSS/JS, no build step.
Deployed to zaidhoda.com by GitHub Pages from `main`.

## Commits

- Prefix messages with `feat`, `fix`, `refactor` or `chore`, with an optional scope:
  `fix(projects): ...`, `chore(experience): ...`.
- Visible tweaks (styling, wording, reordering) are `chore` or `fix`, not `refactor`.
- Commit unrelated changes separately.
- For visual changes, draft them uncommitted with screenshots first; commit once approved.
- Ask before pushing unless told to push.

## Writing

- Experience and project descriptions stay high-level and personal, not technical.
  Avoid tool names, part numbers and metrics unless asked.
- Zaid writes and edits descriptions; when new text is needed, draft it and point it out for review.
- Experience roles are listed newest first within each organization, except CNRL (oldest first for now).

## Layout

- `index.html`: all sections (`#home`, `#about`, `#experience`, `#projects`, `#contact`) plus project popups.
- Scripts live in `js/`.
- Bump the `?v=N` query on `style.css` and the scripts in `index.html` after editing them, so
  browsers reload them.
- `js/pages.js`: desktop (900px and up) sidebar layout where each section is its own page.
  Below 900px the site is one scrolling page with the top nav (`js/nav.js`).
  - Each page but the last gets a "Next: ..." button at the bottom. Long pages also show a
    floating "Next" button in the panel's top left until the bottom one scrolls into view.
  - `style.css` centres the last page with `.page:last-child`, so don't append elements after the
    pages inside `#pages` (prepend them instead).
- `js/popup.js`: project drawers. `js/contactForm.js`: contact form.
- `js/multimeter.js`: 3D multimeter built from shapes with Three.js, beside the contact form at 1200px
  and up and below it on smaller screens (loaded from jsDelivr only once it scrolls into view). Touch
  drags on it spin it instead of scrolling the page. Elements that handle their own keys and drags carry `data-own-input`, which `js/pages.js`
  leaves alone.
- Experience uses a timeline (`.timeline`, `.tl-item`, `.tl-role`), with an optional
  photo column (`.tl-photos`) shown at 1200px and up.
- Images live in `files/images/`, one folder per section: `home/`, `about/`, and `experience/` and
  `projects/` each split into `previews/` (logos, card previews) and `pictures/` (photos).
  Compress large photos (about 1200px wide) before adding them.
- `files/` also keeps the resume and favicons; their paths may be linked from outside the site, so
  don't move them.
- Formatting: Prettier, configured in `.prettierrc.json` (120 columns, 2 spaces, single quotes). VS Code formats on
  save through the Prettier extension (`.vscode/settings.json`); there's no Node here to run it from the command line,
  so match that style by hand when editing with scripts.
- Line endings: the repo stores LF, but local copies can be CRLF or LF (Git converts them). When
  editing with a script, match the file's current endings.

## Projects

- One flat list, in Zaid's chosen order (currently CellForge, Prosthetic Recalibration,
  Humanoid Robot, BioHack, Portfolio Website, TrashAuto, Retro Video Game Console).
- Each card is a `<button class="project-card" data-modal="modalN">` with a label (`.pc-kicker`:
  "Capstone project", "Research project", "Course project", "Personal project",
  "Hackathon · 1st place"), a title and a "View project" cue.
- Each opens a drawer (`<div id="modalN" class="modal">`) that slides in from the right: label,
  title, optional `.modal-image`, paragraphs, and a "View on GitHub" `.modal-link` when there's a
  repo. `js/popup.js` adds Previous / Next, Escape and arrow keys, and makes the page behind inert.
- Number the drawers `modal1`, `modal2`, ... in card order, and renumber when adding or reordering.
- Cards per row: 5 at 1300px and up, 4 at 1100px, 3 below, a compact list under 600px. Check the
  wrapping when the number of projects changes.
- Card previews (`files/images/projects/previews/`) are 1200x800 JPEGs: a white icon on navy waves. New
  ones were made by inlining a Font Awesome SVG icon into an SVG of the waves and screenshotting
  it with headless Chrome (the site's Font Awesome kit lacks some icons, like the robot).
- Branch `project-sections` splits the cards into "Research projects" and "Other projects"
  headings; kept for later, not merged.

## Checking changes

- Serve locally with `python -m http.server`; opening `index.html` directly blocks the scripts.
- Check desktop (1440px, 1280px) and phone (about 390px) widths.
- Chrome is at `C:/Program Files/Google/Chrome/Application/chrome.exe` (no Node, Playwright or `gh`).
  Run it with `--headless=new`, and either `--screenshot` or `--dump-dom` on a temporary page that
  loads the site in an iframe and scripts it (delete the page afterwards).
- Headless quirks:
  - WebGL needs `--use-angle=swiftshader --enable-unsafe-swiftshader`. The 3D canvas is sometimes
    missing from screenshots even though it rendered.
  - With `--virtual-time-budget`, scroll events don't fire; dispatch them by hand.
  - Screenshots with a drawer open sometimes come out without the drawer; check the DOM state before
    assuming a bug.
