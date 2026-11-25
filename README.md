# The Clouded Issue

Simulatore 3D di Lacchiarella con pannello di controllo interattivo.

## Pubblicazione su GitHub Pages

1. In [Settings → Pages](https://github.com/chiarasis/simulatore/settings/pages), scegli **GitHub Actions** come sorgente.
2. Con GitHub Desktop o Git, fai commit dei file del sito e della configurazione, poi esegui il push su `main`. Ogni push su `main` avvia la pubblicazione. Puoi anche avviare **Pubblica su GitHub Pages** dalla scheda **Actions**.
3. Al termine del workflow, apri [chiarasis.github.io/simulatore](https://chiarasis.github.io/simulatore/).

Sul sito pubblico, usa **Apri il pannello di controllo** per sincronizzare pannello e vista 3D in due finestre dello stesso browser. La versione pubblica usa font di sistema. Per sincronizzare dispositivi sulla stessa rete, avvia il server locale.

## Avvio locale

Esegui dalla radice del repository:

```sh
node site/server.js
```

Apri [localhost:8080](http://localhost:8080/). Il terminale mostra anche l'indirizzo del pannello per gli altri dispositivi collegati alla stessa rete.

Per generare una copia del sito statico, esegui `bash scripts/build-pages.sh _site` con una cartella di destinazione nuova.
