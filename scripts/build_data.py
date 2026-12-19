#!/usr/bin/env python3
"""Unisce i file in data/ e genera data/data.js, l'unico file letto dalla pagina.

Fonti:
  data/artworks.csv   le opere (una riga per dipinto, separatore ;)
  data/movements.json periodi e movimenti, con colori e influenze
  data/artists.json   anni di nascita/morte e nazionalità degli artisti
  data/images.json    nome del file su Wikimedia Commons e titolo su it.wikipedia
                      (generato/aggiornato da scripts/fetch_images.py)

Le immagini scaricate in images/ (scripts/download_images.py) hanno la precedenza
su quelle caricate al volo da Wikimedia Commons.

Uso:  python3 scripts/build_data.py
"""
import csv
import datetime
import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
YEAR = datetime.date.today().year
THUMB_WIDTH = 480


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def is_public_domain(artist):
    """In UE un'opera entra nel pubblico dominio il 1° gennaio dopo 70 anni
    dalla morte dell'autore. Gli artisti viventi o morti da meno di 70 anni
    non mostrano l'immagine, solo la scheda con il link."""
    if artist is None or artist.get("nascita") is None:  # anonimi
        return True
    morte = artist.get("morte")
    return morte is not None and morte + 70 < YEAR


def commons_url(filename, width=THUMB_WIDTH):
    return f"https://commons.wikimedia.org/wiki/Special:FilePath/{quote(filename)}?width={width}"


def image_urls(wid, filename):
    """Immagini scaricate nel repo (images/) se ci sono, altrimenti Commons."""
    thumb, full = ROOT / "images" / "thumb" / f"{wid}.jpg", ROOT / "images" / "full" / f"{wid}.jpg"
    if thumb.exists() and full.exists():
        return f"images/thumb/{wid}.jpg", f"images/full/{wid}.jpg"
    return commons_url(filename), commons_url(filename, 1200)


def main():
    mv = json.loads((DATA / "movements.json").read_text(encoding="utf-8"))
    artists = json.loads((DATA / "artists.json").read_text(encoding="utf-8"))
    images = json.loads((DATA / "images.json").read_text(encoding="utf-8"))
    movement_ids = {m["id"] for m in mv["movements"]}

    works, seen = [], set()
    with open(DATA / "artworks.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter=";"):
            if r["movimento"] not in movement_ids:
                raise SystemExit(f"Movimento sconosciuto: {r['movimento']} ({r['titolo']})")
            if r["artista"] not in artists:
                raise SystemExit(f"Artista mancante in artists.json: {r['artista']}")
            key = r["wiki_en"] or "it:" + r["titolo"]
            info = images.get(key, {})
            art = artists[r["artista"]]
            wid = slug(f"{r['titolo']}-{r['artista']}")
            if wid in seen:
                raise SystemExit(f"Opera duplicata: {wid}")
            seen.add(wid)

            pd = is_public_domain(art)
            img = info.get("file") if pd else None
            src, src_big = image_urls(wid, img) if img else (None, None)
            if info and r["wiki_en"]:
                link = "https://en.wikipedia.org/wiki/" + quote(r["wiki_en"].replace(" ", "_"))
            elif info.get("it"):
                link = None
            else:
                link = "https://it.wikipedia.org/w/index.php?search=" + quote(f"{r['titolo']} {r['artista']}")
            link_it = ("https://it.wikipedia.org/wiki/" + quote(info["it"].replace(" ", "_"))) if info.get("it") else None

            works.append({
                "id": wid,
                "titolo": r["titolo"],
                "artista": r["artista"],
                "anno": int(r["anno"]),
                "data": r["data"],
                "movimento": r["movimento"],
                "museo": r["museo"],
                "citta": r["citta"],
                "img": src,
                "imgGrande": src_big,
                "commons": ("https://commons.wikimedia.org/wiki/File:" + quote(img)) if img else None,
                "protetta": not pd,
                "wiki": link_it or link,
                "wikiEn": link,
            })

    works.sort(key=lambda w: (w["anno"], w["titolo"]))
    out = {
        "generato": datetime.date.today().isoformat(),
        "periods": mv["periods"],
        "movements": mv["movements"],
        "artists": artists,
        "artworks": works,
    }
    js = "// File generato da scripts/build_data.py: non modificarlo a mano.\nwindow.ATLANTE = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n"
    (DATA / "data.js").write_text(js, encoding="utf-8")
    con = sum(1 for w in works if w["img"])
    print(f"{len(works)} opere, {con} con immagine, {len(mv['movements'])} movimenti -> data/data.js")


if __name__ == "__main__":
    main()
