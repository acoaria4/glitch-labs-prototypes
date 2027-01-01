"""Exercise the sync check using temporary Git repositories and no network."""
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch


SCRIPT = Path(__file__).with_name('check-sync.py')
spec = importlib.util.spec_from_file_location('check_sync', SCRIPT)
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *args], text=True, stderr=subprocess.DEVNULL).strip()


def commit(repo, name):
    (repo / name).write_text(name)
    git(repo, 'add', name)
    git(repo, 'commit', '-qm', name)


class SyncTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.enterClassContext(patch.dict(
            os.environ, GIT_ALLOW_PROTOCOL='file', GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1',
            GIT_AUTHOR_NAME='Tester', GIT_AUTHOR_EMAIL='tester@example.org',
            GIT_COMMITTER_NAME='Tester', GIT_COMMITTER_EMAIL='tester@example.org',
        ))

    def setUp(self):
        self.root = Path(self.enterContext(TemporaryDirectory(ignore_cleanup_errors=True)))
        git(self.root, 'init', '-q', '--bare', '-b', 'main', 'github.git')
        self.other = self.root / 'other'
        git(self.root, 'clone', '-q', 'github.git', 'other')
        git(self.other, 'switch', '-qc', 'main')
        commit(self.other, 'base')
        git(self.other, 'push', '-qu', 'origin', 'main')
        # A space in the path matches a real home folder.
        self.here = self.root / 'this machine'
        git(self.root, 'clone', '-q', 'github.git', 'this machine')

    def warnings(self):
        return sync.check(self.here)[1]

    def assertOnly(self, *expected):
        found = self.warnings()
        self.assertEqual(len(found), len(expected), found)
        for text, warning in zip(expected, found):
            self.assertIn(text, warning)

    def push_from_other(self, branch, *names):
        git(self.other, 'switch', '-q', *([] if branch == 'main' else ['-c']), branch)
        for name in names:
            commit(self.other, name)
        git(self.other, 'push', '-qu', 'origin', branch)

    def test_in_sync_is_quiet(self):
        self.assertOnly()

    def test_behind(self):
        self.push_from_other('main', 'one', 'two')
        before = git(self.here, 'rev-parse', 'HEAD')
        self.assertOnly('main is 2 commits behind GitHub')
        self.assertEqual(git(self.here, 'rev-parse', 'HEAD'), before)

    def test_unpushed(self):
        commit(self.here, 'one')
        self.assertOnly('main has 1 unpushed commit.')

    def test_diverged(self):
        self.push_from_other('main', 'one')
        commit(self.here, 'two')
        self.assertOnly('main and GitHub have diverged: 1 commit only here, 1 only on GitHub')

    def test_uncommitted_and_stashed(self):
        (self.here / 'base').write_text('stashed')
        git(self.here, 'stash')
        (self.here / 'new').write_text('new')
        self.assertOnly('1 uncommitted change ', '1 stashed change ')

    def test_unfinished_branch_from_other_machine(self):
        self.push_from_other('6.9-nextThing', 'one')
        self.assertOnly('Unmerged branches on GitHub, newest first: 6.9-nextThing.')
        self.assertEqual(git(self.here, 'branch', '--show-current'), 'main')

    def test_finished_branch(self):
        git(self.here, 'switch', '-qc', '6.9-done')
        git(self.here, 'push', '-qu', 'origin', '6.9-done')
        self.assertOnly()
        self.push_from_other('main', 'one')
        self.assertOnly("GitHub's main is 1 commit ahead. Start new work from main.")

    def test_branch_never_pushed(self):
        git(self.here, 'switch', '-qc', '6.9-local')
        commit(self.here, 'one')
        self.assertOnly('6.9-local is not on GitHub')
        git(self.here, 'switch', '-q', 'main')
        self.assertOnly('Other branches with unpushed commits: 6.9-local.')

    def test_detached(self):
        git(self.here, 'switch', '-q', '--detach')
        self.assertOnly('No branch is checked out')

    def test_offline(self):
        git(self.here, 'remote', 'set-url', 'origin', str(self.root / 'missing.git'))
        self.assertOnly('Could not reach GitHub')

    def test_hook_output(self):
        scripts = self.here / 'scripts'
        scripts.mkdir()
        shutil.copy(SCRIPT, scripts)
        output = json.loads(subprocess.check_output([sys.executable, str(scripts / SCRIPT.name)], cwd=self.root))
        self.assertIn('1 uncommitted change', output['systemMessage'])
        self.assertEqual(output['hookSpecificOutput']['hookEventName'], 'SessionStart')
        self.assertIn('AGENTS.md', output['hookSpecificOutput']['additionalContext'])


if __name__ == '__main__':
    unittest.main()
