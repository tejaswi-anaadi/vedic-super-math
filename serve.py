#!/usr/bin/env python3
"""Tiny static server for Vedic Super Math.

Usage:  python3 serve.py [port]      (or set $PORT; default 8732)

Sends `Cache-Control: no-cache` so edited ES modules and CSS are always
re-validated — plain `python3 -m http.server` lets the browser keep
stale modules, which is confusing while developing.
"""
import functools
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get('PORT', '8732'))
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, fmt, *args):  # keep the console quiet
        pass


if __name__ == '__main__':
    handler = functools.partial(Handler, directory=ROOT)
    with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), handler) as httpd:
        print(f'Serving {ROOT} on http://127.0.0.1:{PORT}', flush=True)
        httpd.serve_forever()
