# Hayden Parker: Portfolio

My personal portfolio site, hand-built with HTML, CSS and vanilla JavaScript. It uses no framework and no build step.

## Features
- **Live GitHub section**: on each visit it pulls my profile, repos and a language breakdown from the GitHub REST API. Responses are cached in `sessionStorage` to stay under the rate limit, and the page falls back to a saved snapshot when the API is unavailable.
- Light/dark theme, saved in `localStorage` and applied before first paint so the page doesn't flash
- Responsive layout built with CSS Grid, scroll-reveal animations, and a nav that highlights the section in view
- Accessible: semantic landmarks, a skip link, visible focus styles, and support for `prefers-reduced-motion`

## Run locally
```bash
python -m http.server 5173
# open http://localhost:5173
```

## Deploy (GitHub Pages)
1. Create a repo named `Hparker2713.github.io` (the GitHub account that hosts the site).
2. Push `index.html`, `styles.css`, `script.js` and this README to the `main` branch.
3. The site goes live at **https://hparker2713.github.io**.
