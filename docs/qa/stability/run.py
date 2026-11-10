"""Local browser QA through Playwright CLI, always in disposable contexts."""
import argparse,json,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--phase',default='after');p.add_argument('--check',default='browser');p.add_argument('--url',default='http://localhost:4361');a=p.parse_args()
root=Path(__file__).resolve().parents[3];cli=['bash',str(Path.home()/'.codex/skills/playwright/scripts/playwright_cli.sh'),'-s=stability-'+a.phase+'-'+a.check]
def run(args):
 r=subprocess.run(cli+args,cwd=root,capture_output=True,text=True,timeout=45 if args[0]=='open' else 300 if args[0]=='run-code' else 30)
 if r.returncode or '### Error' in r.stdout:raise RuntimeError(r.stdout+r.stderr)
 return r.stdout
try:
 run(['open','about:blank'])
 s=Path(__file__).with_name(a.check+'.pw.js').read_text().replace('__BASE__',a.url).replace('__PHASE__',a.phase)
 out=run(['run-code',s]);data=json.loads(out.split('### Result\n',1)[1].split('\n###',1)[0])
 dest=root/'output/playwright/tutorial-stability'/(f'{a.phase}.json' if a.check=='browser' else f'{a.phase}-{a.check}.json');dest.write_text(json.dumps(data,indent=2)+'\n')
 print(json.dumps({'phase':a.phase,'checks':len(data['checks']),'views':len(data['views']),'errors':data['errors'],'failure':data.get('failure')}),flush=True)
 if data.get('failure'):raise RuntimeError(data['failure'])
finally:run(['close'])
