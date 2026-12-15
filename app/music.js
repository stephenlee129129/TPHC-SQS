const toggle = document.querySelector('#music-button');
const music = document.querySelector('#music-track');
const intro = document.querySelector('#intro-track');
const correctTrack = document.querySelector('#correct-track');
const wrongTrack = document.querySelector('#wrong-track');
const tracks = [music, intro, correctTrack, wrongTrack];
const backgroundLeadSeconds = 3;
let enabled = false;
let finishIntro;
let effect = correctTrack;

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

function resume() {
  if (enabled && intro.paused && effect.paused && music.paused) return play(music);
  return Promise.resolve(!music.paused);
}

export function enableSound() {
  enabled = true;
  const started = resume();
  updateButton();
  return started;
}

export function disableSound() {
  enabled = false;
  for (const audio of tracks) audio.pause();
  finishIntro?.();
  updateButton();
}

export function startIntro() {
  effect.pause();
  if (!enabled) return Promise.resolve();
  music.pause();
  music.currentTime = 0;
  intro.currentTime = 0;
  return new Promise(resolve => {
    const deadline = setTimeout(complete, 8000);
    function complete() {
      clearTimeout(deadline);
      finishIntro = undefined;
      intro.pause();
      resume();
      resolve();
    }
    finishIntro = complete;
    play(intro, complete);
  });
}

export function playAnswerSound(correct) {
  if (!enabled) return;
  effect.pause();
  effect = correct ? correctTrack : wrongTrack;
  effect.currentTime = 0;
  music.pause();
  play(effect, resume);
}

export function returnToBackground() {
  effect.pause();
  if (finishIntro) finishIntro();
  else resume();
}

function startBackgroundBeforeEnd({currentTarget: foreground}) {
  if (enabled && !foreground.paused && music.paused && Number.isFinite(foreground.duration) &&
      foreground.duration - foreground.currentTime <= backgroundLeadSeconds) {
    play(music);
  }
}

for (const foreground of [intro, wrongTrack]) {
  foreground.addEventListener('playing', startBackgroundBeforeEnd);
  foreground.addEventListener('timeupdate', startBackgroundBeforeEnd);
}
intro.addEventListener('ended', () => finishIntro?.());
intro.addEventListener('error', () => finishIntro?.());
for (const cue of [correctTrack, wrongTrack]) {
  cue.addEventListener('ended', resume);
  cue.addEventListener('error', resume);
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
