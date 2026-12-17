import { projectionLocks } from './blocchi-proiezioni.js';

// Le chiavi corrispondono agli ID degli effetti in proiezioni.js.
const MEDIA = {
  0: { 4: ['salute_calore_4.1.jpg', 'salute_calore_4.2.mp4'] },
  1: { 4: ['salute_rumore_4.1.mp4', 'salute_rumore_4.2.mp4'] },
  2: { 4: ['salute_emissioni_4.1.jpg', 'salute_emissioni_4.2.jpeg'] },
  3: { 2: ['ambiente_suolo.mp4', 'ambiente_suolo_2.2.mp4', 'ambiente_suolo_2.3.mp4', 'ambiente_suolo_2.4.mp4'] },
  5: { 2: ['ambiente_rete idrica_2.1.mp4', 'ambiente_rete idrica_2.2.jpg', 'ambiente_rete idrica_2.3.jpg'] },
  6: { 3: ['economia_lavoro_3.1.jpg', 'economia_lavoro_3.2.mp4'] },
  7: { 3: ['economia_malcontento_3.1.jpg', 'economia_malcontento_3.2.jpg', 'economia_malcontento_3.3.mp4'] },
  8: { 3: ['economia_immboli_3.1.mp4', 'economia_immboli_3.2.mp4', 'economia_immobili_3.3.jpg'] },
};
const folder = new URL('../assets/video_schermi/', import.meta.url);

const lockPrefix = 'clouded-media:' + folder.pathname;

export function createProjectionVideos(container, audioButton) {
  let key;
  let clips = [];
  let sequence;
  let retry;

  audioButton.addEventListener('click', () => {
    audioButton.hidden = true;
    const resume = retry;
    retry = undefined;
    resume?.();
  });

  function stop() {
    sequence?.abort();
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

  return (effect, level) => {
    const next = effect + ':' + level;
    if (next === key) return;
    key = next;
    stop();
    const files = MEDIA[effect]?.[level];
    if (!files) return;

    sequence = new AbortController();
    const { signal } = sequence;

    function showCard(card, width, height) {
      if (signal.aborted || !width || !height) return;
      card.style.setProperty('--video-ratio', width / height);
      card.classList.add('playing');
    }

    clips = files.map((file, i) => {
      const card = document.createElement('div');
      card.className = 'projection-video';
      card.dataset.slot = i + 1;
      const photo = /\.jpe?g$/i.test(file);
      const media = document.createElement(photo ? 'img' : 'video');
      if (photo) {
        media.alt = '';
        media.addEventListener('load', () => showCard(card, media.naturalWidth, media.naturalHeight),
          { once: true, signal });
      } else {
        media.muted = true;
        media.playsInline = true;
        media.preload = 'auto';
      }
      card.appendChild(media);
      container.appendChild(card);
      media.src = new URL(file, folder).href;
      return { card, media, photo, failed: false };
    });
    const videos = clips.filter(({ photo }) => !photo);
    if (!videos.length) return;

    function playTurn(clip, turnSignal = signal) {
      return new Promise((resolve) => {
        if (turnSignal.aborted || signal.aborted || clip.failed) { resolve(); return; }
        const { card, media } = clip;
        const preview = () => showCard(card, media.videoWidth, media.videoHeight);
        function finish() {
          media.muted = true;
          if (retry === start) {
            retry = undefined;
            audioButton.hidden = true;
          }
          turnSignal.removeEventListener('abort', finish);
          media.removeEventListener('ended', loopSilently);
          media.removeEventListener('error', fail);
          resolve();
        }
        function fail() {
          clip.failed = true;
          card.remove();
          finish();
        }
        function loopSilently() {
          finish();
          if (signal.aborted) return;
          media.loop = true;
          media.currentTime = 0;
          media.play().catch(() => {});
        }

        turnSignal.addEventListener('abort', finish, { once: true });
        media.addEventListener('ended', loopSilently, { once: true, signal });
        media.addEventListener('error', fail, { once: true, signal });
        media.pause();
        media.loop = false;
        media.currentTime = 0;
        media.muted = false;
        async function start() {
          try {
            await media.play();
            if (!turnSignal.aborted) preview();
          } catch (error) {
            if (turnSignal.aborted || signal.aborted || clip.failed) return;
            if (error.name !== 'NotAllowedError') { fail(); return; }
            if (media.readyState >= 2) preview();
            else media.addEventListener('loadeddata', preview, { once: true, signal });
            retry = start;
            audioButton.hidden = false;
          }
        }
        start();
      });
    }

    async function playRounds() {
      const requestLock = await projectionLocks(lockPrefix, signal);
      if (signal.aborted) return;
      if (!requestLock) {
        for (const clip of videos) await playTurn(clip);
        return;
      }
      while (!signal.aborted && videos.some((clip) => !clip.failed)) {
        // Tutte le finestre possono partecipare allo stesso giro. Una sola ha l'audio.
        await requestLock('round', { mode: 'shared', signal }, (roundSignal) =>
          Promise.all(videos.map((clip) =>
            requestLock('audio', { signal: roundSignal }, (turnSignal) => playTurn(clip, turnSignal)))));
        // Aspetta che tutte le finestre abbiano terminato il giro prima di ricominciare.
        await requestLock('round', { signal }, () => {});
      }
    }

    playRounds().catch((error) => {
      if (!signal.aborted) console.error(error);
    });
  };
}
