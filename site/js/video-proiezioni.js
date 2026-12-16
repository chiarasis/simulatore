// Le chiavi corrispondono agli ID degli effetti in proiezioni.js.
const MEDIA = {
  0: { 4: ['salute_calore_4.1.jpg', 'salute_calore_4.2.mp4'] },
  1: { 4: ['salute_rumore_4.1.mp4', 'salute_rumore_4.2.mp4'] },
  2: { 4: ['salute_emissioni_4.1.jpg'] },
  3: { 2: ['ambiente_suolo.mp4', 'ambiente_suolo_2.2.mp4', 'ambiente_suolo_2.3.mp4', 'ambiente_suolo_2.4.mp4'] },
  5: { 2: ['ambiente_rete idrica_2.1.mp4', 'ambiente_rete idrica_2.2.jpg', 'ambiente_rete idrica_2.3.jpg'] },
  6: { 3: ['economia_lavoro_3.1.jpg', 'economia_lavoro_3.2.mp4'] },
  7: { 3: ['economia_malcontento_3.1.jpg', 'economia_malcontento_3.2.jpg', 'economia_malcontento_3.3.mp4'] },
  8: { 3: ['economia_immboli_3.1.mp4', 'economia_immboli_3.2.mp4', 'economia_immobili_3.3.jpg'] },
};
const folder = new URL('../assets/video_schermi/', import.meta.url);

export function createProjectionVideos(container, audioButton) {
  let key;
  let delay;
  let clips = [];
  let sequence;
  let retry;

  audioButton.addEventListener('click', () => {
    audioButton.hidden = true;
    const resume = retry;
    retry = undefined;
    resume?.();
  });

  return (effect, level) => {
    const next = effect + ':' + level;
    if (next === key) return;
    key = next;
    clearTimeout(delay);
    sequence?.abort();
    retry = undefined;
    for (const { media, photo } of clips) {
      if (!photo) media.pause();
      media.removeAttribute('src');
      if (!photo) media.load();
    }
    clips = [];
    container.replaceChildren();
    audioButton.hidden = true;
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
      const photo = file.endsWith('.jpg');
      const media = document.createElement(photo ? 'img' : 'video');
      if (photo) {
        media.alt = '';
        media.addEventListener('load', () => showCard(card, media.naturalWidth, media.naturalHeight),
          { once: true, signal });
      } else {
        media.muted = false;
        media.playsInline = true;
        media.preload = 'auto';
      }
      card.appendChild(media);
      container.appendChild(card);
      media.src = new URL(file, folder).href;
      return { card, media, photo };
    });
    const videos = clips.filter(({ photo }) => !photo);

    async function start(i) {
      if (signal.aborted || i >= videos.length) return;
      const { card, media } = videos[i];
      try {
        await media.play();
        showCard(card, media.videoWidth, media.videoHeight);
        if (signal.aborted) return;
      } catch (error) {
        if (signal.aborted) return;
        if (error.name === 'NotAllowedError') {
          const preview = () => showCard(card, media.videoWidth, media.videoHeight);
          if (media.readyState >= 2) preview();
          else media.addEventListener('loadeddata', preview, { once: true, signal });
          retry = () => start(i);
          audioButton.hidden = false;
          return;
        }
        card.remove();
        start(i + 1);
        return;
      }
      if (i + 1 >= videos.length) return;

      function playNext() {
        media.removeEventListener('timeupdate', followPlayback);
        media.removeEventListener('ended', playNext);
        start(i + 1);
      }
      function followPlayback() {
        // Per le clip molto brevi, sovrapponi solo l'ultima metà.
        const overlap = Math.min(1.5, media.duration / 2);
        if (media.currentTime >= media.duration - overlap) playNext();
      }
      media.addEventListener('timeupdate', followPlayback, { signal });
      media.addEventListener('ended', playNext, { signal });
      followPlayback();
    }
    if (videos.length) delay = setTimeout(() => start(0), 180);
  };
}
