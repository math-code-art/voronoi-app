from pathlib import Path
import subprocess,json,os,argparse
parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://localhost:4339/');args=parser.parse_args();os.chdir(Path(__file__).resolve().parents[3]);wrapper=Path(os.environ.get('PWCLI',Path.home()/'.codex/skills/playwright/scripts/playwright_cli.sh'));cli=['bash',str(wrapper),'-s=correspondence-production']
Path('output/playwright/tutorial-correspondence/recovery').mkdir(parents=True,exist_ok=True)
r=subprocess.run(cli+['open',args.url,'--headed'],capture_output=True,text=True)
if '### Error' in r.stdout or r.returncode:raise SystemExit(r.stdout+r.stderr)
for name in ['browser','mobile','failures','sam','layout']:
 code=Path('docs/qa/recovery/'+name+'.pw.js').read_text().replace('output/playwright/tutorial-recovery/','output/playwright/tutorial-correspondence/recovery/').replace("'density'","'probability'").replace('data-step="density"','data-step="probability"').replace('#trace-math summary','#trace-math > summary')
 code=code.replace('const before=p.getBoundingClientRect().height;d.open=true;return {growth:p.getBoundingClientRect().height-before','const before=d.getBoundingClientRect().height;d.open=true;return {growth:d.getBoundingClientRect().height-before')
 r=subprocess.run(cli+['run-code',code],capture_output=True,text=True)
 if '### Result\n' not in r.stdout:raise SystemExit(name+': '+r.stdout+r.stderr)
 data=json.loads(r.stdout.split('### Result\n')[1].split('\n###')[0]);Path('output/playwright/tutorial-correspondence/recovery/'+name+'.json').write_text(json.dumps(data,indent=2)+'\n');print(name+': passed',flush=True)
