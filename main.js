import { ViceCityGame } from "./game.js";

const get = id => document.getElementById(id);
const ui = {
  pause: get("pause-button"),
  pauseOverlay: get("pause-overlay"),
  resume: get("resume-button"),
  startMission: get("start-mission"),
  save: get("save-button"),
  reset: get("reset-button"),
  quality: get("quality-select"),
  missionTitle: get("mission-title"),
  missionDescription: get("mission-description"),
  progress: get("objective-progress"),
  objectiveCount: get("objective-count"),
  missionList: get("mission-list"),
  health: get("health-value"),
  healthMeter: get("health-meter"),
  stamina: get("stamina-value"),
  staminaMeter: get("stamina-meter"),
  vehicle: get("vehicle-state"),
  worldTime: get("world-time"),
  location: get("location-name"),
  minimap: get("minimap"),
  toast: get("toast")
};

let game;
try {
  game = new ViceCityGame(get("game-canvas"), ui);
  if (game.load()) game.toast("Saved progress restored.");
  get("engine-status").textContent = "ENGINE RUNNING";
  get("loading-screen").classList.add("loaded");
  setTimeout(() => get("loading-screen").remove(), 650);
} catch (error) {
  console.error(error);
  get("engine-status").textContent = "ENGINE ERROR";
  get("loading-screen").innerHTML = `<div class="error-card"><h2>ENGINE STARTUP FAILED</h2><p>${String(error.message || error)}</p><p>Check the browser console for details.</p></div>`;
}
