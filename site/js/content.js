//  TESTI DEL PANNELLO
//  Ogni ambito ha 4 scenari, associati ai valori 0, 1, 2 e 3 dello slider.
//  question: compare sotto il nome dell'ambito, sopra lo slider.
//  effects: ordine degli effetti (= ordine dei punti di ogni scenario).

export const ORDER = ['salute', 'economia', 'energia', 'ambiente']; // ordine degli slider nel pannello

export const CATEGORIES = {
  salute: {
    label: 'Salute e vivibilità',
    question: "Come cambierà la qualità della vita degli abitanti?",
    effects: ['Rumore', 'Calore', 'Aria'],
    scenarios: [
      { title: "L'impatto sarà simile a quello di un comune stabilimento industriale.",
        bullets: ["Rumore non percepibile nel centro abitato", "Calore disperso senza effetti sul paese", "Qualità dell'aria invariata"] },
      { title: "Si verificheranno disagi lievi e occasionali.",
        bullets: ["Ronzio percepibile in modo occasionale", "Aumento di temperatura estivo nei pressi del sito", "Occasionali odori di combustione nell'aria"] },
      { title: "Il disagio diventerà parte della vita quotidiana.",
        bullets: ["Ronzio di fondo lieve ma costante", "Estati più calde su tutto il territorio comunale", "Peggioramento quotidiano della qualità dell'aria"] },
      { title: "Il benessere di tutti gli abitanti verrà compromesso.",
        bullets: ["Rumore continuo che disturba il sonno", "Temperature estive difficilmente sopportabili", "Emissioni nocive, soprattutto per bambini e anziani"] },
    ],
  },
  ambiente: {
    label: 'Ambiente',
    question: "Come cambierà l'ecosistema dei terreni circostanti?",
    effects: ['Suolo', 'Animali e piante', 'Acqua sotto terra'],
    scenarios: [
      { title: "Le compensazioni aumenteranno le aree verdi del territorio.",
        bullets: ["Nuove aree verdi a compensazione del suolo consumato", "Nuovi habitat per flora e fauna", "Falda acquifera preservata"] },
      { title: "L'impatto resterà circoscritto all'area del sito.",
        bullets: ["Consumo di suolo limitato all'area di progetto", "Lieve allontanamento della fauna", "Contaminazione della falda circoscritta al sito"] },
      { title: "Lo stress ecologico comprometterà agricoltura e biodiversità.",
        bullets: ["Cementificazione estesa ai terreni vicini", "Riduzione di flora e fauna nei campi limitrofi", "Contaminazione della falda estesa ai terreni agricoli"] },
      { title: "L'inquinamento causerà danni irreversibili a tutto il territorio comunale.",
        bullets: ["Perdita di fertilità dei terreni comunali", "Scomparsa di flora e fauna dal territorio", "Falda e pozzi contaminati"] },
    ],
  },
  economia: {
    label: 'Economia e comunità',
    question: "Come cambierà l'economia locale?",
    effects: ['Lavoro', 'Movimento della comunità', 'Valore delle case'],
    scenarios: [
      { title: "Il data center sarà un'occasione di crescita per il Comune.",
        bullets: ["Nuovi posti di lavoro per i residenti", "Consenso diffuso e arrivo di nuovi residenti", "Aumento del valore degli immobili"] },
      { title: "I vantaggi per i cittadini saranno reali ma temporanei.",
        bullets: ["Occupazione limitata e non stabile", "Malcontento contenuto e popolazione stabile", "Valore degli immobili invariato"] },
      { title: "I benefici economici non compenseranno i costi per il territorio.",
        bullets: ["Scarsa occupazione per i residenti", "Proteste ricorrenti e primi trasferimenti", "Svalutazione degli immobili vicini al sito"] },
      { title: "Il territorio perderà valore economico e attrattività.",
        bullets: ["Perdita di posti di lavoro sul territorio", "Proteste diffuse e abbandono del paese", "Immobili svalutati e difficili da vendere"] },
    ],
  },
  energia: {
    label: 'Energia e servizi',
    question: "Come cambierà la fornitura di energia alle case?",
    effects: ['Corrente in casa', 'Bollette', 'Tralicci'],
    scenarios: [
      { title: "I nuovi impianti renderanno più efficiente anche la rete locale.",
        bullets: ["Fornitura elettrica più stabile", "Riduzione dei costi in bolletta", "Potenziamento della rete su tutto il territorio comunale"] },
      { title: "Il data center avrà una linea dedicata e per le case non cambierà nulla.",
        bullets: ["Nessuna interruzione di corrente in paese", "Costi in bolletta invariati", "Nuovi tralicci soddisfano solo la richiesta energetica del data center"] },
      { title: "I costi delle nuove infrastrutture ricadranno sulle famiglie.",
        bullets: ["Occasionali cali di corrente", "Lieve aumento dei costi in bolletta", "Nuovi tralicci anche nei terreni agricoli"] },
      { title: "La rete elettrica non reggerà la nuova domanda.",
        bullets: ["Frequenti interruzioni di corrente in tutto il paese", "Costi in bolletta in costante aumento", "Sovraccarico della rete"] },
    ],
  },
};

// Inquadratura della mini-mappa per ciascun ambito (coordinate 0–1 sulla tavola)
export const MINIMAP_VIEW = {
  salute:   { cx: 0.47, cy: 0.40, w: 0.95 },
  economia: { cx: 0.55, cy: 0.55, w: 0.90 },
  energia:  { cx: 0.52, cy: 0.52, w: 0.96 },
  ambiente: { cx: 0.62, cy: 0.42, w: 0.76 },
};

export const SETTINGS = {
  maxLevel: 3,           // estremo superiore dello slider
};
