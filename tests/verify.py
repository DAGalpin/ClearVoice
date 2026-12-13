#!/usr/bin/env python3
"""Static integrity, ES export/import graph, keyboard coverage, PWA cache, and local HTTP verifier for ClearVoice."""
import http.server
import json
import os
import re
import socketserver
import string
import sys
import threading
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors = []


def check(cond, msg):
    if not cond:
        errors.append(msg)
        print(f"FAIL: {msg}")
    else:
        print(f"PASS: {msg}")


def main():
    # 1. Manifest JSON validity & referenced icon files
    manifest_path = ROOT / "manifest.webmanifest"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    check(manifest.get("display") == "standalone", "manifest display=standalone")
    check(bool(manifest.get("start_url")), "manifest has start_url")
    for icon in manifest.get("icons", []):
        src = icon["src"].lstrip("./")
        check((ROOT / src).is_file(), f"manifest icon exists: {src}")

    # 2. Service Worker precache APP_ASSETS completeness
    sw_text = (ROOT / "sw.js").read_text(encoding="utf-8")
    app_assets_block = re.search(r"const\s+APP_ASSETS\s*=\s*\[(.*?)\];", sw_text, re.S)
    check(app_assets_block is not None, "sw.js defines APP_ASSETS array")
    assets = re.findall(r"'(\./[^']*)'", app_assets_block.group(1))
    check(len(assets) == len(set(assets)), "sw.js APP_ASSETS has no duplicate entries")
    check(len(assets) >= 12, f"sw.js precaches {len(assets)} unique assets")
    for asset in assets:
        rel = asset[2:]
        if rel == "":
            continue
        check((ROOT / rel).is_file(), f"sw.js asset exists: {asset}")

    # Verify every file in src/, styles/, assets/ is in sw.js APP_ASSETS
    for folder in ("src", "styles", "assets"):
        for f in sorted((ROOT / folder).iterdir()):
            if f.is_file():
                rel = f"./{folder}/{f.name}"
                check(rel in assets, f"{rel} is precached in sw.js")

    # 3. ES module import & export verification
    js_files = sorted((ROOT / "src").glob("*.js"))
    exports_by_file = {}
    for jf in js_files:
        text = jf.read_text(encoding="utf-8")
        exported = set(re.findall(r"export\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_]+)", text))
        exports_by_file[jf.resolve()] = exported

    for jf in js_files:
        text = jf.read_text(encoding="utf-8")
        for m in re.finditer(r"import\s+\{([^}]+)\}\s+from\s+['\"](\./[^'\"]+)['\"]", text, re.S):
            names = [n.strip().split(" as ")[0].strip() for n in m.group(1).split(",") if n.strip()]
            target = (jf.parent / m.group(2)).resolve()
            check(target.is_file(), f"{jf.name} import resolves: {m.group(2)}")
            if target in exports_by_file:
                for sym in names:
                    check(sym in exports_by_file[target], f"{jf.name} imports '{sym}' exported by {target.name}")

    # 4. Verify all static DOM IDs referenced in main.js exist in index.html or ui-renderer.js
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    renderer_js = (ROOT / "src" / "ui-renderer.js").read_text(encoding="utf-8")
    main_js = (ROOT / "src" / "main.js").read_text(encoding="utf-8")
    vocab_js = (ROOT / "src" / "vocabulary.js").read_text(encoding="utf-8")
    icons_js = (ROOT / "src" / "icons.js").read_text(encoding="utf-8")

    dom_ids = set(re.findall(r"document\.getElementById\(['\"]([^'\"]+)['\"]\)", main_js))
    for did in sorted(dom_ids):
        in_html = f'id="{did}"' in index_html or f"id='{did}'" in index_html
        in_renderer = f'id="{did}"' in renderer_js or f"id='{did}'" in renderer_js
        check(in_html or in_renderer, f"DOM id '#{did}' exists in HTML/renderer")

    # 5. Verify all icon names used exist in icons.js
    defined_icons = set(re.findall(r"^\s+([a-zA-Z0-9_]+):\s*`<svg", icons_js, re.MULTILINE))
    used_icons = set(re.findall(r"icon:\s*'([a-zA-Z0-9_]+)'", vocab_js))
    used_icons |= set(re.findall(r"iconMarkup\('([a-zA-Z0-9_]+)'\)", renderer_js))
    header_map = renderer_js.split("hydrateStaticHeaderIcons")[1].split("}")[0]
    used_icons |= set(re.findall(r":\s*'([a-zA-Z0-9_]+)'", header_map))
    for icon in sorted(used_icons):
        check(icon in defined_icons, f"icon '{icon}' defined in src/icons.js")

    # 6. Verify all data-action values emitted have handlers in main.js
    emitted_actions = set(re.findall(r'data-action="([a-z0-9-]+)"', index_html + "\n" + renderer_js))
    emitted_actions |= set(re.findall(r"action:\s*'([a-z0-9-]+)'", vocab_js))
    handled_cases = set(re.findall(r"case\s+'([a-z0-9-]+)':", main_js))
    handled_cases.add("open-settings")  # wired via attachHoldButton
    for act in sorted(emitted_actions):
        check(act in handled_cases, f"data-action '{act}' handled in src/main.js")

    # 7. Verify AEIOU and QWERTY keyboard layouts cover all 26 English letters A-Z
    aeiou_block = vocab_js.split("aeiou: [")[1].split("qwerty: [")[0]
    aeiou_letters = set(re.findall(r"key:\s*'([A-Z])'", aeiou_block))
    check(aeiou_letters == set(string.ascii_uppercase), f"AEIOU layout covers all 26 letters (got {len(aeiou_letters)})")

    qwerty_block = vocab_js.split("qwerty: [")[1].split("export const ENGLISH_LEXICON")[0]
    qwerty_letters = set(re.findall(r"'([A-Z])'", qwerty_block))
    check(qwerty_letters == set(string.ascii_uppercase), f"QWERTY layout covers all 26 letters (got {len(qwerty_letters)})")

    # 8. Verify CSS brace balance and theme/setting selectors
    css_text = (ROOT / "styles" / "main.css").read_text(encoding="utf-8")
    check(css_text.count("{") == css_text.count("}"), "styles/main.css braces balanced")
    for sel in [
        'data-theme="night-calm"',
        'data-theme="high-contrast"',
        'data-font-scale="xlarge"',
        'data-gutter="wide"',
        'data-anchor-pos="left"',
        'data-anchor-pos="right"',
        'data-anchor-pos="bottom"'
    ]:
        check(sel in css_text, f"CSS defines selector {sel}")

    # 9. Ephemeral HTTP server smoke test (bypassing any system HTTP proxy)
    os.chdir(ROOT)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

    with socketserver.TCPServer(("127.0.0.1", 0), QuietHandler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            for asset in assets:
                path = "/" + asset[2:] if asset != "./" else "/"
                url = f"http://127.0.0.1:{port}{path}"
                with opener.open(url, timeout=3) as resp:
                    body = resp.read()
                    check(resp.status == 200 and len(body) > 0, f"HTTP 200 {path} ({len(body)} bytes)")
        finally:
            httpd.shutdown()

    if errors:
        print(f"\nFAILED with {len(errors)} error(s).")
        sys.exit(1)
    print("\nALL CHECKS PASSED.")


if __name__ == "__main__":
    main()
