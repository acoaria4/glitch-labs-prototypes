"""Warn when this checkout and GitHub differ. Fetches, but never pulls, pushes or switches branches."""

import json
import os
from pathlib import Path
import subprocess


REPO = Path(__file__).resolve().parents[1]
FETCH_SECONDS = 20
LISTED = 3


def git(repo, *args):
    result = subprocess.run(["git", *args], cwd=repo, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    return result.stdout.decode(errors="replace").strip() if result.returncode == 0 else ""


def fetch(repo):
    # Never wait for a sign-in prompt. No pipes, so a stuck helper can't outlive the timeout.
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="never")
    try:
        return subprocess.run(["git", "fetch", "--quiet", "--prune", "origin"], cwd=repo, env=env,
                              stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL, timeout=FETCH_SECONDS).returncode == 0
    except subprocess.TimeoutExpired:
        return False


def commits(repo, *revisions):
    return int(git(repo, "rev-list", "--count", *revisions) or 0)


def plural(count, noun):
    return f"{count} {noun}{'' if count == 1 else 's'}"


def listed(names):
    extra = len(names) - LISTED
    return ", ".join(names[:LISTED]) + (f" and {extra} more" if extra > 0 else "")


def check(repo):
    """Return the current branch and a list of warnings."""
    warnings = []
    if not fetch(repo):
        warnings.append("Could not reach GitHub, so this compares with the last fetch and may be out of date.")

    branch = git(repo, "branch", "--show-current")
    upstream = git(repo, "rev-parse", "--abbrev-ref", "@{upstream}") if branch else ""
    if not branch:
        warnings.append("No branch is checked out (detached HEAD).")
    elif upstream:
        ahead, behind = commits(repo, "@{upstream}..HEAD"), commits(repo, "HEAD..@{upstream}")
        if ahead and behind:
            warnings.append(f"{branch} and GitHub have diverged: {plural(ahead, 'commit')} only here, "
                            f"{behind} only on GitHub.")
        elif behind:
            warnings.append(f"{branch} is {plural(behind, 'commit')} behind GitHub. Run: git pull --ff-only")
        elif ahead:
            warnings.append(f"{branch} has {plural(ahead, 'unpushed commit')}.")
    else:
        warnings.append(f"{branch} is not on GitHub. Run: git push -u origin HEAD")

    if branch != "main" and not commits(repo, "origin/main..HEAD"):
        missing = commits(repo, "HEAD..origin/main")
        if missing:
            warnings.append(f"Everything on this checkout is already in main, and GitHub's main is "
                            f"{plural(missing, 'commit')} ahead. Start new work from main.")

    changed = len(git(repo, "status", "--porcelain").splitlines())
    if changed:
        warnings.append(f"{plural(changed, 'uncommitted change')} on this machine.")
    stashes = len(git(repo, "stash", "list").splitlines())
    if stashes:
        warnings.append(f"{plural(stashes, 'stashed change')} on this machine only.")

    local = git(repo, "for-each-ref", "--format=%(refname:short)", "refs/heads").splitlines()
    unpushed = [name for name in local
                if name != branch and commits(repo, f"refs/heads/{name}", "--not", "--remotes=origin")]
    if unpushed:
        warnings.append(f"Other branches with unpushed commits: {listed(unpushed)}.")

    remote = git(repo, "for-each-ref", "--sort=-committerdate", "--no-merged=origin/main",
                 "--format=%(refname:lstrip=3)", "refs/remotes/origin").splitlines()
    unfinished = [name for name in remote if name not in ("HEAD", "main", branch)]
    if unfinished:
        warnings.append(f"Unmerged branches on GitHub, newest first: {listed(unfinished)}.")
    return branch, warnings


def main():
    branch, warnings = check(REPO)
    if not warnings:
        context = f"Sync check: {branch} matches GitHub and no unfinished branches were found."
        output = {}
    else:
        summary = "\n".join(f"- {warning}" for warning in warnings)
        context = ("Sync check at session start:\n" + summary +
                   "\nFollow \"Working across machines\" in AGENTS.md before changing files.")
        output = {"systemMessage": "Sync check\n" + summary}
    output["hookSpecificOutput"] = {"hookEventName": "SessionStart", "additionalContext": context}
    print(json.dumps(output))


if __name__ == "__main__":
    main()
