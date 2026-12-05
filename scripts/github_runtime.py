"""GitHub Actions-only write helpers. No shell interpolation of external input."""
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import quote
from ingestion import REPO, fetch_json, require_curator


def assert_actions():
    if os.environ.get('GITHUB_ACTIONS') != 'true' or os.environ.get('GITHUB_REPOSITORY') != REPO:
        raise ValueError('Gravação remota permitida somente no GitHub Actions do repositório oficial')
    if not os.environ.get('GITHUB_TOKEN'):
        raise ValueError('GITHUB_TOKEN da plataforma não disponível')


def github(path, *, method='GET', data=None):
    assert_actions()
    if not path.startswith('/') or '..' in path:
        raise ValueError('Rota GitHub inválida')
    return fetch_json('https://api.github.com/repos/' + REPO + path,
                      headers={'Authorization': 'Bearer ' + os.environ['GITHUB_TOKEN'],
                               'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'},
                      method=method, data=data)


def actor_permission(login):
    if not isinstance(login, str) or not re.fullmatch(r'[A-Za-z0-9-]{1,39}(?:\[bot\])?', login):
        raise ValueError('Login do aprovador inválido')
    result = github('/collaborators/' + quote(login, safe='') + '/permission')
    permission = result.get('permission')
    require_curator(permission)
    return permission


def git(root, *args, check=True):
    assert_actions()
    return subprocess.run(['git', *args], cwd=root, text=True, check=check, capture_output=True)


def latest_main(root):
    """Runner checkout is disposable. Reload main before each optimistic retry."""
    assert_actions()
    root = Path(root).resolve()
    workspace = Path(os.environ['GITHUB_WORKSPACE']).resolve()
    if root != workspace:
        raise ValueError('Checkout não corresponde ao workspace descartável da execução')
    git(root, 'fetch', 'origin', 'main')
    git(root, 'reset', '--hard', 'origin/main')


def commit_push(root, paths, message):
    assert_actions()
    git(root, 'config', 'user.name', 'github-actions[bot]')
    git(root, 'config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com')
    git(root, 'add', '--', *paths)
    if git(root, 'diff', '--cached', '--quiet', check=False).returncode == 0:
        return True
    git(root, 'commit', '-m', message)
    return git(root, 'push', 'origin', 'HEAD:main', check=False).returncode == 0


def dispatch_pages():
    github('/actions/workflows/publicar.yml/dispatches', method='POST', data={'ref': 'main'})
