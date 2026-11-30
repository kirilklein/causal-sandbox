import icon from "./brand.svg?raw";
import { DURATION, makeCohort, sceneAt, sceneSvg } from "./intro-scene.js";
import { renderScore, scheduleScore } from "./intro-audio.js";
import "./intro.css";

export function playIntro() {
  const capture = new URLSearchParams(location.search).get("capture") === "1";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const cohort = makeCohort();
  document.body.innerHTML = `
    <main class="pitch-study" aria-label="Potential outcomes animation">
      <svg class="pitch-canvas" viewBox="0 0 1440 900" role="img" aria-labelledby="pitch-title pitch-description">
        <title id="pitch-title">One life, two possible paths</title>
        <desc id="pitch-description">Eight people travel forward through time, initially grey. One by one, each path forks. The four people on the left remain untreated, in blue, with a dashed red treated alternative. The four on the right receive treatment, in red, with a dashed blue untreated alternative. Every person has both paths. The camera turns to face their final outcomes: each patient has one x-position and two vertically aligned endpoints, separated by a treatment effect of plus two. Motion and treatment timing are illustrative.</desc>
        <defs>
          <linearGradient id="pitch-field-left" x1="0" y1="1" x2="1" y2="0"><stop stop-color="var(--pitch-arm-0)" stop-opacity="0.045"/><stop offset="1" stop-color="var(--pitch-arm-0)" stop-opacity="0.005"/></linearGradient>
          <linearGradient id="pitch-field-right" x1="0" y1="1" x2="1" y2="0"><stop stop-color="var(--pitch-arm-1)" stop-opacity="0.045"/><stop offset="1" stop-color="var(--pitch-arm-1)" stop-opacity="0.005"/></linearGradient>
          <marker id="pitch-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M2 2L8 5L2 8" fill="none" stroke="var(--text-muted)" stroke-width="1.5"/></marker>
        </defs>
        <g class="pitch-scene"></g>
      </svg>
      <div class="pitch-legend"><span><i class="pitch-solid"></i>Observed</span><span><i class="pitch-dashed"></i>Counterfactual</span></div>
      <div class="pitch-signature">${icon}<span>Causal Sandbox</span></div>
    </main>
    <nav class="pitch-toolbar" aria-label="Animation playback" ${capture ? "hidden" : ""}>
      <button type="button" id="pitch-toggle">Pause</button>
      <button type="button" id="pitch-replay">Replay</button>
      <input id="pitch-time" type="range" min="0" max="${DURATION}" step="0.01" value="0" aria-label="Animation time">
      <output id="pitch-clock" for="pitch-time">0.0 / ${DURATION}s</output>
      <button type="button" id="pitch-sound" aria-pressed="false">Sound off</button>
    </nav>`;
  const scene = document.querySelector(".pitch-scene");
  const canvas = document.querySelector(".pitch-canvas");
  const legend = document.querySelector(".pitch-legend");
  const signature = document.querySelector(".pitch-signature");
  const toggle = document.querySelector("#pitch-toggle");
  const timeline = document.querySelector("#pitch-time");
  const soundButton = document.querySelector("#pitch-sound");
  const clock = document.querySelector("#pitch-clock");
  let seconds = 0;
  let playing = false;
  let frame;
  let previous;
  let context;
  let sound = false;
  let stopScore;

  function draw(value) {
    seconds = Math.max(0, Math.min(DURATION, value));
    const state = sceneAt(seconds);
    const compact = innerWidth / innerHeight < 0.8;
    canvas.setAttribute("viewBox", compact ? "0 0 900 1200" : "0 0 1440 900");
    canvas.classList.toggle("pitch-compact", compact);
    scene.innerHTML = sceneSvg(cohort, seconds, compact);
    legend.style.opacity = state.legend;
    signature.style.opacity = state.signature;
    signature.style.transform = `translateY(${(1 - state.signature) * 12}px)`;
    timeline.value = String(seconds);
    clock.textContent = `${seconds.toFixed(1)} / ${DURATION}s`;
  }
  function silence() {
    stopScore?.();
    stopScore = undefined;
  }
  function score() {
    silence();
    if (sound && playing) stopScore = scheduleScore(context, seconds);
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    silence();
    toggle.textContent = "Play";
  }
  function tick(now) {
    if (!playing) return;
    const delta = (now - previous) / 1000;
    previous = now;
    draw(seconds + delta);
    if (seconds === DURATION) return pause();
    frame = requestAnimationFrame(tick);
  }
  function play(restart = false) {
    pause();
    if (restart || seconds === DURATION) draw(0);
    playing = true;
    toggle.textContent = "Pause";
    previous = performance.now();
    score();
    frame = requestAnimationFrame(tick);
  }
  toggle.addEventListener("click", () => (playing ? pause() : play()));
  document
    .querySelector("#pitch-replay")
    .addEventListener("click", () => play(true));
  timeline.addEventListener("input", () => {
    pause();
    draw(Number(timeline.value));
  });
  soundButton.disabled = !window.AudioContext;
  soundButton.addEventListener("click", async () => {
    if (!context) context = new AudioContext();
    await context.resume();
    sound = !sound;
    soundButton.textContent = sound ? "Sound on" : "Sound off";
    soundButton.setAttribute("aria-pressed", String(sound));
    score();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("resize", () => draw(seconds));
  motion.addEventListener("change", () => {
    if (motion.matches && !capture) {
      pause();
      draw(DURATION);
    }
  });
  draw(motion.matches && !capture ? DURATION : 0);
  if (capture) {
    window.pitchDemo = {
      duration: DURATION,
      seek(value) {
        if (!Number.isFinite(value)) throw new TypeError("Time must be finite");
        pause();
        draw(value);
      },
      renderScore,
    };
  } else if (!motion.matches) {
    play();
  } else {
    pause();
  }
}
