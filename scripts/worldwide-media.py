#!/usr/bin/env python3
"""
Photos and clips of the Worldwide page, taken from the Drive folder "Worldwide – אתר".
Whatever is in the folder is what the page shows.

    npm run worldwide              process new or changed files, drop what was removed
    npm run worldwide -- --dry     only show what would change

Folder:  "<n> <City>/<nn> <caption> [options].<ext>"
         An Instagram post or reel of @kolotband counts as a file too: drag the address from the browser into the
         folder (.webloc / .url), or save it in a .txt. Its photo or video is downloaded through the official API
         (INSTAGRAM_TOKEN in .env.local), and the slide gets an "Instagram" button.
Options: m.ss-m.ss (part of a video; m.ss- = from there to the end) · mute (no sound button) · top / bottom (what to keep when cropping)

Writes public/media/worldwide/<city>-<hash>.webp/.mp4 and content/worldwide-media.json.
The hash covers the file and its options, so a changed file gets a new name (/media is cached forever).
French captions: content/worldwide-captions-fr.json (English caption → French).
Needs: ffmpeg with zscale, Pillow, and macOS sips for HEIC.
"""
import hashlib, json, os, plistlib, re, subprocess, sys, tempfile, unicodedata, urllib.parse
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get("WORLDWIDE_DIR") or os.path.expanduser(
    "~/Library/CloudStorage/GoogleDrive-kolotmusic@gmail.com/האחסון שלי/קולות תוכן סושיאל/Worldwide – אתר")
OUT = os.environ.get("WORLDWIDE_OUT") or os.path.join(ROOT, "public/media/worldwide")
JSON = os.environ.get("WORLDWIDE_JSON") or os.path.join(ROOT, "content/worldwide-media.json")
FR = os.path.join(ROOT, "content/worldwide-captions-fr.json")
DRY = "--dry" in sys.argv

VERSION = "2"  # bump when the processing changes, so everything is made again
PHOTO = {".jpg", ".jpeg", ".png", ".heic", ".webp"}
VIDEO = {".mov", ".mp4", ".m4v"}
LINK = {".webloc", ".url", ".txt"}
CITIES = ["florence", "new-york", "california", "france"]  # the events that have a text in lib/worldwide.ts
H = 1120  # photo height
CLIP_W, CLIP_H = 720, 960
MAX_LEN = 180.0
TALL_H = 1280  # reels keep their full 9:16 frame
IG = "https://graph.facebook.com/v24.0/17841401117125224/media"
HLG = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
problems = []


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def seconds(s):
    """0.29 = 29 seconds, 1.05 = a minute and five; a plain number is seconds."""
    m = re.fullmatch(r"(\d+)[.:](\d{1,2})", s)
    return int(m[1]) * 60 + int(m[2]) if m else float(s)


def parse(name):
    stem, ext = os.path.splitext(name)
    opts = []
    for part in re.findall(r"\[([^\]]*)\]", stem):
        opts += re.sub(r"\s*-\s*", "-", part.lower()).split()
    cap = re.sub(r"\s*\[[^\]]*\]", "", stem)
    m = re.match(r"(\d+)[\s._-]*(.*)", cap)
    n, cap = (int(m[1]), m[2]) if m else (9999, cap)
    o = {"mute": False, "y": 0.45, "start": 0.0, "end": None}
    for x in opts:
        r = re.fullmatch(r"([\d.:]+)-([\d.:]+)", x)
        if r:
            o["start"], o["end"] = seconds(r[1]), seconds(r[2])
        elif re.fullmatch(r"[\d.:]+-?", x):
            o["start"] = seconds(x.rstrip("-"))  # from here to the end
        elif x == "mute":
            o["mute"] = True
        elif x in ("top", "bottom"):
            o["y"] = 0.0 if x == "top" else 1.0
        else:
            problems.append(f"{name}: didn't understand [{x}]")
    return n, unicodedata.normalize("NFC", re.sub(r"\s+([,.!?])", r"\1", cap.strip())), ext.lower(), o


def file_hash(path, o):
    h = hashlib.sha1(VERSION.encode())
    h.update(json.dumps(o, sort_keys=True).encode())
    h.update(str(os.path.getsize(path)).encode())
    with open(path, "rb") as f:
        h.update(f.read(2 << 20))
        f.seek(max(0, os.path.getsize(path) - (2 << 20)))
        h.update(f.read())
    return h.hexdigest()[:10]


