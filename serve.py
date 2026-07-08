#!/usr/bin/env python3
"""Tiny static server for Vedic Super Math. Respects $PORT (preview harness)."""
import http.server
import os
import functools

PORT = int(os.environ.get('PORT', '8740'))
ROOT = os.path.dirname(os.path.abspath(__file__))

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)

if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler) as httpd:
        print(f'Serving {ROOT} on http://127.0.0.1:{PORT}', flush=True)
        httpd.serve_forever()
