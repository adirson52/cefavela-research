#!/usr/bin/env python3
"""Import an approved issue in Actions, checking authority and current body."""
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from ingestion import (APPROVAL_LABEL, build_study, crossref_metadata, merge_studies,
                       parse_issue, read_json)
from github_runtime import actor_permission, assert_actions, commit_push, dispatch_pages, github, latest_main
from rebuild_coverage import rebuild


def check_issue_snapshot(issue, approved_body):
    if 'pull_request' in issue or issue.get('state') != 'open':
        raise ValueError('A indicação precisa ser uma issue aberta')
    if APPROVAL_LABEL not in [label.get('name') for label in issue.get('labels', [])]:
        raise ValueError('A aprovação foi removida; nada será importado')
    if issue.get('body') != approved_body:
        raise ValueError('Ficha alterada depois da aprovação. Confira e reaplique a etiqueta')


def latest_approval(number):
    latest = None
    page = 1
    while True:
        events = github(f'/issues/{number}/events?per_page=100&page={page}')
        if not isinstance(events, list):
            raise ValueError('Histórico de aprovação inválido')
        for event in events:
            if event.get('event') in {'labeled', 'unlabeled'} and event.get('label', {}).get('name') == APPROVAL_LABEL:
                latest = event
        if len(events) < 100:
            break
        page += 1
        if page > 100:
            raise ValueError('Histórico extenso: conferir aprovação manualmente')
    if not latest or latest['event'] != 'labeled':
        raise ValueError('Não foi encontrada aprovação ativa no histórico')
    actor_permission(latest.get('actor', {}).get('login'))
    return latest


def main():
    assert_actions()
    root = Path(__file__).resolve().parents[1]
    event = read_json(os.environ['GITHUB_EVENT_PATH'])
    event_name = os.environ.get('GITHUB_EVENT_NAME')
    actor = os.environ.get('GITHUB_ACTOR', '')
    actor_permission(actor)
    if event_name == 'issues':
        if event.get('action') != 'labeled' or event.get('label', {}).get('name') != APPROVAL_LABEL:
            raise ValueError('Evento não é uma aprovação de curadoria')
        if event.get('sender', {}).get('login') != actor:
            raise ValueError('Autor do evento divergente')
        number = event.get('issue', {}).get('number')
        body = event.get('issue', {}).get('body')
    elif event_name == 'workflow_dispatch':
        raw = event.get('inputs', {}).get('issue_number', '')
        if not isinstance(raw, str) or not raw.isdecimal() or not 1 <= int(raw) <= 2_147_483_647:
            raise ValueError('Número de issue inválido')
        number = int(raw)
        body = github(f'/issues/{number}').get('body')
    else:
        raise ValueError('Evento não autorizado para importar')
    if not isinstance(number, int) or number < 1:
        raise ValueError('Número de issue inválido')
    check_issue_snapshot(github(f'/issues/{number}'), body)
    approval_event = latest_approval(number)
    if event_name == 'issues' and approval_event['actor']['login'] != actor:
        raise ValueError('A aprovação atual pertence a outro evento')
    payload = parse_issue(body)
    meta = crossref_metadata(payload.get('doi'))
    approval = {'issue_url': f'https://github.com/adirson52/cefavela-research/issues/{number}',
                'actor': actor, 'approved_at': approval_event['created_at'],
                'body_sha256': hashlib.sha256(body.encode()).hexdigest(),
                'event': event_name, 'label_actor': approval_event['actor']['login']}
    changed = False
    for attempt in range(3):
        latest_main(root)
        current = github(f'/issues/{number}')
        check_issue_snapshot(current, body)
        fresh_approval = latest_approval(number)
        if fresh_approval['id'] != approval_event['id']:
            raise ValueError('A aprovação mudou durante a execução')
        actor_permission(actor)
        study = build_study(payload, meta, read_json(root / 'data/territories.json'), approval=approval)
        changed = merge_studies(root / 'studies.json', [study])
        if changed:
            rebuild(root)
            subprocess.run(['node', '--test', *[str(p) for p in sorted((root / 'tests').glob('*.test.mjs'))]], cwd=root, check=True)
            check_issue_snapshot(github(f'/issues/{number}'), body)
            if latest_approval(number)['id'] != approval_event['id']:
                raise ValueError('A aprovação mudou durante a validação')
            if not commit_push(root, ['studies.json', 'data/coverage.json'], f'data: include curated reference from issue #{number}'):
                continue
        break
    else:
        raise ValueError('Concorrência de alterações em main: reexecute a curadoria')
    # Explicit dispatch also repairs a previous push that succeeded before a failed dispatch.
    dispatch_pages()
    github(f'/issues/{number}/comments', method='POST', data={'body':
           f'Curadoria processada: DOI `{study["doi"]}` ' + ('incluído' if changed else 'já consta no acervo') +
           '. A publicação no GitHub Pages foi solicitada. Confira o workflow Publicar atlas antes de afirmar disponibilidade pública.'})
    github(f'/issues/{number}', method='PATCH', data={'state': 'closed', 'state_reason': 'completed'})
    print(json.dumps({'issue': number, 'changed': changed, 'pages_dispatch': True}))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        # Never interpolate issue body/title or credentials into logs or shell.
        raise SystemExit(f'Curadoria não concluída: {exc if not isinstance(exc, subprocess.CalledProcessError) else "comando de validação/Git falhou"}')
