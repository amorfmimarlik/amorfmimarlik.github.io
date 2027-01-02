#!/usr/bin/env python3
"""Amorf sitesi icin Instagram akisini gunceller.

IG_TOKEN (sistem kullanicisi erisim anahtari) ile Amorf'un Instagram
isletme hesabindaki son paylasimlari ceker, kapak gorsellerini ig/
klasorune indirir ve ig/feed.json dosyasini yazar. Site bu JSON'u okur.
"""
import io
import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

GRAPH = "https://graph.facebook.com"
LIMIT = 8
OUT = Path("ig")
MAX_W = 720      # kapak en fazla bu genislikte
MAX_KB = 150     # ve bu boyutta


def get(path, **params):
    params["access_token"] = os.environ["IG_TOKEN"]
    url = f"{GRAPH}/{path}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def kucult(data):
    """Kapak gorselini site icin kucultur (en fazla MAX_W piksel, MAX_KB KB)."""
    im = Image.open(io.BytesIO(data)).convert("RGB")
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    for q in (82, 75, 68, 60, 50):
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
        if buf.tell() <= MAX_KB * 1024:
            break
    return buf.getvalue()


def find_ig_user():
    pages = get("me/accounts", fields="name,instagram_business_account")
    for p in pages.get("data", []):
        ig = p.get("instagram_business_account")
        if ig:
            return ig["id"]
    sys.exit("Instagram isletme hesabi bulunamadi (me/accounts bos).")


def main():
    if not os.environ.get("IG_TOKEN"):
        sys.exit("IG_TOKEN tanimli degil.")
    ig_id = find_ig_user()
    profile = get(ig_id, fields="username")
    media = get(
        f"{ig_id}/media",
        fields="id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp",
        limit=str(LIMIT),
    ).get("data", [])

    OUT.mkdir(exist_ok=True)
    keep = set()
    items = []
    for m in media:
        img_url = m.get("thumbnail_url") or m.get("media_url")
        if not img_url:
            continue
        name = f"{m['id']}.jpg"
        dest = OUT / name
        if not dest.exists():
            req = urllib.request.Request(img_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                dest.write_bytes(kucult(r.read()))
        keep.add(name)
        caption = (m.get("caption") or "").strip()
        first_line = caption.split("\n")[0][:140]
        items.append({
            "id": m["id"],
            "image": f"ig/{name}",
            "link": m.get("permalink"),
            "video": m.get("media_type") == "VIDEO",
            "reel": m.get("media_product_type") == "REELS",
            "date": (m.get("timestamp") or "")[:10],
            "text": first_line,
        })

    for f in OUT.glob("*.jpg"):
        if f.name not in keep:
            f.unlink()

    feed = {"username": profile.get("username"), "items": items}
    (OUT / "feed.json").write_text(json.dumps(feed, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(items)} paylasim yazildi.")


if __name__ == "__main__":
    main()
