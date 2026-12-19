#!/usr/bin/env python3
"""Scarica da Wikimedia Commons le immagini dei dipinti in pubblico dominio
e le salva nel repository, in due misure:

  images/full/<id>.jpg    lato lungo massimo 1200 px (scheda dell'opera)
  images/thumb/<id>.jpg   lato lungo massimo 480 px  (card e linea del tempo)

Scarica solo le immagini che mancano. Scrive anche data/credits.json e
images/CREDITS.md con file di origine e licenza di ogni immagine.

Richiede Pillow (pip install pillow). Di solito gira da GitHub Actions
(.github/workflows/images.yml), ma si può lanciare anche in locale:

  python3 scripts/download_images.py
  python3 scripts/build_data.py
"""
import csv
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_data import DATA, ROOT, is_public_domain, slug  # noqa: E402

UA = "ArtExplorer/0.1 (https://github.com/blb95/art_explorer)"
FULL, THUMB = 1200, 480
OUT_FULL, OUT_THUMB = ROOT / "images" / "full", ROOT / "images" / "thumb"


def get(url, tries=5):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(5 * (i + 1))
                continue
            raise
    return None


def save(img, size, path):
    im = img.copy()
    im.thumbnail((size, size), Image.LANCZOS)
    im.save(path, "JPEG", quality=84, optimize=True, progressive=True)


def plain(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


def credits_for(files):
    """Licenza e autore della foto, dall'API di Commons (50 file per richiesta)."""
    out = {}
    names = list(files)
    for i in range(0, len(names), 50):
        chunk = names[i:i + 50]
        params = {"action": "query", "format": "json", "formatversion": "2", "prop": "imageinfo",
                  "iiprop": "extmetadata", "iiextmetadatafilter": "LicenseShortName|Artist|Credit",
                  "titles": "|".join("File:" + n for n in chunk)}
        q = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)))["query"]
        norm = {m["to"]: m["from"] for m in q.get("normalized", [])}
        for p in q["pages"]:
            meta = (p.get("imageinfo") or [{}])[0].get("extmetadata", {})
            name = norm.get(p["title"], p["title"])[5:]
            out[name] = {"licenza": plain(meta.get("LicenseShortName", {}).get("value")) or "Pubblico dominio",
                         "autoreFoto": plain(meta.get("Artist", {}).get("value"))[:160]}
        time.sleep(1)
    return out


def main():
    OUT_FULL.mkdir(parents=True, exist_ok=True)
    OUT_THUMB.mkdir(parents=True, exist_ok=True)
    artists = json.loads((DATA / "artists.json").read_text(encoding="utf-8"))
    images = json.loads((DATA / "images.json").read_text(encoding="utf-8"))
    rows = list(csv.DictReader(open(DATA / "artworks.csv", encoding="utf-8"), delimiter=";"))

    todo, wanted = [], {}
    for r in rows:
        info = images.get(r["wiki_en"] or "it:" + r["titolo"], {})
        if not info.get("file") or not is_public_domain(artists.get(r["artista"])):
            continue
        wid = slug(f"{r['titolo']}-{r['artista']}")
        wanted[wid] = info["file"]
        if not (OUT_FULL / f"{wid}.jpg").exists() or not (OUT_THUMB / f"{wid}.jpg").exists():
            todo.append((wid, info["file"]))

    print(f"{len(wanted)} opere con immagine, {len(todo)} da scaricare")
    failed = []
    for n, (wid, name) in enumerate(todo, 1):
        url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{urllib.parse.quote(name)}?width={FULL}"
        try:
            img = Image.open(io.BytesIO(get(url)))
            img = img.convert("RGB")
            save(img, FULL, OUT_FULL / f"{wid}.jpg")
            save(img, THUMB, OUT_THUMB / f"{wid}.jpg")
            print(f"  [{n}/{len(todo)}] {wid}")
        except Exception as e:  # una sola immagine non deve fermare tutto
            failed.append(wid)
            print(f"  [{n}/{len(todo)}] ERRORE {wid}: {e}")
        time.sleep(0.7)

    # crediti (solo per i file nuovi o mancanti)
    cpath = DATA / "credits.json"
    credits = json.loads(cpath.read_text(encoding="utf-8")) if cpath.exists() else {}
    missing = {f for w, f in wanted.items() if w not in credits or credits[w].get("file") != f}
    meta = credits_for(missing) if missing else {}
    for wid, f in wanted.items():
        if f in meta:
            credits[wid] = {"file": f, "url": "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(f), **meta[f]}
    credits = {k: credits[k] for k in sorted(credits) if k in wanted}
    cpath.write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")

    lines = ["# Crediti delle immagini", "",
             "Tutte le immagini vengono da [Wikimedia Commons](https://commons.wikimedia.org) e riproducono opere in pubblico dominio.",
             "Questo file è generato da `scripts/download_images.py`.", "",
             "| Opera (id) | File su Commons | Licenza |", "|---|---|---|"]
    for wid, c in credits.items():
        lines.append(f"| {wid} | [{c['file'].replace('|', '/')}]({c['url']}) | {c['licenza']} |")
    (ROOT / "images" / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    if failed:
        print("Non scaricate:", ", ".join(failed))


if __name__ == "__main__":
    main()
