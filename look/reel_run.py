import functools, http.server, io, json, os, pathlib, subprocess, sys, threading
import numpy as np
from PIL import Image
J = json.loads(pathlib.Path("look/job.json").read_text()); S = J["spec"]; PICS, OUT = pathlib.Path("look/pics"), pathlib.Path("look/out"); fps = J["fps"]
n = round(S["long"] * fps); want = sorted({round(float(v) * fps) for v in J["at"]}) if J["at"] else list(range(n))


def shoot(part):
    from playwright.sync_api import sync_playwright
    size = -(-len(want) // J["jobs"]); mine = want[part * size:(part + 1) * size]; PICS.mkdir(parents=True, exist_ok=True); (PICS / f"log_{part}.txt").write_text("")
    if not mine: return
    logs = []
    class Quiet(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=".")); threading.Thread(target=s.serve_forever, daemon=True).start()
    w, h = S["size"]; soft = J["soft"]
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--font-render-hinting=none", "--disable-lcd-text"])
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=J["dpr"], locale="en-US", timezone_id="America/New_York")
        c.route("**/*cloudflareinsights.com/**", lambda r: r.abort())
        c.add_init_script(pathlib.Path("film/clock.js").read_text()); page = c.new_page()
        page.on("pageerror", lambda e: logs.append(f"page error: {str(e)[:300]}")); page.on("console", lambda m: logs.append(f"{m.type}: {m.text[:300]}") if m.type in ("error", "warning") and "ERR_FAILED" not in m.text else None)
        page.on("requestfailed", lambda r: "cloudflareinsights" in r.url or logs.append(f"not there: {r.url[-90:]}"))
        page.goto(f"http://127.0.0.1:{s.server_address[1]}{S.get('page') or '/film/index.html'}", wait_until="load", timeout=120000)
        page.wait_for_function("() => window.film && window.film.ready", timeout=60000); page.evaluate("async () => { await window.film.ready; }"); page.wait_for_timeout(500)
        tick = lambda ms: [f.evaluate("(ms) => window.__clock && window.__clock.to(ms)", ms) for f in page.frames]
        for f in page.frames: f.evaluate("() => window.__clock && window.__clock.hold()")
        take, step = set(mine), 1000 / fps
        for i in range(0, mine[-1] + 1):
            if i not in take: tick(i * step); page.evaluate("([t, near]) => window.film.at(t, near)", [i / fps, any(i + k in take for k in range(1, 16))]); continue
            stack = None
            for k in range(soft):
                t = i * step + step * .5 * k / soft                           # the shutter is open for half of the time, as in a film camera
                tick(t); page.evaluate("([t, near]) => window.film.at(t, near)", [t / 1000, True]); shot = page.screenshot(type="jpeg", quality=95 if soft == 1 else 100)
                if soft == 1: break
                a = np.asarray(Image.open(io.BytesIO(shot)).convert("RGB"), dtype=np.float32) ** 2.2; stack = a if stack is None else stack + a
            if soft > 1:
                buf = io.BytesIO(); Image.fromarray(np.clip((stack / soft) ** (1 / 2.2), 0, 255).round().astype("uint8")).save(buf, "JPEG", quality=95, subsampling=0); shot = buf.getvalue()
            (PICS / f"{i:05d}.jpg").write_bytes(shot)
        b.close()
    text = "\n".join(dict.fromkeys(logs)); (PICS / f"log_{part}.txt").write_text(text); print(text or "quiet", len(mine), "pictures")


def join():
    OUT.mkdir(parents=True, exist_ok=True); pics = sorted(PICS.glob("*.jpg")); log = [x for f in sorted(PICS.glob("log_*.txt")) for x in f.read_text().splitlines()]; (OUT / "log.txt").write_text("\n".join(dict.fromkeys(log)) + f"\n{len(pics)} pictures of {len(want)}\n")
    if J["at"]:
        for f in pics: f.rename(OUT / f"{J['name']}_{int(f.stem) / fps:05.2f}.jpg")
        return
    assert len(pics) == len(want), f"{len(pics)} pictures of {len(want)}"
    every = 1 if J["sheet"] else max(1, round(fps / 2)); some = pics[::every]; w = 216; ims = [Image.open(f).convert("RGB") for f in some]; h = round(ims[0].height * w / ims[0].width); cols = 12 if h > w else 6
    sheet = Image.new("RGB", (cols * (w + 6), -(-len(ims) // cols) * (h + 6)), "#222")
    for k, im in enumerate(ims): sheet.paste(im.resize((w, h), Image.LANCZOS), (k % cols * (w + 6), k // cols * (h + 6)))
    sheet.save(OUT / f"{J['name']}_sheet.jpg", quality=86)
    if J["sheet"]: return
    sys.path.insert(0, "look"); import music
    wav, look, facts = music.make(S); pathlib.Path("s.wav").write_bytes(wav); (OUT / "sound.txt").write_text(facts); print(facts)
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", "look/pics/%05d.jpg", "-i", "s.wav", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-frames:v", str(n), "-c:v", "libx264", "-preset", "slow", "-crf", str(J["crf"]),
           "-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(OUT / f"{J['name']}.mp4")]
    subprocess.run(cmd, check=True)
    print(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_name,width,height,duration,nb_frames", "-of", "csv=p=0", str(OUT / f"{J['name']}.mp4")], capture_output=True, text=True).stdout)


shoot(int(sys.argv[2])) if sys.argv[1] == "shoot" else join()
