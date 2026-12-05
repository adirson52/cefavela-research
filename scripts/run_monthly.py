#!/usr/bin/env python3
"""Collect and persist a monthly queue in Actions, without changing the atlas."""
import json
import os
from pathlib import Path
import subprocess
from collect_monthly import collect, csv_bytes, merge_queue, queue_history, queue_records
from ingestion import atomic_write, normalize_doi, read_json
from github_runtime import actor_permission, assert_actions, commit_push, latest_main


def main():
    assert_actions()
    event = read_json(os.environ['GITHUB_EVENT_PATH'])
    event_name = os.environ.get('GITHUB_EVENT_NAME')
    if event_name == 'workflow_dispatch':
        actor_permission(os.environ.get('GITHUB_ACTOR', ''))
    elif event_name != 'schedule':
        raise ValueError('Evento não autorizado para coleta mensal')
    root = Path(__file__).resolve().parents[1]
    result = collect(root, event.get('inputs', {}).get('month') or None)
    month = result['month']
    artifact = Path(os.environ['RUNNER_TEMP']) / 'cefavela-monthly'
    atomic_write(artifact / (month + '.json'), result)
    atomic_write(artifact / (month + '.csv'), csv_bytes(result))
    for attempt in range(3):
        latest_main(root)
        published_rows = read_json(root / 'studies.json')
        published = {normalize_doi(s['doi']) for s in published_rows if s.get('doi')}
        path = root / 'queue' / (month + '.json')
        previous = read_json(path) if path.exists() else {'month': month, 'candidates': [], 'runs': []}
        merged = merge_queue(previous, result['candidates'], result['runs'][-1], published, elsewhere=queue_history(root, month), references=published_rows + queue_records(root, month))
        atomic_write(path, merged)
        atomic_write(path.with_suffix('.csv'), csv_bytes(merged))
        if commit_push(root, [f'queue/{month}.json', f'queue/{month}.csv'], f'data: persist candidate queue for {month}'):
            break
    else:
        raise ValueError('Fila preservada no artefato, mas main mudou três vezes. Reexecute a rodada')
    print(json.dumps({'month': month, 'persisted': True, 'status': result['last_run_status'],
                      'candidate_count': len(merged['candidates'])}))
    if result['last_run_status'] != 'complete':
        raise ValueError('Rodada parcial persistida com auditoria. Confira as fontes que falharam e reexecute o mesmo mês')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        raise SystemExit(f'Rotina mensal: {exc if not isinstance(exc, subprocess.CalledProcessError) else "operação Git falhou"}')