def link_in(path):
    """The Instagram address inside a .webloc / .url / .txt file: (shortcode, address) or None."""
    raw = open(path, "rb").read(20000)
    try:
        text = plistlib.loads(raw).get("URL", "")
    except Exception:
        text = raw.decode("utf-8", "ignore")
    m = re.search(r"instagram\.com/(?:[\w.]+/)?(p|reel|reels|tv)/([\w-]+)", text)
    return (m[2], f"https://www.instagram.com/{'p' if m[1] == 'p' else 'reel'}/{m[2]}/") if m else None


_posts = None


def ig_post(code):
    """Looks a post up by its shortcode among the account's own posts (fetched once, only if needed)."""
    global _posts
    if _posts is None:
        m = re.search(r"^INSTAGRAM_TOKEN=[\"']?([^\"'\n]+)", open(os.path.join(ROOT, ".env.local")).read(), re.M)
        _posts, after = {}, ""
        while True:
            q = {"fields": "media_type,media_url,thumbnail_url,permalink,children{media_type,media_url,thumbnail_url}", "limit": "50", **({"after": after} if after else {})}
            # the token goes through stdin, so it never shows in the process list
            r = subprocess.run(["curl", "-sS", "--max-time", "60", "-K", "-", f"{IG}?{urllib.parse.urlencode(q)}"],
                               input=f'header = "Authorization: Bearer {m[1]}"\n', check=True, capture_output=True, text=True)
            d = json.loads(r.stdout)
            if "error" in d:
                raise OSError("Instagram: " + d["error"].get("message", "error"))
            for p in d["data"]:
                k = re.search(r"/(?:p|reel|tv)/([\w-]+)", p["permalink"])
                if k:
                    _posts[k[1]] = p
            after = d.get("paging", {}).get("cursors", {}).get("after")
            if not d.get("paging", {}).get("next"):
                break
    return _posts.get(code)


def download(url, to):
    run("curl", "-sSfL", "--max-time", "300", "-o", to, url)


def clip_range(o, total, label):
    if o["start"] >= total:
        problems.append(f"{label}: starts after the end of the video ({total:.0f}s), started from 0")
        o["start"], o["end"] = 0.0, None
    if o["end"] is not None and o["end"] <= o["start"]:
        problems.append(f"{label}: the end is before the start, took it to the end")
        o["end"] = None
    if o["end"] is not None and o["end"] > total + 1:
        problems.append(f"{label}: the video ends at {total:.0f}s, took it to the end")
    length = min((o["end"] or total) - o["start"], total - o["start"])
    if length > MAX_LEN:
        problems.append(f"{label}: longer than {MAX_LEN:.0f} seconds, cut")
        length = MAX_LEN
    return length


def link_slide(path, o, cap, key, label, old_slides):
    """A slide from an Instagram link, or None (the reason goes to the problems list)."""
    found = link_in(path)
    if not found:
        problems.append(f"{label}: no Instagram address inside, skipped")
        return None
    code, url = found
    sid = f"{key}-{hashlib.sha1((VERSION + code + json.dumps(o, sort_keys=True)).encode()).hexdigest()[:10]}"
    base = os.path.join(OUT, sid)
    prev = next((s for s in old_slides if s["id"] == sid), None)
    if prev and os.path.exists(base + ".webp") and (not prev.get("clip") or os.path.exists(base + ".mp4")):
        return {**{k: v for k, v in prev.items() if k != "cap"}, "_ready": True}
    post = ig_post(code)
    if not post:
        problems.append(f"{label}: not a post of @kolotband (Instagram lets us take only our own), put the file itself in the folder")
        return None
    if post["media_type"] == "CAROUSEL_ALBUM":
        post = (post.get("children", {}).get("data") or [post])[0]
    video = post.get("media_url") if post["media_type"] == "VIDEO" else None
    still = post.get("thumbnail_url") if post["media_type"] == "VIDEO" else post.get("media_url")
    if not video and not still:
        problems.append(f"{label}: Instagram doesn't give us this post's file, put the file itself in the folder")
        return None
    s = {"id": sid, "w": 0, "h": 0, "ig": url, "_ready": False}
    if video:
        s["clip"] = True
    elif post["media_type"] == "VIDEO":
        problems.append(f"{label}: Instagram doesn't give us this reel's video (usually because of the music), so the slide is its cover and opens Instagram. To play it on the page, put the file in the folder")
    if DRY:
        s["sound"] = bool(video) and not o["mute"]
        return s
    with tempfile.TemporaryDirectory() as d:
        src = f"{d}/m.mp4" if video else f"{d}/m.jpg"
        download(video or still, src)
        if video:
            total = duration(src)
            length = clip_range(o, total, label)
            sound = not o["mute"] and has_audio(src)
            s["w"], s["h"] = CLIP_W, TALL_H if is_tall(src) else CLIP_H
            make_clip(src, base, o, length, sound, s["h"])
            s["_len"] = length
            if sound:
                s["sound"] = True
        else:
            make_photo(src, ".jpg", base, o, 0.5625)
            s["w"], s["h"] = Image.open(base + ".webp").size
    return s


