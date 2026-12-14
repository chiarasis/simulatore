const CLIPS = {
  salute: { 4: ['4-salute-vivibilita.mp4', '4.1-salute-vivibilita.mp4', '4.2-salute-vivibilita.mp4'] },
  economia: { 3: ['3-economia.mp4', '3.1-economia.mp4', '3.2-economia.mp4'] },
  ambiente: { 2: ['2-ambiente.mp4'] },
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

  return (category, level) => {
    const next = category + ':' + level;
    if (next === key) return;
    key = next;
    clearTimeout(delay);
    sequence?.abort();
    retry = undefined;
    for (const { video } of clips) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    clips = [];
    container.replaceChildren();
    audioButton.hidden = true;
    const files = CLIPS[category]?.[level];
    if (!files) return;

    sequence = new AbortController();
    const { signal } = sequence;
    delay = setTimeout(() => {
      clips = files.map((file, i) => {
        const card = document.createElement('div');
        card.className = 'projection-video';
        card.dataset.slot = i + 1;
        const video = document.createElement('video');
        video.muted = false;
        video.playsInline = true;
        video.preload = 'auto';
        card.appendChild(video);
        container.appendChild(card);
        video.src = new URL(file, folder).href;
        return { card, video, started: false };
      });

      async function start(i) {
        if (signal.aborted || i >= clips.length) return;
        const clip = clips[i];
        const { card, video } = clip;
        try {
          await video.play();
          if (signal.aborted) return;
          card.style.setProperty('--video-ratio', video.videoWidth / video.videoHeight);
          card.classList.add('playing');
        } catch (error) {
          if (signal.aborted) return;
          if (error.name === 'NotAllowedError') {
            retry = () => start(i);
            audioButton.hidden = false;
            return;
          }
          card.remove();
          start(i + 1);
          return;
        }
        if (i + 1 >= clips.length) return;

        function playNext() {
          video.removeEventListener('timeupdate', followPlayback);
          video.removeEventListener('ended', playNext);
          start(i + 1);
        }
        function followPlayback() {
          // Per le clip molto brevi, sovrapponi solo l'ultima metà.
          const overlap = Math.min(1.5, video.duration / 2);
          if (video.currentTime >= video.duration - overlap) playNext();
        }
        video.addEventListener('timeupdate', followPlayback, { signal });
        video.addEventListener('ended', playNext, { signal });
        followPlayback();
      }
      start(0);
    }, 180);
  };
}
