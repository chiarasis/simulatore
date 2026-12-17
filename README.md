# The Clouded Issue

Simulatore 3D di Lacchiarella con pannello di controllo interattivo.

## Pubblicazione su GitHub Pages

1. In [Settings → Pages](https://github.com/chiarasis/simulatore/settings/pages), scegli **GitHub Actions** come sorgente.
2. Con GitHub Desktop o Git, fai commit dei file del sito e della configurazione, poi esegui il push su `main`. Ogni push su `main` avvia la pubblicazione. Puoi anche avviare **Pubblica su GitHub Pages** dalla scheda **Actions**.
3. Al termine del workflow, apri [chiarasis.github.io/simulatore](https://chiarasis.github.io/simulatore/).

Sul sito pubblico, usa **Apri il pannello di controllo** per sincronizzare pannello e vista 3D in due finestre dello stesso browser. La versione pubblica usa font di sistema. Per sincronizzare dispositivi sulla stessa rete, avvia il server locale.

Se `actions/configure-pages` fallisce con `Get Pages site failed` o `Not Found`, verifica che in **Settings → Pages → Build and deployment → Source** sia selezionato **GitHub Actions**. Per modificare la sorgente servono i permessi di amministratore o maintainer. Dopo aver salvato, puoi riavviare l'ultima esecuzione con **Re-run all jobs** dalla scheda **Actions**. [Documentazione GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Avvio locale

Esegui dalla radice del repository:

```sh
node site/server.js
```

Apri [localhost:8080](http://localhost:8080/). Il terminale mostra anche l'indirizzo del pannello per gli altri dispositivi collegati alla stessa rete.

Per generare una copia del sito statico, esegui `bash scripts/build-pages.sh _site` con una cartella di destinazione nuova.

## Calibrazione della proiezione

Apri **Proietta mappa** e premi **F** per passare a schermo intero prima di calibrare. Premi **C** per mostrare i quattro punti, trascinali sui quattro angoli della mappa fisica e premi di nuovo **C** per tornare alla proiezione. Puoi regolare un punto selezionandolo e usando le frecce. Con **Maiusc** lo spostamento è di dieci pixel.

Il browser salva le posizioni su quel dispositivo. **Ripristina angoli** riporta la proiezione al quadrato centrato. La maschera opzionale oscura l'esterno del contorno disponibile nel modello. Con l'OBJ attuale si usa il centro abitato.

## Proiezioni su più computer con audio automatico

Avvia `node site/server.js` sul computer principale e usa lo stesso indirizzo inoltrato per tutte le proiezioni. Il server assegna a turno l'audio ai video anche quando le finestre si trovano su computer diversi.

Prima dell'allestimento, apri l'indirizzo inoltrato in Safari su ciascun Mac. Vai in **Safari → Impostazioni → Siti web → Riproduzione automatica** e imposta **Sempre** per il dominio del tunnel. Questa impostazione si applica al sito, quindi vale anche per le sue finestre di proiezione. [Istruzioni Apple](https://support.apple.com/it-it/guide/safari/ibrwe2159f50/mac)

Usa un valore diverso di `effetto` su ogni schermo, da `0` a `2`. Per esempio, apri in Safari `https://INDIRIZZO-TUNNEL/index.html?proiezione=salute&effetto=0` per il primo schermo.
