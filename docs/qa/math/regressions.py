import subprocess,json,os,argparse
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://localhost:4339/');parser.add_argument('--session',default='math-production');args=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[3])
wrapper=Path(os.environ.get('PWCLI',Path.home()/'.codex/skills/playwright/scripts/playwright_cli.sh'))
cli=['bash',str(wrapper),'-s='+args.session]
r=subprocess.run(cli+['open',args.url,'--headed'],capture_output=True,text=True)
if '### Error' in r.stdout or r.returncode:raise SystemExit(r.stdout+r.stderr)
for name in ['browser','mobile','failures','sam','layout']:
 code=Path('docs/qa/recovery/'+name+'.pw.js').read_text().replace('output/playwright/tutorial-recovery/','output/playwright/tutorial-math/recovery/')
 r=subprocess.run(cli+['run-code',code],capture_output=True,text=True)
 if '### Result\n' not in r.stdout:raise SystemExit(name+': '+r.stdout+r.stderr)
 data=json.loads(r.stdout.split('### Result\n')[1].split('\n###')[0]);Path('output/playwright/tutorial-math/recovery/'+name+'.json').write_text(json.dumps(data,indent=2)+'\n');print(name+': passed',flush=True)
