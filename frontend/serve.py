"""Serve this exact Yoneten release (no dependencies, no cache, localhost only)."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parent

class FreshFiles(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0, must-revalidate")
        super().end_headers()

    def send_head(self):
        # Old development servers can leave cached HTML and script responses.
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        return super().send_head()

def main():
    parser = argparse.ArgumentParser(description="Start Yoneten V8.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), FreshFiles)
    except OSError as exc:
        raise SystemExit(f"Cannot start V8.1 on port {args.port}: {exc}\n"
                         "Stop the old Yoneten server (Ctrl+C in its terminal) first. "
                         "Use the same port and localhost address to retain your saved data.")
    print(f"Yoneten V8.1 — serving {ROOT}", flush=True)
    print(f"Open http://localhost:{args.port}/ in your browser. Press Ctrl+C to stop.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nYoneten stopped.")
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