def is_tall(src):
    w, h = (int(x) for x in run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", src).strip().split(",")[:2])
    return h / w > 1.6


def make_photo(src, ext, base, o, narrow=0.75):
    with tempfile.TemporaryDirectory() as d:
        if ext == ".heic":
            run("sips", "-s", "format", "jpeg", src, "--out", f"{d}/i.jpg")
            src = f"{d}/i.jpg"
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        a = min(max(im.width / im.height, narrow), 1.33)
        h = min(H, im.height)
        im = ImageOps.fit(im, (round(h * a), h), Image.LANCZOS, centering=(0.5, o["y"]))
        im.save(f"{base}.webp.tmp", "WEBP", quality=80, method=6)  # no EXIF: no location, no device
        os.replace(f"{base}.webp.tmp", f"{base}.webp")


def rate(length):
    """Long videos get a lower ceiling, so they stay light on a phone."""
    k = 1700 if length <= 60 else 1000
    return ["-crf", "27" if length <= 60 else "29", "-maxrate", f"{k}k", "-bufsize", f"{2 * k}k"]


def make_clip(src, base, o, length, sound, height=CLIP_H):
    with tempfile.TemporaryDirectory() as d:
        hdr = "arib" in run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", src)
        vf = (HLG if hdr else "") + (
            f"scale={CLIP_W}:{height}:force_original_aspect_ratio=increase:force_divisible_by=2,"
            f"crop={CLIP_W}:{height}:(iw-{CLIP_W})/2:(ih-{height})*{o['y']},fps=30,format=yuv420p")
        cmd = ["ffmpeg", "-v", "error", "-y", "-ss", str(o["start"]), "-t", str(length), "-i", src, "-map", "0:v:0", "-vf", vf,
               "-c:v", "libx264", "-preset", "slow", *rate(length), "-movflags", "+faststart", "-map_metadata", "-1"]
        cmd += ["-map", "0:a:0", "-af", "loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.2", "-c:a", "aac", "-b:a", "112k", "-ar", "44100", "-ac", "2"] if sound else ["-an"]
        run(*cmd, f"{d}/c.mp4")
        run("ffmpeg", "-v", "error", "-y", "-ss", f"{length * 0.4:.2f}", "-i", f"{d}/c.mp4", "-frames:v", "1", f"{d}/p.png")
        Image.open(f"{d}/p.png").save(f"{base}.webp", "WEBP", quality=80, method=6)
        with open(f"{d}/c.mp4", "rb") as f, open(f"{base}.mp4.tmp", "wb") as g:
            g.write(f.read())
        os.replace(f"{base}.mp4.tmp", f"{base}.mp4")


def duration(src):
    return float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src))


def has_audio(src):
    return bool(run("ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index", "-of", "csv=p=0", src).strip())


