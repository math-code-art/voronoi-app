"""Local-only, fixed-path mutation endpoint for the disposable HMR checkout."""
from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
import json,time
root=Path('/private/tmp/vorolens-stability-before-1110')
class Handler(BaseHTTPRequestHandler):
 def do_POST(self):
  action=self.path.strip('/')
  if action=='output':
   p=root/'output/playwright/probe.json';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps({'probe':time.time()}))
  elif action=='source':(root/'src/pages/__qa_reload_probe.astro').write_text('<p>Disposable HMR probe</p>')
  elif action=='remove':(root/'src/pages/__qa_reload_probe.astro').unlink(missing_ok=True)
  else:self.send_error(404);return
  self.send_response(200);self.end_headers();self.wfile.write(b'ok')
 def log_message(self,*args):pass
HTTPServer(('127.0.0.1',4370),Handler).serve_forever()
