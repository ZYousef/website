#!/usr/bin/env python3
"""Work on the site live: python3 dev.py, then open http://localhost:8000

Everything is put together on each request the way build.py does it (the page, a/page.js, a/desk.js… from src/, the rest of a/
from assets/), so you edit a file, save, and refresh the browser. Port: python3 dev.py 8080

The address takes a few extras: ?lang=ar or ?lang=en, and ?3d to load the 3D room even where the picture would stay.
"""
import http.server, pathlib, sys
from build import CODE, blurs, joined, page

root = pathlib.Path(__file__).resolve().parent
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
JS = {name: digit for digit, name in CODE.items()}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.bin': 'application/octet-stream'}

    def __init__(self, *a, **k): super().__init__(*a, directory=str(root), **k)
    def log_message(self, f, *a): None if '200' in a or '304' in a else super().log_message(f, *a)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')  # always the latest edit
        super().end_headers()

    def text(self, body, kind):
        body = body.encode('utf-8')
        self.send_response(200); self.send_header('Content-Type', f'text/{kind}; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0].lstrip('/')
        if path in ('', 'index.html'): return self.text(page(blur=blurs()), 'html')
        name = path[2:] if path.startswith('a/') else None
        if name in JS: return self.text(joined(JS[name]), 'javascript')
        if name == 'viewer.css': return self.text((root / 'src/viewer.css').read_text(encoding='utf-8'), 'css')
        if name: self.path = '/assets/' + name
        elif (root / 'public' / path).is_file(): self.path = '/public/' + path  # public/ is served at the root, as on the real site
        elif not path.startswith('audio/'): return self.send_error(404)
        super().do_GET()


if __name__ == '__main__':
    print(f'zya.sa dev server: http://localhost:{port}/   (edit, save, refresh · Ctrl+C to stop)')
    http.server.ThreadingHTTPServer(('', port), Handler).serve_forever()
