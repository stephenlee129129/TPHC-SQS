const toggle = document.querySelector('#music-button');
const music = document.querySelector('#music-track');
const intro = document.querySelector('#intro-track');
const correctTrack = document.querySelector('#correct-track');
const wrongTrack = document.querySelector('#wrong-track');
const lifelines = {
  phone: document.querySelector('#lifeline-phone'),
  audience: document.querySelector('#lifeline-audience'),
  half: document.querySelector('#lifeline-half'),
};
const cues = [correctTrack, wrongTrack, ...Object.values(lifelines)];
const tracks = [music, intro, ...cues];
let enabled = false;
let finishIntro;
let effect = correctTrack;
let activeLifeline = null;

function updateButton() {
  const playing = tracks.some(audio => !audio.paused);
  toggle.textContent = enabled && playing ? '聲音：開' : '開啟聲音';
  toggle.setAttribute('aria-pressed', String(enabled && playing));
}

function play(audio, onFailure = updateButton) {
  return audio.play().then(() => true).catch(error => {
    if (error.name !== 'AbortError') onFailure();
    updateButton();
    return false;
  });
}

export function ensureBackground() {
  if (!enabled || activeLifeline) return Promise.resolve(false);
  return music.paused ? play(music) : Promise.resolve(true);
}

export function enableSound() {
  enabled = true;
  const started = ensureBackground();
  updateButton();
  return started;
}

export function disableSound() {
  enabled = false;
  activeLifeline = null;
  for (const audio of tracks) audio.pause();
  finishIntro?.();
  updateButton();
}

function stopEffect() {
  activeLifeline = null;
  effect.pause();
}

export function startIntro() {
  stopEffect();
  if (!enabled) return Promise.resolve();
  // Keep the loop running. This request also runs inside the Start button click.
  void ensureBackground();
  intro.currentTime = 0;
  return new Promise(resolve => {
    const deadline = setTimeout(complete, 8000);
    function complete() {
      if (finishIntro !== complete) return;
      clearTimeout(deadline);
      finishIntro = undefined;
      intro.pause();
      void ensureBackground();
      resolve();
    }
    finishIntro = complete;
    void play(intro).then(started => {
      if (!started) complete();
    });
  });
}

export function playAnswerSound(correct) {
  if (!enabled) return;
  stopEffect();
  effect = correct ? correctTrack : wrongTrack;
  effect.currentTime = 0;
  void ensureBackground();
  void play(effect, ensureBackground);
}

export function playLifelineSound(action) {
  if (!enabled) return;
  stopEffect();
  effect = lifelines[action];
  const playback = {track: effect};
  activeLifeline = playback;
  music.pause();
  effect.currentTime = 0;
  void play(effect).then(started => {
    if (!started && activeLifeline === playback) finishLifeline(playback.track);
  });
}

function finishLifeline(track) {
  if (activeLifeline?.track === track) {
    activeLifeline = null;
    void ensureBackground();
  }
}

export function returnToBackground() {
  stopEffect();
  if (finishIntro) finishIntro();
  else void ensureBackground();
}

intro.addEventListener('playing', ensureBackground);
intro.addEventListener('pause', () => finishIntro?.());
intro.addEventListener('ended', () => finishIntro?.());
intro.addEventListener('error', () => finishIntro?.());
for (const cue of [correctTrack, wrongTrack]) {
  cue.addEventListener('ended', ensureBackground);
  cue.addEventListener('error', ensureBackground);
}
for (const cue of Object.values(lifelines)) {
  cue.addEventListener('ended', () => finishLifeline(cue));
  cue.addEventListener('error', () => finishLifeline(cue));
}
for (const audio of tracks) {
  audio.addEventListener('playing', updateButton);
  audio.addEventListener('pause', updateButton);
}
toggle.addEventListener('click', () => {
  if (!enabled || tracks.every(audio => audio.paused)) {
    enableSound();
    return;
  }
  disableSound();
});
