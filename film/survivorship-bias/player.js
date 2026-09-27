import { render } from "./render.js";
import { DURATION, SCENES } from "./story.js";

const canvas = document.querySelector("canvas");
const audio = document.querySelector("audio");
const play = document.querySelector("#play");
const seek = document.querySelector("#seek");
const time = document.querySelector("#time");
let seconds = Math.max(
  0,
  Math.min(
    DURATION,
    Number(new URLSearchParams(location.search).get("t")) || 0,
  ),
);
let playing = false;
function draw() {
  render(canvas, seconds);
  seek.value = seconds;
  time.value = `${Math.floor(seconds)} / ${DURATION}s`;
  play.textContent = playing ? "Pause" : "Play";
}
function pause() {
  playing = false;
  audio.pause();
  draw();
}
async function toggle() {
  if (playing) return pause();
  if (seconds >= DURATION) seconds = 0;
  audio.currentTime = seconds;
  try {
    await audio.play();
    playing = true;
    draw();
    requestAnimationFrame(tick);
  } catch (error) {
    time.value = "Audio unavailable";
    console.error(error);
  }
}
function tick() {
  if (!playing) return;
  seconds = Math.min(DURATION, audio.currentTime);
  if (seconds >= DURATION || audio.ended) {
    seconds = DURATION;
    pause();
    return;
  }
  draw();
  requestAnimationFrame(tick);
}
play.addEventListener("click", toggle);
seek.addEventListener("input", () => {
  seconds = Number(seek.value);
  audio.currentTime = seconds;
  draw();
});
document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && event.target === document.body) {
    event.preventDefault();
    toggle();
  }
});
document.querySelector("#transcript").replaceChildren(
  ...SCENES.map((scene) => {
    const p = document.createElement("p");
    p.textContent = scene.voice;
    return p;
  }),
);
// Playback is always opt-in, including when reduced motion is preferred.
window.survivorshipFilm = { render, duration: DURATION };
draw();
