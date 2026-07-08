#!/bin/zsh
# Vedic Super Math — double-click to launch
cd "$(dirname "$0")"
PORT=8732
if ! lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 &
  sleep 1
fi
open "http://localhost:$PORT"
