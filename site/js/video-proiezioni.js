import { projectionLocks } from './blocchi-proiezioni.js';

// Le chiavi corrispondono agli ID degli effetti in proiezioni.js.
const MEDIA = {
  0: { 4: ["salute_calore_04_01.mp4", "salute_calore_04_02.jpg", "salute_calore_04_03.mp4"] },
  1: { 4: ["salute_rumore_04_01.mp4", "salute_rumore_04_02.mp4", "salute_rumore-emissioni_04_01.jpg"] },
  2: { 4: ["salute_emissioni_04_01.png", "salute_emissioni_04_02.png", "salute_emissioni_04_03.png", "salute_emissioni_04_04.png", "salute_rumore-emissioni_04_01.jpg"] },
  3: { 2: ["ambiente_consumo-suolo_02_01.mp4", "ambiente_consumo-suolo_02_02.mp4", "ambiente_consumo-suolo_02_03.mp4"] },
  4: { 2: ["ambiente_flora-fauna_02_01.jpg", "ambiente_flora-fauna_02_02.jpg", "ambiente_flora-fauna_02_03.jpg", "ambiente_flora-fauna_02_04.mp4"] },
  5: { 2: ["ambiente_falda_02_01.mp4", "ambiente_falda_02_02.mp4"] },
  6: { 3: ["economia_posti-di-lavoro_03_01.jpg", "economia_posti-di-lavoro_03_02.mp4"] },
  7: { 3: ["economia_comunita_03_01.jpg", "economia_comunita_03_02.jpg", "economia_comunita_03_03.mp4"] },
  8: { 3: ["economia_valore-immobiliare_03_01.mp4", "economia_valore-immobiliare_03_02.mp4"] },
  9: { 4: ["energia_pressione-case_04_01.mp4", "energia_blackout_04_01.mp4"] },
  10: { 4: ["energia_bollette_04_01.mp4"] },
  11: { 4: ["energia_tralicci_04_01.mp4", "energia_blackout_04_01.mp4"] },
};
// Le quattro immagini delle emissioni hanno un margine bianco di 256 px già nel PNG.
const emissionPhoto = /^salute_emissioni_04_0[1-4]\.png$/;
const photoMargin = 256;
const revealGap = 1200;
const folder = new URL('../assets/video_schermi/', import.meta.url);

const lockPrefix = 'clouded-media:' + folder.pathname;

