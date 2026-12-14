"""Exercise studio promotions using temporary Git repositories and no network."""
from contextlib import redirect_stdout
import importlib.util
from io import StringIO
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location('promote', Path(__file__).with_name('promote-studio.py'))
promote = importlib.util.module_from_spec(spec)
spec.loader.exec_module(promote)
BRANCH = '5.3-productMotion'


def git(repo, *args):
    return subprocess.check_output(['git', '-C', repo, *args], text=True).strip()


def checkout(root, name):
    git(root, 'init', '-q', '--bare', '-b', 'main', name + '.git')
    git(root, 'init', '-q', '-b', 'main', name)
    repo = root / name
    git(repo, 'remote', 'add', 'origin', str(root / (name + '.git')))
    return repo


class PromotionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.enterClassContext(patch.dict(
            os.environ, GIT_ALLOW_PROTOCOL='file', GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1',
            GIT_AUTHOR_NAME='Tester', GIT_AUTHOR_EMAIL='tester@example.org',
            GIT_COMMITTER_NAME='Tester', GIT_COMMITTER_EMAIL='tester@example.org',
        ))

    def setUp(self):
        self.enterContext(redirect_stdout(StringIO()))
        root = Path(self.enterContext(TemporaryDirectory()))
        self.source = checkout(root, 'glitch-labs-prototypes')
        self.releases = checkout(root, 'gLitCh-Labs-Releases')
        self.enterContext(patch.object(promote, 'SOURCE', self.source))
        self.enterContext(patch.object(promote, 'RELEASES', self.releases))
        self.enterContext(patch.object(promote, 'check_origins'))
        self.enterContext(patch.object(promote, 'check_github'))
        self.open_pr = self.enterContext(patch.object(promote, 'open_pr'))

        git(self.source, 'commit', '-q', '--allow-empty', '-m', 'Baseline')
        baseline = {'version': '5.0', 'source_commit': git(self.source, 'rev-parse', 'HEAD')}
        (self.releases / 'studio-release.json').write_text(json.dumps(baseline), encoding='utf-8')
        git(self.releases, 'add', 'studio-release.json')
        git(self.releases, 'commit', '-qm', 'Baseline')
        for repo in (self.source, self.releases):
            git(repo, 'tag', 'studio-v5.0')
            git(repo, 'push', '-qu', 'origin', 'main', 'studio-v5.0')
        git(self.source, 'commit', '-q', '--allow-empty', '-m', 'Tested revision')
        self.approved = git(self.source, 'rev-parse', 'HEAD')
        git(self.source, 'branch', BRANCH)
        git(self.source, 'push', '-q', 'origin', BRANCH)

    def refs(self):
        return [git(repo, 'ls-remote', 'origin') for repo in (self.source, self.releases)]

    def test_approved_branch_can_skip_versions_and_remains_pinned(self):
        git(self.source, 'commit', '-q', '--allow-empty', '-m', 'Later changes')
        git(self.source, 'push', '-q', 'origin', 'main')
        (self.releases / 'notes.txt').write_text('Local draft', encoding='utf-8')
        git(self.releases, 'add', 'notes.txt')
        original = self.refs()
        promote.main([BRANCH])
        self.assertEqual(self.refs(), original)
        self.open_pr.assert_not_called()

        promote.main([BRANCH, '--apply'])
        self.open_pr.assert_called_once_with(BRANCH, '5.3', self.approved)
        self.assertEqual(git(self.source, 'rev-parse', 'studio-v5.3^{commit}'), self.approved)
        source_refs, release_refs = self.refs()
        self.assertIn(f'{self.approved}\trefs/tags/studio-v5.3', source_refs)
        self.assertNotIn('refs/tags/studio-v5.3', release_refs)
        self.assertIn('refs/heads/' + BRANCH, release_refs)
        manifest = git(self.releases, 'show', f'origin/{BRANCH}:studio-release.json')
        self.assertEqual(json.loads(manifest), {'version': '5.3', 'source_commit': self.approved})
        self.assertEqual(git(self.releases, 'diff', '--name-only', 'origin/main', f'origin/{BRANCH}'),
                         'studio-release.json')
        self.assertEqual(git(self.releases, 'status', '--porcelain'), 'A  notes.txt')
        self.assertEqual(git(self.releases, 'branch', '--show-current'), 'main')

    def assert_rejected(self, reason):
        original = self.refs()
        with self.assertRaisesRegex(RuntimeError, reason):
            promote.main([BRANCH, '--apply'])
        self.assertEqual(self.refs(), original)
        self.open_pr.assert_not_called()

    def test_not_merged_on_remote_main(self):
        self.assert_rejected('not merged')

    def test_conflicting_source_tag(self):
        git(self.source, 'tag', 'studio-v5.3', 'studio-v5.0')
        git(self.source, 'push', '-q', 'origin', 'main', 'studio-v5.3')
        self.assert_rejected('refs/tags/studio-v5.3')

    def test_existing_release_branch(self):
        git(self.source, 'push', '-q', 'origin', 'main')
        git(self.releases, 'push', '-q', 'origin', 'main:refs/heads/' + BRANCH)
        self.assert_rejected('refs/heads/' + BRANCH)

    def test_released_version_stays_reserved_after_branch_cleanup(self):
        git(self.source, 'push', '-q', 'origin', 'main')
        git(self.releases, 'push', '-q', 'origin', 'main:refs/tags/studio-v5.3')
        self.assert_rejected('refs/tags/studio-v5.3')


if __name__ == '__main__':
    unittest.main()
