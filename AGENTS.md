# Studio versioning

- Prototypes assigns the shared studio version. The initial baseline is `5.0`. Use `5.1-camelCaseSlug` for the next studio change, then increment the minor component numerically. Reserve a new major for a new studio generation.
- Before creating a branch, check local and GitHub branches and `studio-vX.Y` tags in both repositories. Use the next unused minor above the latest assigned version on this generation. Never reuse a version with another slug.
- Keep the tested branch through promotion. Merge into `main` with its original tip in the history. A promotion uses that tip even if `main` advances.
- Preview with `python scripts/promote-studio.py X.Y-camelCaseSlug`. After approval, add `--apply` to tag the source and open a matching draft PR in Releases. Keep review and production deployment separate from creating the PR.
- Never move or delete `studio-vX.Y` tags during branch cleanup. Do not change app versions for website promotions.
