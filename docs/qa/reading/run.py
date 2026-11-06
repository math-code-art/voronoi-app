#!/usr/bin/env python3
"""CLI browser QA. Launcher stays blank; app runs only in fresh nonpersistent contexts."""
import argparse, json, subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--check',default='browser');p.add_argument('--session',default='tutorial-reading');p.add_argument('--url',default='http://127.0.0.1:4339');a=p.parse_args()
root=Path(__file__).resolve().parents[3]
cli=['bash',str(Path.home()/'.codex/skills/playwright/scripts/playwright_cli.sh'),f'-s={a.session}']
def run(args):
 r=subprocess.run(cli+args,cwd=root,capture_output=True,text=True)
 if r.returncode or '### Error' in r.stdout: raise SystemExit(r.stdout+r.stderr)
 return r.stdout
try:
 run(['open','about:blank'])
 script=Path(__file__).with_name(a.check+'.pw.js').read_text().replace('__BASE_URL__',a.url)
 out=run(['run-code',script])
 result=json.loads(out.split('### Result\n',1)[1].split('\n###',1)[0])
 dest=root/'output/playwright/tutorial-reading'/f'{a.check}.json';dest.write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps({'check':a.check,'assertions':len(result.get('checks',[])),'artifact':str(dest),'errors':result.get('errors',[])}),flush=True)
finally: run(['close'])
