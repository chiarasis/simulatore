# The Clouded Issue — sito

## Avvio
Serve Node.js. Dal Terminale, nella radice del repository:

```bash
node site/server.js
```

Apri **http://localhost:8080** → modello 3D. Il bottone **"Apri il pannello di controllo"** apre il pannello in una finestra separata.
Il pannello può girare anche su iPad (stessa rete Wi-Fi): l'indirizzo viene stampato nel Terminale all'avvio (`http://<ip>:8080/panel.html`).

> Aprire `index.html` con doppio clic non funziona: il modello e le texture vanno caricati tramite server.

## Struttura
| File | Cosa contiene |
|---|---|
| `assets/model/lacchiarella.obj` | Il modello: da qui vengono sia il 3D sia **tutti gli effetti** (non ci sono più immagini PNG) |
| `assets/traffic.json` | Strade verso il data center, percorse dai pallini della comunità |
| `index.html`, `js/display.js` | Visualizzazione 3D (colori degli oggetti in `OBJECT_COLORS`) |
| `panel.html`, `css/panel.css`, `js/panel.js` | Pannello: schermate 1–7 + schermata finale |
| `js/content.js` | **Testi del pannello**: nome, domanda e scenari di ogni ambito, inquadratura della mini-mappa |
| `js/mappa.js` | Lettura dell'OBJ (modello 3D + pianta vista dall'alto) |
| `js/lavoro.js`, `js/prepara.js` | Il lavoro pesante (lettura dell'OBJ e disegno degli effetti) gira in parallelo, così l'interfaccia non si blocca |
| `js/modello3d.js` | Costruzione del modello 3D |
| `js/disegno.js` | **Disegno degli effetti** dalla pianta: colori in `PALETTE`, nuove linee elettriche in `NEW_LINES` |
| `js/effects.js` | Shader: calore (retino che segue lo slider), rumore (ondate), emissioni (nuvole di quadratini), valore delle case (rombi), tralicci (corrente che scorre e blackout) |
| `js/comunita.js` | **Movimento della comunità**: pallini blu (a casa, a passeggio, in coda, in protesta, in partenza); quote e punte per scenario in `COMUNITA` |
| `js/entita.js` | **Posti di lavoro** (contorno blu, si muovono nel data center e se ne vanno) e **flora e fauna** (verdi: piante ferme, animali che si muovono, se ne vanno o muoiono) |
| `js/puntini.js` | Forma comune dei pallini (cerchio → stella a punte corte, pieno o con contorno) |

## Oggetti dell'OBJ usati dagli effetti
- `calore_2`, `calore_3`, `calore_4` / `rumore2`, `rumore3`, `rumore4`: aree di calore e rumore per gli scenari 2, 3, 4 (nel 3D sono nascoste).
- `DATACENTER`: punto da cui partono tutte le animazioni.
- `ABITAZIONI` (+ `SCUOLE`): case, bollette, valore delle case, contorno del centro abitato.
- `TRALICCI_ELETTRICITA`, `RETI_ELETTRICHE`: tralicci (la fila fitta vicino al data center è lo scenario 1).
- `CAMPI`, `PARCHI`, `CASCINE`: suolo, animali e piante, pozzi.

Se modifichi l'OBJ in Blender (mantenendo questi nomi), gli effetti si ridisegnano da soli al caricamento.

## Come funzionano gli effetti
Ogni elemento sa in quale scenario compare (o scompare, o cambia colore) e quanto è lontano dal data center.
Gli effetti seguono la posizione continua dello slider. Il testo a destra mostra lo scenario più vicino, passando al successivo a metà strada tra i due valori di riferimento. Quando si attiva un ambito, i suoi effetti compaiono gradualmente.

Per controllare gli effetti dall'alto: **http://localhost:8080/#alto**
