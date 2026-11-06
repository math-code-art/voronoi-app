#!/usr/bin/env python3
"""Run local recovery checks through the Playwright CLI (no test-runner dependency)."""
import argparse
import json
import os
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://localhost:4339/')
parser.add_argument('--session', default='tutorial-recovery')
parser.add_argument('--checks', nargs='+', default=['browser', 'layout', 'sam', 'mobile', 'failures', 'lifecycle'])
args = parser.parse_args()
root = Path(__file__).resolve().parents[3]
wrapper = Path(os.environ.get('PWCLI', Path.home() / '.codex/skills/playwright/scripts/playwright_cli.sh'))
command = ['bash', str(wrapper), f'-s={args.session}']

def run(arguments):
    result = subprocess.run(command + arguments, cwd=root, capture_output=True, text=True)
    if result.returncode or '### Error' in result.stdout:
        raise SystemExit(result.stdout + result.stderr)
    return result.stdout

run(['open', args.url, '--headed'])
for check in args.checks:
    source = Path(__file__).with_name(f'{check}.pw.js')
    if not source.is_file():
        raise SystemExit(f'Unknown check: {check}')
    output = run(['run-code', source.read_text()])
    if '### Result\n' not in output:
        raise SystemExit(output)
    data = json.loads(output.split('### Result\n', 1)[1].split('\n###', 1)[0])
    destination = root / 'output/playwright/tutorial-recovery' / f"{'navigation' if check == 'browser' else check}.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(data, indent=2) + '\n')
    print(f'{check}: passed ({destination.relative_to(root)})', flush=True)
