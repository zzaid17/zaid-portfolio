# Notes for Claude

Personal portfolio site for Zaid Hoda. Plain HTML/CSS/JS, no build step.
Deployed to zaidhoda.com by GitHub Pages from `main` (repo: zzaid17/zaid-portfolio).

## Commits
- Prefix messages with `feat`, `fix`, `refactor` or `chore`, with an optional scope:
  `fix(projects): ...`, `chore(experience): ...`.
- Visible tweaks (styling, wording, reordering) are `chore` or `fix`, not `refactor`.
- Commit unrelated changes separately.
- Ask before pushing unless told to push.

## Writing
- Experience and project descriptions stay high-level and personal, not technical.
  Avoid tool names, part numbers and metrics unless asked.
- Experience roles are listed oldest first within each organization.

## Layout
- `index.html`: all sections (`#home`, `#about`, `#experience`, `#projects`, `#contact`) plus project popups.
- `style.css`: bump the `style.css?v=N` query in `index.html` after editing, so browsers reload it.
- `pages.js`: desktop (900px and up) sidebar layout where each section is its own page.
  Below 900px the site is one scrolling page with the top nav (`nav.js`).
- `popup.js`: project popups. `contactForm.js`: contact form.
- Experience uses a timeline (`.timeline`, `.tl-item`, `.tl-role`), with an optional
  photo column (`.tl-photos`) shown at 1200px and up.
- Images live in `files/`. Compress large photos (about 1200px wide) before adding them.

## Checking changes
- Serve locally with `python -m http.server`; opening `index.html` directly blocks the scripts.
- Check desktop (1440px, 1280px) and phone (about 390px) widths.
