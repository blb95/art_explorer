# 🎨 Art Explorer — Atlante della pittura

Una mappa interattiva della storia della pittura occidentale, dal Gotico alla Pop Art.
Ogni dipinto è collocato nel suo **periodo**, nel suo **movimento artistico** e nell'anno in cui è stato realizzato; i movimenti sono collegati tra loro dalle **influenze**. Il risultato è una piccola ontologia della storia dell'arte, da esplorare a colpo d'occhio.

**Versione attuale:** 185 dipinti · 30 movimenti · 114 artisti · dal 1260 al 1967

> 🌐 Sito: https://blb95.github.io/art_explorer/ (dopo aver attivato GitHub Pages, vedi sotto)

---

## Cosa si può fare

| Vista | Descrizione |
|---|---|
| 🌊 **Fiume del tempo** | Linea del tempo orizzontale: ogni movimento è una fascia colorata e i suoi dipinti compaiono come miniature nell'anno in cui sono stati fatti. Zoom da 3 a 18 px per anno e salti rapidi tra Medioevo, Rinascimento, Seicento e Settecento, Ottocento e Novecento. |
| 🖼️ **Galleria** | Tutte le opere in card, con ricerca libera (titolo, artista, museo, città) e filtri per periodo, movimento e artista. |
| 🕸️ **Influenze** | Grafo dei movimenti nel tempo: le frecce vanno da chi influenza a chi è influenzato. Passando sopra un movimento si evidenziano i suoi legami. |
| ❓ **Quiz** | Indovina il **movimento**, l'**artista** o il **secolo** di un dipinto, con punteggio e serie di risposte giuste. |

Cliccando un dipinto si apre la sua **scheda**: immagine grande, autore (anni di vita e nazionalità), data, movimento, periodo, museo e città, link a Wikipedia e a Wikimedia Commons, altre opere dello stesso artista e dello stesso movimento.

Cliccando un movimento si apre la **scheda del movimento**: descrizione, anni, da quali movimenti nasce, a quali porta, artisti e opere.

Ogni movimento ha il suo colore, uguale in tutte le viste, così ci si orienta subito. La pagina segue il tema chiaro o scuro del dispositivo e funziona anche da telefono.

## Avviarlo in locale

Non serve installare niente: è una pagina statica (HTML, CSS e JavaScript, senza framework né build).

```bash
git clone https://github.com/blb95/art_explorer.git
cd art_explorer
# doppio clic su index.html, oppure:
python3 -m http.server 8000   # poi apri http://localhost:8000
```

## Il modello dei dati

```mermaid
graph LR
  P[Periodo] -->|contiene| M[Movimento]
  M -->|influenza| M
  O[Opera] -->|appartiene a| M
  O -->|dipinta da| A[Artista]
  O -->|conservata in| L[Museo e città]
```

| File | Contenuto |
|---|---|
| `data/artworks.csv` | Le opere, una riga per dipinto (separatore `;`): titolo, voce di Wikipedia, artista, anno, data, movimento, museo, città |
| `data/movements.json` | I 5 periodi e i 30 movimenti, con anni, colore, descrizione e movimenti da cui derivano |
| `data/artists.json` | Anno di nascita, di morte e nazionalità di ogni artista |
| `data/images.json` | Nome del file su Wikimedia Commons e titolo della voce su it.wikipedia |
| `data/credits.json` | Origine e licenza di ogni immagine scaricata |
| `data/data.js` | **Generato**: unisce tutto, ed è l'unico file letto dalla pagina |

## Struttura del repository

```
index.html                      la pagina
css/style.css                   stile (tema chiaro e scuro)
js/app.js                       logica delle quattro viste, delle schede e del quiz
data/                           dati (vedi sopra)
images/thumb/                   miniature, lato lungo 480 px
images/full/                    immagini per la scheda, lato lungo 1200 px
images/CREDITS.md               crediti di ogni immagine
scripts/fetch_images.py         trova su Wikipedia l'immagine e la voce italiana delle opere nuove
scripts/download_images.py      scarica le immagini da Commons e le converte in JPEG
scripts/build_data.py           rigenera data/data.js
.github/workflows/images.yml    GitHub Action che fa tutto questo da sola
```

## Aggiungere un dipinto

1. Aggiungi una riga a `data/artworks.csv`:
   ```
   titolo;wiki_en;artista;anno;data;movimento;museo;citta
   Il bacio;The Kiss (Klimt);Gustav Klimt;1908;1907–1908;secessione;Belvedere;Vienna
   ```
   - `wiki_en`: titolo della voce su en.wikipedia. Se la voce esiste solo in italiano lascialo vuoto e verrà cercato il `titolo` su it.wikipedia.
   - `anno`: numero usato per la linea del tempo. `data`: testo mostrato (es. `1503–1519`, `1665 circa`).
   - `movimento`: uno degli `id` di `data/movements.json`.
2. Se l'artista è nuovo, aggiungilo a `data/artists.json`.
3. Trova l'immagine e aggiorna i dati:
   ```bash
   python3 scripts/fetch_images.py    # aggiorna data/images.json
   ```
4. Fai commit e push: la **GitHub Action** scarica l'immagine, rigenera `data/data.js` e fa commit da sola.
   In alternativa, in locale: `pip install pillow && python3 scripts/download_images.py && python3 scripts/build_data.py`.

## Immagini e diritto d'autore

- Le immagini vengono da **Wikimedia Commons** e sono salvate nel repository (`images/`), così il sito non dipende da servizi esterni. I crediti di ognuna sono in [`images/CREDITS.md`](images/CREDITS.md).
- Si scaricano **solo le opere di artisti morti da più di 70 anni** (regola dell'Unione Europea). Per gli altri (Picasso, Dalí, Magritte, de Chirico, Hopper, Warhol, Pollock…) la card resta senza immagine, con il link alla voce di Wikipedia.
- La regola dipende dall'anno corrente: ogni 1° gennaio, rilanciando l'Action, si aggiungono le opere degli artisti entrati nel pubblico dominio.
- Se un'immagine non si carica, la card mostra un riquadro nel colore del movimento.

## Pubblicare con GitHub Pages

Settings → Pages → *Build and deployment* → Source: **Deploy from a branch** → Branch: `main`, cartella `/ (root)` → Save.
Dopo un paio di minuti il sito è online su `https://blb95.github.io/art_explorer/`.

## Roadmap

- [ ] Più opere (obiettivo 400–500) e movimenti mancanti: Caravaggismo, Nabis, Der Blaue Reiter, Bauhaus, Arte informale, Minimalismo
- [ ] Nuovi giochi: metti le opere in ordine cronologico, abbina opera e museo, quiz a tempo
- [ ] Mappa geografica dei musei in cui si trovano le opere
- [ ] Versione in inglese con selettore della lingua
- [ ] Percorsi guidati (es. "La luce, da Caravaggio a Monet")
- [ ] Generare l'elenco delle opere da Wikidata (SPARQL), con un filtro di notorietà

## Licenza

Codice sotto licenza [MIT](LICENSE). Le immagini sono riproduzioni di opere in pubblico dominio da Wikimedia Commons (vedi [crediti](images/CREDITS.md)). Le descrizioni dei movimenti sono testi originali.
