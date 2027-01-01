# Studio versioning

- Prototypes assigns the shared studio version. The initial baseline is `5.0`. Use `5.1-camelCaseSlug` for the next studio change, then increment the minor component numerically. Reserve a new major for a new studio generation.
- Before creating a branch, check local and GitHub branches and `studio-vX.Y` tags in both repositories. Use the next unused minor above the latest assigned version on this generation. Never reuse a version with another slug.
- Keep the tested branch through promotion. Merge into `main` with its original tip in the history. A promotion uses that tip even if `main` advances.
- Preview with `python scripts/promote-studio.py X.Y-camelCaseSlug`. After approval, add `--apply` to tag the source and open a matching draft PR in Releases. Keep review and production deployment separate from creating the PR.
- Never move or delete `studio-vX.Y` tags during branch cleanup. Do not change app versions for website promotions.

# Working across machines

- GitHub holds the latest work. Before changing files, run `python scripts/check-sync.py`, which fetches and compares this checkout with GitHub. Claude Code runs it when a session opens.
- If the branch is behind and the working tree is clean, run `git pull --ff-only`. If it has diverged or has uncommitted changes, show the user and ask before combining anything.
- Continue unfinished work on its existing branch. If more than one branch is unmerged, ask which to resume. Start new work from an up-to-date `main`.
- Before finishing, tell the user about uncommitted or unpushed work. With their approval, commit it to the working branch and push with `git push -u origin HEAD`. Use a work-in-progress commit instead of a stash, which stays on one machine.

# Commits and pull requests

- Do not credit Claude or any other AI tool, here or in Releases. Leave out "Co-Authored-By" lines for it in commits and "Generated with" lines in pull requests, even when a tool's default asks for them.

# v6-c art direction

- **Home:** black satin, never brown. Light slides gently and subtly over still cloth. The cloth itself never bends, because that looks like water. Keep the page uncluttered, like Cartier's "Le Choeur des Pierres".
- **Logo and icons:** a large studio logo with a small caption, on a dark area clear of bright folds. Big icons pressed into the cloth.
- **Light and shadow:** one light source. Icons and folds are all shaded and shadowed away from it. No strong glow around objects and no extra glow under the pointer; check with the pointer moving, not only at rest.
- **App pages:** each product keeps its own colours and may use its own fonts. Velvett's name wears the violet, lilac and petal pink of its own site, not gold foil.
- **App icons:** they stand straight and belong with their name, beside it on phones and above it on desktop. They never lean or float.
- **Closing section of every page:** one screen, reached in one scroll, with no link to the next app.
- **Higgsfield:** quote the credits and get approval before generating anything.
