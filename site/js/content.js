//  TESTI DEL PANNELLO
//  Ogni ambito ha 4 scenari, uno per ciascuna tacca dello slider (0, 1, 2, 3 = scenari 1–4).
//  question: compare sotto il nome dell'ambito, sopra lo slider.
//  effects: ordine degli effetti (= ordine dei punti di ogni scenario).

export const ORDER = ['salute', 'ambiente', 'economia', 'energia']; // ordine degli slider nel pannello

export const CATEGORIES = {
  salute: {
    label: 'Salute e vivibilità',
    question: 'Come si vivrà vicino al data center?',
    effects: ['Rumore', 'Calore', 'Aria'],
    scenarios: [
      { title: 'Come vicino a tutti gli altri stabilimenti industriali',
        bullets: ['Il rumore di fondo resta come oggi', 'Il calore si disperde senza toccare il paese', 'L’aria resta come oggi'] },
      { title: 'Ci sarà qualche fastidio, ma solo ogni tanto',
        bullets: ['Ogni tanto si sentirà un ronzio', 'D’estate farà un po’ più caldo vicino al sito', 'A volte nell’aria si sentirà odore di fumo'] },
      { title: 'Il disagio sarà quotidiano',
        bullets: ['Un leggero rumore di fondo', 'Estati più calde in tutto il paese', 'Un’aria più inquinata ogni giorno'] },
      { title: 'Il benessere e la salute di tutti gli abitanti verranno compromessi',
        bullets: ['Un rumore che non lascia dormire', 'Un caldo difficile da sopportare', 'Fumi pericolosi, soprattutto per bambini e anziani'] },
    ],
  },
  ambiente: {
    label: 'Ambiente',
    question: 'Come impatterà l’ecosistema nei terreni intorno?',
    effects: ['Suolo', 'Animali e piante', 'Acqua sotto terra'],
    scenarios: [
      { title: 'Aumenteranno le aree verdi per compensazione',
        bullets: ['Nuovo verde al posto dei campi persi', 'Nuovi spazi per animali e piante', 'L’acqua sotto terra resta pulita'] },
      { title: 'L’impatto rimarrà contenuto alle aree limitrofe, non intaccherà il centro abitato',
        bullets: ['Il cemento copre solo i campi del sito', 'Gli animali si spostano poco più in là', 'Contaminazione della falda solo vicino al sito'] },
      { title: 'Lo stress ecologico comprometterà l’agricoltura e la fauna',
        bullets: ['Il cemento si allarga sui campi vicini', 'Meno animali e piante nei campi intorno', 'Il danno alla falda si estende al territorio agricolo'] },
      { title: 'L’inquinamento farà danni irreparabili sul territorio dell’intero comune',
        bullets: ['Campi persi per sempre', 'Animali e piante spariscono dal territorio', 'Acqua sotto terra e pozzi inquinati'] },
    ],
  },
  economia: {
    label: 'Economia e comunità',
    question: 'Chi ci guadagna e chi ci perde?',
    effects: ['Lavoro', 'Movimento della comunità', 'Valore delle case'],
    scenarios: [
      { title: 'Sarà un’occasione di crescita per il Comune',
        bullets: ['Molti posti di lavoro per chi vive qui', 'La vita in paese continua tranquilla', 'Le case acquistano valore'] },
      { title: 'Porterà dei vantaggi ai cittadini anche se temporanei',
        bullets: ['Qualche posto di lavoro, ma non stabile', 'Qualcuno va a vedere il cantiere, code vicino al sito', 'Il valore delle case resta com’è'] },
      { title: 'I posti di lavoro creati non compenseranno le spese',
        bullets: ['Pochi posti di lavoro per chi vive qui', 'Gruppi di cittadini protestano al sito e in piazza', 'Le case vicine perdono valore'] },
      { title: 'Il valore delle case e del Comune crollerà',
        bullets: ['Toglie posti di lavoro', 'Proteste continue, alcune famiglie lasciano il paese', 'Case che nessuno vuole più comprare'] },
    ],
  },
  energia: {
    label: 'Energia e servizi',
    question: 'Che effetto avrà sulla fornitura di energia alle case del comune?',
    effects: ['Corrente in casa', 'Bollette', 'Tralicci'],
    scenarios: [
      { title: 'I nuovi impianti rinforzeranno anche la rete locale',
        bullets: ['Corrente più stabile nelle case', 'Bollette scendono', 'Nuovi tralicci solo vicino al data center'] },
      { title: 'Il data center avrà una linea tutta sua: nelle case non cambierà nulla',
        bullets: ['Nessun blackout in paese', 'Bollette non cambiano', 'Nuovi tralicci solo vicino al data center'] },
      { title: 'I costi delle nuove reti ricadranno sui privati',
        bullets: ['Qualche calo di corrente', 'Bollette aumentano leggermente per tutti', 'Nuovi tralicci costruiti invadono i campi'] },
      { title: 'La rete non reggerà',
        bullets: ['Blackout frequenti in paese', 'Bollette sempre più care', 'La rete va potenziata su tutto il suolo comunale'] },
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
  ticks: 3,              // tacche dopo lo 0 (4 posizioni in tutto)
};
