"""Serve v5 locally with the same URL shape and missing-page behavior as its host."""
import argparse
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import unquote, urlsplit

V5 = Path(__file__).resolve().parents[1] / 'v5'


class PreviewServer(ThreadingHTTPServer):
    # Accept parallel requests for the initial styles, images and modules.
    request_queue_size = 64


class PreviewHandler(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2'}

    def __init__(self, *args, directory, mount, **kwargs):
        self.root = Path(directory)
        self.mount = mount
        super().__init__(*args, directory=directory, **kwargs)

    def redirect(self, location, query):
        self.send_response(HTTPStatus.MOVED_PERMANENTLY)
        self.send_header('Location', location + ('?' + query if query else ''))
        self.send_header('Content-Length', '0')
        self.end_headers()

    def missing(self):
        body = (self.root / '404.html').read_text(encoding='utf-8')
        body = body.replace('href="./', f'href="{self.mount}')
        data = body.encode('utf-8')
        self.send_response(HTTPStatus.NOT_FOUND)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        return BytesIO(data)

    def send_head(self):
        request = urlsplit(self.path)
        if self.mount != '/' and request.path in ('/', self.mount.rstrip('/')):
            return self.redirect(self.mount, request.query)
        if not request.path.startswith(self.mount):
            return self.missing()

        path = unquote(request.path[len(self.mount):])
        if '\\' in path or ':' in path or '\x00' in path or '..' in path.split('/'):
            return self.missing()
        target = (self.root / path).resolve()
        if not target.is_relative_to(self.root):
            return self.missing()
        if target.is_dir():
            if not request.path.endswith('/'):
                return self.redirect(request.path + '/', request.query)
            target = (target / 'index.html').resolve()
        if not target.is_relative_to(self.root) or not target.is_file():
            return self.missing()

        handle = target.open('rb')
        self.send_response(HTTPStatus.OK)
        self.send_header('Content-Type', self.guess_type(str(target)))
        self.send_header('Content-Length', str(target.stat().st_size))
        self.end_headers()
        return handle


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8095)
    parser.add_argument('--directory', type=Path, help='Mount a staged site directory at / instead of v5 at /v5/.')
    args = parser.parse_args()
    root = args.directory.resolve() if args.directory else V5
    mount = '/' if args.directory else '/v5/'
    if not all((root / name).is_file() for name in ('index.html', '404.html')):
        parser.error(f'Build the site first: {root} needs index.html and 404.html.')
    handler = partial(PreviewHandler, directory=root, mount=mount)
    with PreviewServer(('127.0.0.1', args.port), handler) as server:
        print(f'Serving {root} at http://127.0.0.1:{server.server_port}{mount}', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
