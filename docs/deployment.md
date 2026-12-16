# Deployment

`.github/workflows/pages.yml` deploys to GitHub Pages on every push to `main`. It can also be started by hand from the Actions tab (**Run workflow**).

The workflow copies each app's `public/` folder and CSV (two CSVs for PSAT) into `_site/<app>/` and the landing page `index.html` into `_site/`, then uploads and deploys `_site`. The site has the landing page at the root and the apps at `/mandarin/`, `/french/`, `/spanish/`, `/hungarian/` and `/psat/`.

The checkout uses full history (`fetch-depth: 0`) so the **Stamp PSAT offline version** step can find the last commit that changed `psat/` and write its date and hash into `_site/psat/sw.js`. The PSAT app's service worker only downloads new files when that version changes (see [apps.md](apps.md#offline-use-psat-only)).

In the repo settings, Pages must be set to **Source: GitHub Actions**.

## If a deploy fails

**Don't re-run a failed run.** The workflow builds and deploys in one job, so a re-run uploads a second `github-pages` artifact into the same run. Deploy then fails with `Multiple artifacts named "github-pages" were unexpectedly found`.

Start a new run instead: **Actions → Deploy to GitHub Pages → Run workflow** on `main`, or push a commit.

One failure seen so far: the upload succeeds, then deploy reports `No artifacts named "github-pages" were found`. This is a delay on GitHub's side; a new run fixes it.

Splitting the workflow into separate `build` and `deploy` jobs would make **Re-run failed jobs** safe, because only the deploy would re-run and it would reuse the one artifact.
