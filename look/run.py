import json, os, pathlib, shutil
from concurrent.futures import ProcessPoolExecutor, as_completed
def shoot(files, u, size, script, full, png, webkit, moving=False, dpr=0):
    import functools
    import http.server
    import os
    import tempfile
    import threading
    import time
    from playwright.sync_api import sync_playwright
    out, logs, base = {}, [], ""
    if files:
        root = files if isinstance(files, str) else tempfile.mkdtemp()          # a folder that is there already (research/launch/look.py)
        for name, data in ({} if isinstance(files, str) else files).items():
            p = os.path.join(root, name)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, "wb").write(data)
        class Quiet(http.server.SimpleHTTPRequestHandler):
            extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".js": "text/javascript"}
            def log_message(self, *a): pass
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{srv.server_address[1]}"
    ext, kind = ("png", {"type": "png"}) if png else ("jpg", {"type": "jpeg", "quality": 84})
    w, h = (int(x) for x in size.split("x"))
    name = (u.split("//")[-1].strip("/").replace("/", "_").replace("?", "_") or "home") + f"_{w}" + ("" if h in (900, 844) else f"x{h}")
    with sync_playwright() as pw:
        b = pw.webkit.launch() if webkit else pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr or (2 if w < 600 else 1), is_mobile=w < 600, has_touch=w < 600, reduced_motion="no-preference" if moving else "reduce", accept_downloads=True)
        ctx.route("**/*cloudflareinsights.com/**", lambda r: r.abort())
        if not webkit and "clipboard.read" in (script or ""): ctx.grant_permissions(["clipboard-read", "clipboard-write"])       # the test looks at what was really copied
        page = ctx.new_page()
        page.on("console", lambda m: "ERR_FAILED" in m.text or logs.append(f"{size} {m.type}: {m.text}"[:400]))
        page.on("pageerror", lambda e: logs.append(f"{size} ERROR {e}"[:600]))
        page.on("requestfailed", lambda r: "cloudflareinsights" in r.url or logs.append(f"{size} NOT LOADED {r.url}"[:200]))
        def got(d):
            try:
                out["dl_" + d.suggested_filename] = open(d.path(), "rb").read()
            except Exception as e:
                logs.append(f"{size} download {d.suggested_filename}: {e}"[:200])
        page.on("download", got)
        try:
            page.goto(base + u if u.startswith("/") else f"file://{root}{u[5:]}" if u.startswith("disk:") else u, wait_until="load", timeout=45000)
            page.wait_for_timeout(1200)
            for step in (script.split("\n//// ") if script else [""]):
                title, _, code = step.partition("\n")
                title = title.strip().removeprefix("//// ").strip()
                if code.strip():
                    t0 = time.time()
                    r = page.evaluate(f"async () => {{ {code} }}")
                    if r is not None:
                        logs.append(f"{size} {title}: {str(r)[:1500]} ({time.time() - t0:.1f}s)")
                    page.wait_for_timeout(0 if moving else 650)
                if not title.startswith("- "):
                    out[f"{name}{'_' + title.replace(' ', '-') if title else ''}.{ext}"] = page.screenshot(full_page=full, **kind)
        except Exception as e:
            logs.append(f"{size} STOPPED {u}: {e}"[:900])
            try:
                out[f"{name}_stopped.{ext}"] = page.screenshot(**kind)
            except Exception:
                pass
        b.close()
    return out, logs


def one(j):
    return shoot(str(pathlib.Path(".").resolve()), *j)

if __name__ == "__main__":
    job = json.loads(pathlib.Path("look/job.json").read_text()); out = pathlib.Path("look/out"); out.mkdir(parents=True, exist_ok=True); log = []
    todo = [(u, s, job["script"], job["full"], job["png"], e == "webkit", job["moving"], job["dpr"]) for e in job["engines"] for u in job["urls"] for s in job["sizes"]]
    with ProcessPoolExecutor(4) as pool:
        waits = {pool.submit(one, j): j for j in todo}
        for w in as_completed(waits):
            j = waits[w]; kind = "webkit" if j[5] else "chromium"
            try: files, lines = w.result()
            except Exception as e: files, lines = {}, ["FAILED " + str(e)[:500]]
            for k, v in files.items(): (out / (("w_" if j[5] else "") + k)).write_bytes(v)
            log += [f"{kind} {j[0]} {x}" for x in lines]
    (out / "log.txt").write_text("\n".join(log) + "\n"); print("\n".join(log))
    # everything on a few sheets, small, to see it at one glance
    from PIL import Image, ImageDraw
    H, W, row, rows, x = job["sheet"], 2000, [], [], 0
    for f in sorted(p for p in out.iterdir() if p.suffix in (".jpg", ".png") and not p.name.startswith("dl_")):
        im = Image.open(f).convert("RGB"); im = im.resize((max(1, round(im.width * H / im.height)), H)) if im.height < im.width * 3 else im.resize((330, round(im.height * 330 / im.width)))
        if row and x + im.width > W: rows.append(row); row, x = [], 0
        row.append((f.stem, im, x)); x += im.width + 12
    if row: rows.append(row)
    for n in range(0, len(rows), 3):
        part = rows[n:n + 3]; sheet = Image.new("RGB", (max(x + im.width for r in part for _, im, x in r), sum(max(im.height for _, im, _ in r) + 26 for r in part)), "#222"); y = 0; d = ImageDraw.Draw(sheet)
        for r in part:
            for name, im, x in r: sheet.paste(im, (x, y + 20)); d.text((x + 4, y + 4), name, fill="#fff")
            y += max(im.height for _, im, _ in r) + 26
        sheet.save(out / f"sheet_{n // 3 + 1}.jpg", quality=82)
