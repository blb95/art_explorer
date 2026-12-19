#!/usr/bin/env python3
"""Cerca su Wikipedia l'immagine (Wikimedia Commons) e il titolo italiano
delle opere di data/artworks.csv che non sono ancora in data/images.json.

Usa l'API di Wikipedia (prop=pageimages restituisce solo immagini libere).
Per le righe con wiki_en vuoto cerca su it.wikipedia usando il titolo italiano.

Uso:  python3 scripts/fetch_images.py        # solo le opere nuove
      python3 scripts/fetch_images.py --all  # ricontrolla tutto
Poi:  python3 scripts/build_data.py
"""
import csv
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
UA = "AtlanteDellaPittura/0.1 (progetto open source su GitHub)"


def api(lang, titles, extra):
    params = {"action": "query", "format": "json", "formatversion": "2", "redirects": "1",
              "prop": "pageimages", "piprop": "name", "titles": "|".join(titles), **extra}
    url = f"https://{lang}.wikipedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["query"]


def resolve(q, title):
    for kind in ("normalized", "redirects"):
        for m in q.get(kind, []):
            if m["from"] == title:
                title = m["to"]
    return title


def main():
    path = DATA / "images.json"
    images = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    rows = list(csv.DictReader(open(DATA / "artworks.csv", encoding="utf-8"), delimiter=";"))
    redo = "--all" in sys.argv
    en = [r["wiki_en"] for r in rows if r["wiki_en"] and (redo or r["wiki_en"] not in images)]
    it = [r["titolo"] for r in rows if not r["wiki_en"] and (redo or "it:" + r["titolo"] not in images)]

    for i in range(0, len(en), 50):
        chunk = en[i:i + 50]
        q = api("en", chunk, {"prop": "pageimages|langlinks", "lllang": "it", "lllimit": "500"})
        pages = {p["title"]: p for p in q["pages"]}
        for t in chunk:
            p = pages.get(resolve(q, t), {})
            if p.get("missing"):
                print("  non trovata su en.wikipedia:", t)
                continue
            ll = p.get("langlinks") or [{}]
            images[t] = {"file": p.get("pageimage"), "it": ll[0].get("title")}
            print("  ok", t, "->", images[t]["file"])

    for i in range(0, len(it), 50):
        chunk = it[i:i + 50]
        q = api("it", chunk, {})
        pages = {p["title"]: p for p in q["pages"]}
        for t in chunk:
            real = resolve(q, t)
            p = pages.get(real, {})
            if p.get("missing"):
                print("  non trovata su it.wikipedia:", t)
                continue
            images["it:" + t] = {"file": p.get("pageimage"), "it": real}
            print("  ok", t, "->", images["it:" + t]["file"])

    path.write_text(json.dumps(images, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"images.json: {len(images)} voci")


if __name__ == "__main__":
    main()