export function createProjectionVideos(container, audioButton) {
  let key;
  let clips = [];
  let sequence;
  let retry;
  const photoTimers = new Set();

  audioButton.addEventListener('click', () => {
    audioButton.hidden = true;
    const resume = retry;
    retry = undefined;
    resume?.();
  });

  function stop() {
    sequence?.abort();
    for (const timer of photoTimers) clearTimeout(timer);
    photoTimers.clear();
    retry = undefined;
    audioButton.hidden = true;
    for (const { media, photo } of clips) {
      if (!photo) {
        media.muted = true;
        media.pause();
      }
      media.removeAttribute('src');
      if (!photo) media.load();
    }
    clips = [];
    container.replaceChildren();
  }
  window.addEventListener('pagehide', () => {
    key = undefined;
    stop();
  });

  return (effect, level, slot) => {
    const next = effect + ':' + level;
    if (next === key) return;
    key = next;
    stop();
    const files = MEDIA[effect]?.[level];
    if (!files) return;

    sequence = new AbortController();
    const { signal } = sequence;

    let lastReveal = -Infinity;
    let videoStarting = false;
    const revealDelay = () => Math.max(0, lastReveal + revealGap - performance.now());

    function showCard(card, width, height) {
      if (signal.aborted || !width || !height) return;
      card.style.setProperty('--video-ratio', width / height);
      card.classList.add('playing');
      lastReveal = performance.now();
    }

    const occupiedPositions = new Set();
    clips = files.map((file, i) => {
      const card = document.createElement('div');
      card.className = 'projection-video';
      card.dataset.slot = i + 1;
      const photo = /\.(?:jpe?g|png)$/i.test(file);
      const media = document.createElement(photo ? 'img' : 'video');
      if (photo) {
        media.alt = '';
        media.addEventListener('load', () => {
          let width = media.naturalWidth;
          let height = media.naturalHeight;
          if (emissionPhoto.test(file)) {
            const crop = document.createElement('div');
            crop.className = 'projection-photo-crop';
            width -= photoMargin * 2;
            height -= photoMargin * 2;
            crop.style.setProperty('--source-width', (media.naturalWidth / width) * 100 + '%');
            crop.style.setProperty('--source-left', (-photoMargin / width) * 100 + '%');
            crop.style.setProperty('--source-top', (-photoMargin / height) * 100 + '%');
            media.replaceWith(crop);
            crop.appendChild(media);
          }

          let position = -1;
          function schedule(callback, duration) {
            const timer = setTimeout(() => {
              photoTimers.delete(timer);
              callback();
            }, duration);
            photoTimers.add(timer);
          }
          function cycle(visible, first = false) {
            if (signal.aborted) return;
            if (visible) {
              const wait = Math.max(revealDelay(), videoStarting ? 250 : 0);
              if (wait > 0) {
                schedule(() => cycle(true, first), wait + Math.random() * 350);
                return;
              }
              const available = [0, 1, 2, 3, 4].filter((slot) => !occupiedPositions.has(slot));
              const different = available.filter((slot) => slot !== position);
              const choices = different.length ? different : available;
              position = choices[Math.floor(Math.random() * choices.length)];
              occupiedPositions.add(position);
              card.dataset.slot = position + 1;
              showCard(card, width, height);
            } else {
              occupiedPositions.delete(position);
              card.classList.remove('playing');
            }
            const duration = visible ? (first ? 4000 + Math.random() * 2000 : 5000) : 6000 + Math.random() * 8000;
            schedule(() => cycle(!visible), duration);
          }
          cycle(true, true);
        }, { once: true, signal });
      } else {
        media.muted = true;
        media.playsInline = true;
        media.preload = 'none';
      }
      card.appendChild(media);
      container.appendChild(card);
      const src = new URL(file, folder).href;
      if (photo) media.src = src;
      return { card, media, photo, src, failed: false };
    });
    const videos = clips.filter(({ photo }) => !photo);
    if (!videos.length) return;

    function playTurn(clip, turnSignal = signal) {
      return new Promise((resolve) => {
        if (turnSignal.aborted || signal.aborted || clip.failed) { resolve(); return; }
        const { card, media } = clip;
        let finished = false;
        let startTimer;
        videoStarting = true;
        const startupTimer = setTimeout(hideVideo, 25000);
        function preview() {
          if (finished) return;
          videoStarting = false;
          let position = (Number(card.dataset.slot) - 1) % 5;
          while (occupiedPositions.has(position)) position = (position + 1) % 5;
          card.dataset.slot = position + 1;
          occupiedPositions.add(position);
          showCard(card, media.videoWidth, media.videoHeight);
        }
        function finish() {
          if (finished) return;
          finished = true;
          clearTimeout(startupTimer);
          clearTimeout(startTimer);
          videoStarting = false;
          media.muted = true;
          media.pause();
          if (card.classList.contains('playing')) {
            occupiedPositions.delete(Number(card.dataset.slot) - 1);
            card.classList.remove('playing');
          }
          if (retry) {
            retry = undefined;
            audioButton.hidden = true;
          }
          turnSignal.removeEventListener('abort', hideVideo);
          media.removeEventListener('ended', hideVideo);
          media.removeEventListener('error', fail);
          resolve();
        }
        function fail() {
          clip.failed = true;
          card.remove();
          finish();
        }
        function hideVideo() {
          finish();
        }

        turnSignal.addEventListener('abort', hideVideo, { once: true });
        media.addEventListener('ended', hideVideo, { once: true, signal });
        media.addEventListener('error', fail, { once: true, signal });
        media.pause();
        media.loop = false;
        if (!media.hasAttribute('src')) media.src = clip.src;
        else media.currentTime = 0;
        media.muted = false;
        async function start() {
          try {
            await media.play();
          } catch (error) {
            if (finished || turnSignal.aborted || signal.aborted) return;
            if (error.name !== 'NotAllowedError') { fail(); return; }
            media.muted = true;
            try {
              await media.play();
            } catch {
              hideVideo();
              return;
            }
            if (finished) return;
            retry = () => { if (!finished) media.muted = false; };
            audioButton.hidden = false;
          }
          if (finished) return;
          clearTimeout(startupTimer);
          preview();
        }
        startTimer = setTimeout(start, revealDelay());
      });
    }

    async function playRounds() {
      const requestLock = await projectionLocks(lockPrefix, signal);
      if (signal.aborted) return;
      if (!requestLock) {
        while (!signal.aborted && videos.some((clip) => !clip.failed)) {
          for (const clip of videos) {
            await playTurn(clip);
            if (!signal.aborted) await new Promise((resolve) => setTimeout(resolve, 550));
          }
        }
        return;
      }
      while (!signal.aborted && videos.some((clip) => !clip.failed)) {
        // Tutte le finestre possono partecipare allo stesso giro. Una sola ha l'audio.
        await requestLock('round', { mode: 'shared', signal }, (roundSignal) =>
          Promise.all(videos.map((clip) =>
            requestLock('audio', { signal: roundSignal, order: slot }, async (turnSignal) => {
              await playTurn(clip, turnSignal);
              if (!turnSignal.aborted) await new Promise((resolve) => setTimeout(resolve, 550));
            }))));
        // Aspetta che tutte le finestre abbiano terminato il giro prima di ricominciare.
        await requestLock('round', { signal }, () => {});
      }
    }

    playRounds().catch((error) => {
      if (!signal.aborted) console.error(error);
    });
  };
}
