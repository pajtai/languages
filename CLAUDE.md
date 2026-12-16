# sites.soliddigital.com

## Dev Workflow
- Always git commit updates after changes unless instructed otherwise.
- Break large changes into multiple smaller commits grouped by related changes.
- Always update documentation in @docs/ directory if relevant.
- Add documentation to @docs/ if relevant and link from the list below.
- When dealing with log files prefer tail -f over cat.

## Detailed docs

- [docs/apps.md](docs/apps.md): app layout, ports, voices and audio limitations. The four language apps are near-copies and `psat/` is a variant without audio: shared behavior changes go in all five `public/` folders. Also how the PSAT app works offline (service worker, version stamping).
- [docs/spaced-repetition.md](docs/spaced-repetition.md): spaced repetition and one-pass modes, and the localStorage format.
- [docs/data.md](docs/data.md): CSV columns, word ids, sources and known data issues.
- [docs/deployment.md](docs/deployment.md): GitHub Pages workflow and recovering from a failed deploy.
