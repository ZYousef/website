#!/usr/bin/env python3
"""Work on the site live: python3 dev.py, then open http://localhost:8000

Serves the project folder as it is, except /app.js, which is put together from src/ on every request (the same way
build.py does it), so you edit a file in src/, save, and refresh the browser. Port: python3 dev.py 8080
"""
import http.server, pathlib, sys, functools
from build import module_source

root = pathlib.Path(__file__).resolve().parent
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.mp3': 'audio/mpeg', '.webp': 'image/webp'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')  # always the latest edit
        super().end_headers()

    def do_GET(self):
        if self.path.split('?')[0] == '/app.js':
            body = module_source().encode('utf-8')
            self.send_response(200); self.send_header('Content-Type', 'text/javascript; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers()
            self.wfile.write(body); return
        rel = self.path.split('?')[0].lstrip('/')  # public/ is served at the root, as on the real site (resume.pdf, the résumé pages)
        if rel and not (root / rel).exists() and (root / 'public' / rel).is_file(): self.path = '/public/' + rel
        super().do_GET()


if __name__ == '__main__':
    print(f'zya.sa dev server: http://localhost:{port}/   (edit src/, save, refresh · Ctrl+C to stop)')
    http.server.ThreadingHTTPServer(('', port), functools.partial(Handler, directory=str(root))).serve_forever()
