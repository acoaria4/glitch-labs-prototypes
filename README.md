# gLitCh Labs prototypes

Independent website versions, separate from the production site repository.

## Studio promotions

Prototypes assigns the studio version. The shared baseline is `5.0`. Start the next change on
`5.1-camelCaseSlug` and increment the minor number for subsequent branches. Releases inherits
the exact branch name when a version is promoted. A tested `5.3` can follow a live `5.0` directly.

Keep sibling checkouts of this repository and [Releases](https://github.com/acoaria4/gLitCh-Labs-Releases)
with their GitHub remotes named `origin`. Sign in to the GitHub CLI and use Python 3.11 or later.
Push and test the source branch. Merge it into Prototypes `main` without squashing or rebasing
and keep the branch until the promotion is open. From this checkout, preview the approved branch.

```powershell
python scripts/promote-studio.py 5.1-homepagePolish
```

Confirm the printed SHA matches the tested revision. After approval, run the same command with `--apply`.
The helper creates the source tag, pushes a matching Releases branch with only the manifest change
and opens a draft PR. It leaves both working trees alone. If PR creation fails, the pushed branch
can be used to open the PR directly. Run `python scripts/test-promote-studio.py` for offline tests.

Review the build before merging the Releases PR. A matching `studio-vX.Y` tag in Releases records
the first deployment that passed live verification. The source tag alone means the version was
selected for promotion. Check [the live version](https://theglitchlabs.com/version.json) for the
current production version and source SHA, including after a rollback.

## Work on more than one machine

GitHub holds the latest work. Push before leaving a machine, and check before starting on the next one.

```powershell
python scripts/check-sync.py
```

It fetches, then reports whether the branch is behind, has unpushed or uncommitted work, or another
branch is unfinished. It never pulls or switches branches. Claude Code runs it when a session opens,
once the folder is trusted on that machine. Run `python scripts/test-check-sync.py` for offline tests.

## Open locally

In PowerShell:

```powershell
Set-Location 'G:\Programs\glitch-labs-prototypes'
python -m http.server 8089 --bind 127.0.0.1 --protocol HTTP/1.1
```

Open the [version directory](http://127.0.0.1:8089/). No build step or package installation is required.

## Versions

| Version | Direction | Status |
| --- | --- | --- |
| [v1](v1/) | Studio site before v5 | Complete copy of the production release from 1 December 2026, hidden from search engines |
| [v2](v2/README.md) | Everyday, considered — cinematic studio | Existing interactive prototype, moved intact from its former `v1/` location |
| [v3](v3/README.md) | Portal, Signal, Orbit, and Nocturne / Folio / Chroma studies | Six direction tabs, nineteen current styles; eight earlier logo treatments under Drafts |
| [v4](v4/README.md) | The app collection | Local hero preview for Expenses, AURA, and Lumen |
| [v5](v5/README.md) | The Everyday Collection | Scroll-led stories for Expenses, AURA, and Lumen |
| [v6-c](v6-c/README.md) | The studio’s light | Complete 23-page site: three app icons on draped black satin, each opening a live-lit story in its own colours |

Preview routes are `/v1/`, `/v2/`, `/v3/`, `/v4/`, `/v5/`, and `/v6-c/`. After starting the server, open the [V4 hero](http://127.0.0.1:8089/v4/) or [The Everyday Collection](http://127.0.0.1:8089/v5/). Each version keeps its runtime resources in its own directory. The catalog uses v2's local fonts and favicon.

## Structure

```text
index.html                  Version directory
catalog.css                 Directory styling
scripts/check-site.py       Local link and asset validation
docs/v1-migration.json      Studio backup commit, Git tree, and per-file hashes
docs/v2-migration.json      Original cinematic extraction provenance and hashes
v1/                         Full studio release, including source and hosting files
v2/                         Cinematic studio prototype and local dependencies
v3/                         Spatial concepts, visual picker, and local assets
v4/                         App collection hero and local assets
v5/                         The Everyday Collection and local assets
v6-c/                       Live-lit table, its renderer, and local assets
drafts/round-01/            Archived Blue, Dark, and Color explorations
```

## Verify

```powershell
python -X utf8 scripts/check-site.py
node --check v1/script.js
node --check v1/invite.js
node --check v2/scripts/prototype.js
node --check v2/scripts/expenses-demo.js
node --check v2/scripts/aura-scene.js
node --check v2/scripts/lumen-scene.js
node --check v4/hero.js
node --check v4/scene.js
```

The checker validates local HTML/CSS resources, heading counts, unique IDs, fragment links, and version isolation. It rejects references that escape a version folder, external runtime resources, and symbolic links. Outbound store, support, email, and production product links are intentional. For interaction changes, also check the affected scene in a browser at desktop and phone sizes and with motion disabled.

## Restore the pre-v5 studio

On 2 December 2026, `v1/` was refreshed from the [deployed studio commit](https://github.com/acoaria4/gLitCh-Labs-Releases/commit/b0e57723d71e81771d4894719053e35730292c97). All 153 tracked files are preserved, including the 22 visitor pages, assets, Google ownership file, `CNAME`, `.nojekyll`, editable content, and build scripts. The 109 files in the studio's public release matched the live domain byte for byte. The [backup manifest](docs/v1-migration.json) records the source commit, Git tree, and file hashes.

On 28 December 2026, the 37 HTML pages and fragments in `v1/` gained a `noindex,nofollow` tag, so search engines do not mistake this copy for the live site. Never publish the `v1/` folder itself: restore from the original Git tree, as below, which does not have the tag.

To create a ZIP containing the original release at its root, run this in the prototypes repository:

```powershell
git -c core.autocrlf=false archive --format=zip --output=../studio-pre-v5.zip ea57cea7769aa03de22f10124c72136be2b2b44e
```

Extract the ZIP into an empty directory. Serve that directory at the web root to test restoration, or open `/v1/` from the local version catalog to preview it.

## Version organization — 18 October 2026

The first `v1/` snapshot held 102 public files and added `noindex,nofollow` to its preview pages. The December refresh replaced it with the complete production tree.

The existing cinematic experiment moved from `v1/` to `v2/`. All 43 files were verified unchanged immediately after the move; only README paths were then updated. The Discover Expenses production link is preserved. Its original extraction manifest moved to `docs/v2-migration.json`, with target paths updated and historical hashes retained. The experiment was originally extracted on 11 October 2026 from the source repository's untracked `prototype/` directory.

`v3/` now holds Portal, Signal, Orbit, and the additional Signal / Titanium treatment, pending selection for the full build. The rejected first round (Blue, Dark, Color) is preserved under root-level `drafts/round-01/` and linked individually under Drafts in the root version selector. Each presents Expenses, AURA, Lumen, then Afterlight (in development). All three versions are linked from the root directory. At the time of the October reorganization, every preview page carried `noindex,nofollow` metadata. Source vendor/font licenses and artwork are retained.

Validation after reorganization: 24 pages and 649 local references passed, including headings, unique IDs, fragments, and version isolation.
