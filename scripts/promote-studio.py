"""Preview a merged studio branch or publish its source tag and draft promotion PR."""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile


SOURCE = Path(__file__).resolve().parents[1]
RELEASES = SOURCE.parent / "gLitCh-Labs-Releases"
SOURCE_REPO = "acoaria4/glitch-labs-prototypes"
RELEASE_REPO = "acoaria4/gLitCh-Labs-Releases"
MANIFEST = "studio-release.json"
VERSION = r"[1-9][0-9]*\.(?:0|[1-9][0-9]*)"


def git(repo, *args, data=None, env=None):
    result = subprocess.run(["git", *args], cwd=repo, input=data, env=env,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode:
        reason = result.stderr.decode(errors="replace").strip()
        raise RuntimeError(f"{repo.name}: {reason or 'git ' + args[0] + ' failed'}")
    return result.stdout.decode().strip()


def check_origins():
    for repo, name in ((SOURCE, SOURCE_REPO), (RELEASES, RELEASE_REPO)):
        expected = {f"https://github.com/{name}", f"git@github.com:{name}"}
        for options in ((), ("--push",)):
            url = git(repo, "remote", "get-url", *options, "--all", "origin")
            if url.removesuffix(".git") not in expected:
                raise RuntimeError(f"Expected a single GitHub origin for {name} at {repo}")


def check_github():
    subprocess.run(["gh", "auth", "status", "--active", "--hostname", "github.com"],
                   check=True, stdout=subprocess.DEVNULL)


def open_pr(branch, version, sha):
    body = (f"Promote [{branch}](https://github.com/{SOURCE_REPO}/commit/{sha}) "
            f"from `studio-v{version}` (source `{sha}`).\n\n"
            "Review the checked Pages artifact before merging. After deployment, confirm "
            "live verification passes and https://theglitchlabs.com/version.json matches.")
    subprocess.run(["gh", "pr", "create", "--repo", RELEASE_REPO, "--draft",
                    "--base", "main", "--head", branch, "--title", f"Promote studio {version}",
                    "--body", body], check=True)


def promotion_commit(base, version, sha):
    # A temporary index keeps both working trees and any staged edits untouched.
    manifest = {"version": version, "source_commit": sha}
    blob = git(RELEASES, "hash-object", "-w", "--stdin",
               data=(json.dumps(manifest, indent=2) + "\n").encode())
    with tempfile.TemporaryDirectory() as directory:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(directory) / "index"))
        git(RELEASES, "read-tree", base, env=env)
        git(RELEASES, "update-index", "--cacheinfo", f"100644,{blob},{MANIFEST}", env=env)
        tree = git(RELEASES, "write-tree", env=env)
    return git(RELEASES, "commit-tree", tree, "-p", base, "-m",
               f"Promote studio {version} from {sha[:12]}")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("branch", help="Tested Prototypes branch, e.g. 5.1-homepagePolish")
    parser.add_argument("--apply", action="store_true", help="Create the source tag, release branch and draft PR")
    args = parser.parse_args(argv)
    branch = args.branch
    match = re.fullmatch(rf"({VERSION})-[a-z][A-Za-z0-9]*", branch)
    if not match:
        raise RuntimeError("Expected a versioned branch like 5.1-homepagePolish")
    version = match[1]
    tag = f"refs/tags/studio-v{version}"
    head = f"refs/heads/{branch}"
    check_origins()

    # Fetch the named refs explicitly so a deleted branch can't be promoted from a stale copy.
    git(SOURCE, "fetch", "--no-tags", "origin", "refs/heads/main", head)
    git(RELEASES, "fetch", "--no-tags", "origin", "refs/heads/main")
    sha = git(SOURCE, "rev-parse", f"refs/remotes/origin/{branch}")
    if git(SOURCE, "merge-base", sha, "origin/main") != sha:
        raise RuntimeError(f"{branch} is not merged into Prototypes main")
    local = git(SOURCE, "for-each-ref", "--format=%(objectname)", head)
    if local and local != sha:
        raise RuntimeError(f"The local and GitHub tips of {branch} differ")
    base = git(RELEASES, "rev-parse", "origin/main")
    current = json.loads(git(RELEASES, "show", f"{base}:{MANIFEST}"))["version"]
    if tuple(map(int, version.split("."))) <= tuple(map(int, current.split("."))):
        raise RuntimeError(f"Choose a version newer than {current}. Use a rollback PR for a previous release.")

    for repo in (SOURCE, RELEASES):
        refs = [tag, f"refs/heads/{version}-*"]
        remote = git(repo, "ls-remote", "--refs", "origin", *refs)
        local = git(repo, "for-each-ref", "--format=%(objectname)%09%(refname)", *refs)
        for line in (remote + "\n" + local).splitlines():
            if not line:
                continue
            commit, ref = line.split("\t")
            if repo == SOURCE and ref in (head, tag) and commit == sha:
                continue
            raise RuntimeError(f"Version {version} already in use by {repo.name} at {ref}")

    print(f"Studio {current} -> {version} | {branch} | {sha}", flush=True)
    if not args.apply:
        print("Preview only. Add --apply to tag the source and open a draft promotion PR.")
        return
    check_github()
    commit = promotion_commit(base, version, sha)
    if not git(SOURCE, "for-each-ref", "--format=%(objectname)", tag):
        git(SOURCE, "tag", "--no-sign", f"studio-v{version}", sha)
    git(SOURCE, "push", "--no-follow-tags", "origin", tag)
    # The empty lease requires the destination branch to be absent.
    git(RELEASES, "push", "--no-follow-tags", f"--force-with-lease={head}:", "origin", f"{commit}:{head}")
    git(RELEASES, "branch", "--track", branch, f"origin/{branch}")
    print(f"Pushed {tag} and {RELEASE_REPO}:{branch}. Opening the draft PR.", flush=True)
    try:
        open_pr(branch, version, sha)
    except (OSError, subprocess.CalledProcessError) as error:
        raise RuntimeError(
            f"The branch is already on GitHub. Check for an existing PR before retrying with "
            f"gh pr create --draft --repo {RELEASE_REPO} --base main --head {branch} --fill"
        ) from error


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, KeyError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"Promotion stopped: {error}")
