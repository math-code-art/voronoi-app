"""Writes only to the disposable copied checkout; never to the user's project."""
from pathlib import Path
from http.server import HTTPServer,BaseHTTPRequestHandler
import time
root=Path('/private/tmp/vorolens-stability-before-1110')
page=root/'src/pages/tutorial.astro'
original=page.read_text()
class Handler(BaseHTTPRequestHandler):
 def do_POST(self):
  if self.path=='/source':page.write_text(original+'\n<!-- controlled QA source edit '+str(time.time())+' -->\n')
  elif self.path=='/restore':page.write_text(original)
  else:self.send_error(404);return
  self.send_response(200);self.end_headers();self.wfile.write(b'ok')
 def log_message(self,*args):pass
HTTPServer(('127.0.0.1',4371),Handler).serve_forever()
