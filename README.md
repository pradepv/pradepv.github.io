# pradepv.github.io

My portfolio: projects, and short notes on what I learn building Zoho Commerce stores.
Live at https://pradepv.github.io

Built with [Astro](https://astro.build) and plain CSS. Every push to `main` goes live through GitHub Actions.

## Run it on your computer

```sh
npm install
npm run dev      # opens at http://localhost:4321
```

## Where things are

| To change | Edit |
| --- | --- |
| A project | a file in `src/content/projects/` |
| A note | a file in `src/content/notes/` |
| Job history, certifications | `src/pages/about.astro` |
| Resume | replace `public/Pradeep-V-Resume.pdf`, keeping the same name |
| Homepage text | `src/pages/index.astro` |
| Colours and fonts | `src/styles/global.css` |
| The Buy Now demo | `src/components/BuyNowDemo.astro` |
| Navigation and footer | `src/layouts/Base.astro` |

## Add a note

Create `src/content/notes/my-note.md`:

```md
---
title: What the note is about
summary: One sentence.
date: 2027-01-03
---

Write the note here.
```