def main():
    if not os.path.isdir(SRC):
        sys.exit(f"Folder not found (is Google Drive running?): {SRC}")
    old = json.load(open(JSON)) if os.path.exists(JSON) else {}
    old_ids = {s["id"] for v in old.values() for s in v}
    fr = json.load(open(FR)) if os.path.exists(FR) else {}
    result, untranslated = {}, []
    if not DRY:
        os.makedirs(OUT, exist_ok=True)

    for folder in sorted(os.listdir(SRC)):
        path = os.path.join(SRC, folder)
        if not os.path.isdir(path) or folder.startswith("."):
            continue
        key = slug(re.sub(r"^\d+\s*", "", folder))
        if key not in CITIES:
            problems.append(f'folder "{folder}": no event with this name on the page, skipped')
            continue
        files = []
        for name in os.listdir(path):
            ext = os.path.splitext(name)[1].lower()
            if name.startswith(".") or name == "Icon\r":
                continue
            if ext in PHOTO | VIDEO | LINK:
                files.append((parse(name), name))
            else:
                problems.append(f"{folder}/{name}: not a photo or a video, skipped")
        files.sort(key=lambda x: (x[0][0], x[1]))
        print(f"\n{folder}")
        slides = []
        for (n, cap, ext, o), name in files:
            src = os.path.join(path, name)
            try:
                clip = ext in VIDEO
                if ext in LINK:
                    s = link_slide(src, dict(o), cap, key, f"{folder}/{name}", old.get(key, []))
                    if not s:
                        continue
                    ready, ln = s.pop("_ready"), s.pop("_len", 0)
                    if any(x["id"] == s["id"] for x in slides):
                        problems.append(f"{folder}/{name}: same link twice, shown once")
                        continue
                    if cap and cap not in fr:
                        untranslated.append(cap)
                    s["cap"] = {"en": cap, "fr": fr.get(cap, cap)}
                    slides.append(s)
                    kind = "insta" + ("+sound" if s.get("sound") else "")
                    print(f"  {'  ' if ready else '＋'} {len(slides):2d}. {kind:<13}{cap}{f'  ({ln:.0f}s)' if ln else ''}")
                    continue
                sid = f"{key}-{file_hash(src, o)}"
                base = os.path.join(OUT, sid)
                if any(s["id"] == sid for s in slides):
                    problems.append(f"{folder}/{name}: same file twice, shown once")
                    continue
                length = sound = None
                if clip:
                    length = clip_range(o, duration(src), f"{folder}/{name}")
                    sound = not o["mute"] and has_audio(src)
                ready = os.path.exists(base + ".webp") and (not clip or os.path.exists(base + ".mp4"))
                if not ready and not DRY:
                    make_clip(src, base, o, length, sound) if clip else make_photo(src, ext, base, o)
                w, h = (CLIP_W, CLIP_H) if clip else Image.open(base + ".webp").size if os.path.exists(base + ".webp") else (0, 0)
                if cap and cap not in fr:
                    untranslated.append(cap)
                s = {"id": sid, "w": w, "h": h, "cap": {"en": cap, "fr": fr.get(cap, cap)}}
                if clip:
                    s["clip"] = True
                    if sound:
                        s["sound"] = True
                slides.append(s)
                kind = ("clip+sound" if sound else "clip") if clip else "photo"
                print(f"  {'  ' if ready else '＋'} {len(slides):2d}. {kind:<12} {cap}{f'  ({length:.0f}s)' if clip else ''}")
            except (subprocess.CalledProcessError, OSError, ValueError) as e:
                err = getattr(e, "stderr", "") or str(e)
                problems.append(f"{folder}/{name}: could not be processed ({err.strip().splitlines()[-1] if err.strip() else e})")
        result[key] = slides
        if not slides:
            problems.append(f'folder "{folder}" is empty: the event will show without pictures')

    for key in CITIES:
        if key not in result:
            # a missing folder is more likely a Drive hiccup than a decision: keep what the page has now
            problems.append(f'no folder for "{key}": kept as it was')
            result[key] = old.get(key, [])

    new_ids = {s["id"] for v in result.values() for s in v}
    gone = sorted(old_ids - new_ids)
    print(f"\n{len(new_ids)} on the page, {len(new_ids - old_ids)} new, {len(gone)} removed")
    if not DRY:
        json.dump({k: result[k] for k in CITIES}, open(JSON, "w"), ensure_ascii=False, indent=2)
        open(JSON, "a").write("\n")
        # only files this script made, and only those that left the page
        for f in os.listdir(OUT):
            stem = f.split(".")[0]
            if re.fullmatch(r"(%s)-[0-9a-f]{10}" % "|".join(CITIES), stem) and stem not in new_ids:
                os.remove(os.path.join(OUT, f))
    if untranslated:
        print("\nNo French caption yet (add to content/worldwide-captions-fr.json, then run again):")
        for c in dict.fromkeys(untranslated):
            print("  ·", c)
    if problems:
        print("\nPlease check:")
        for p in problems:
            print("  !", p)


main()
