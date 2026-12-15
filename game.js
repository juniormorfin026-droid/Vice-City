import * as THREE from "three";
import { clamp, formatWorldTime, MissionProgress, safeParseSave } from "./core.js";

const MISSION = {
  id: "first-day",
  title: "A New Start",
  description: "Get your bearings, then visit the waterfront contact.",
  objectives: [
    { id: "reach-plaza", title: "Reach the central plaza", position: new THREE.Vector3(0, 0, -24) },
    { id: "reach-docks", title: "Visit the waterfront", position: new THREE.Vector3(0, 0, -100) }
  ]
};

export class ViceCityGame {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8cb4c8);
    this.scene.fog = new THREE.Fog(0x8cb4c8, 90, 310);
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.1, 600);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.clock = new THREE.Clock();
    this.keys = new Set();
    this.paused = false;
    this.isDriving = false;
    this.health = 100;
    this.stamina = 100;
    this.worldHours = 8;
    this.playerVelocityY = 0;
    this.playerGrounded = true;
    this.playerYaw = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.22;
    this.toastTimer = null;
    this.mission = new MissionProgress(MISSION);
    this.missionMarker = null;
    this.car = null;
    this.quality = "high";
    this.buildScene();
    this.bindEvents();
    this.resize();
    this.updateMissionUI();
    this.updateHUD();
    this.animate();
  }

  buildScene() {
    const hemi = new THREE.HemisphereLight(0xcce8ff, 0x38404a, 2.0);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffe0b0, 2.4);
    this.sun.position.set(-70, 110, 45);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -130;
    this.sun.shadow.camera.right = 130;
    this.sun.shadow.camera.top = 130;
    this.sun.shadow.camera.bottom = -130;
    this.scene.add(this.sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(500, 500),
      new THREE.MeshStandardMaterial({ color: 0x66766b, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.buildRoads();
    this.buildCityBlocks();
    this.buildPlayer();
    this.buildCar();
    this.buildMissionMarker();
    this.camera.position.set(0, 5, 9);
    this.camera.lookAt(this.player.position);
  }

  buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x252a30, roughness: 0.95 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe5d9a4 });
    for (let i = -2; i <= 2; i++) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(500, 13), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0.015, i * 48);
      road.receiveShadow = true;
      this.scene.add(road);
      const line = new THREE.Mesh(new THREE.PlaneGeometry(500, 0.18), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.03, i * 48);
      this.scene.add(line);

      const cross = new THREE.Mesh(new THREE.PlaneGeometry(13, 500), roadMat);
      cross.rotation.x = -Math.PI / 2;
      cross.position.set(i * 48, 0.02, 0);
      cross.receiveShadow = true;
      this.scene.add(cross);
    }
  }

  buildCityBlocks() {
    const colors = [0xc47f65, 0xd2b58c, 0x8eabb2, 0x9c9b91, 0xd7c7a5, 0x6e8792];
    for (let x = -4; x <= 4; x++) {
      for (let z = -4; z <= 4; z++) {
        if (Math.abs(x) > 3 || Math.abs(z) > 3) continue;
        if ((Math.abs(x) + Math.abs(z)) % 5 === 0) continue;
        const width = 13 + ((x * 7 + z * 3 + 90) % 7);
        const depth = 13 + ((z * 5 + x * 2 + 80) % 8);
        const height = 10 + ((Math.abs(x * 13 + z * 17) % 5) * 5);
        const material = new THREE.MeshStandardMaterial({ color: colors[Math.abs(x * 3 + z * 5) % colors.length], roughness: 0.8 });
        const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
        building.position.set(x * 48 + (x >= 0 ? 16 : -16), height / 2, z * 48 + (z >= 0 ? 16 : -16));
        building.castShadow = true;
        building.receiveShadow = true;
        this.scene.add(building);
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.4, 0.5, depth + 0.4),
          new THREE.MeshStandardMaterial({ color: 0x41464a })
        );
        roof.position.set(building.position.x, height + 0.25, building.position.z);
        roof.castShadow = true;
        this.scene.add(roof);
      }
    }
    this.addPalm(-18, -15);
    this.addPalm(18, -15);
    this.addPalm(-18, -70);
    this.addPalm(18, -70);
  }

  addPalm(x, z) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 7, 8), new THREE.MeshStandardMaterial({ color: 0x806044 }));
    trunk.position.set(x, 3.5, z);
    trunk.castShadow = true;
    this.scene.add(trunk);
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(3.2, 7, 5), new THREE.MeshStandardMaterial({ color: 0x34744a }));
    leaves.scale.set(1.3, 0.45, 1.3);
    leaves.position.set(x, 7.1, z);
    leaves.castShadow = true;
    this.scene.add(leaves);
  }

  buildPlayer() {
    this.player = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.1, 4, 8), new THREE.MeshStandardMaterial({ color: 0x26394e }));
    body.position.y = 1.35;
    body.castShadow = true;
    this.player.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc58f70 }));
    head.position.y = 2.35;
    head.castShadow = true;
    this.player.add(head);
    this.player.position.set(0, 0, 5);
    this.scene.add(this.player);
  }

  buildCar() {
    this.car = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: 0xb52f36, metalness: 0.45, roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 4.4), paint);
    body.position.y = 0.85;
    body.castShadow = true;
    this.car.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 2.0), new THREE.MeshStandardMaterial({ color: 0x24323c, metalness: 0.2, roughness: 0.25 }));
    cabin.position.set(0, 1.55, -0.25);
    cabin.castShadow = true;
    this.car.add(cabin);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.9 });
    for (const x of [-1.15, 1.15]) for (const z of [-1.4, 1.4]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.25, 16), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.48, z);
      wheel.castShadow = true;
      this.car.add(wheel);
    }
    this.car.position.set(3.5, 0, 5);
    this.scene.add(this.car);
  }

  buildMissionMarker() {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.15, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xffc84a })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    group.add(ring);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 7, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffc84a, transparent: true, opacity: 0.35 })
    );
    beam.position.y = 3.5;
    group.add(beam);
    group.position.copy(MISSION.objectives[0].position);
    this.scene.add(group);
    this.missionMarker = group;
  }

  bindEvents() {
    this.onKeyDown = e => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.code === "Escape") this.setPaused(!this.paused);
      if (e.code === "KeyF" && !e.repeat) this.toggleVehicle();
    };
    this.onKeyUp = e => this.keys.delete(e.code);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", () => this.keys.clear());
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("click", () => {
      if (!this.paused && document.pointerLockElement !== this.canvas) this.canvas.requestPointerLock?.();
    });
    document.addEventListener("mousemove", e => {
      if (document.pointerLockElement === this.canvas && !this.paused) {
        this.cameraYaw -= e.movementX * 0.0025;
        this.cameraPitch = clamp(this.cameraPitch - e.movementY * 0.0018, -0.05, 0.75);
      }
    });
    this.ui.pause.addEventListener("click", () => this.setPaused(true));
    this.ui.resume.addEventListener("click", () => this.setPaused(false));
    this.ui.startMission.addEventListener("click", () => this.startMission());
    this.ui.save.addEventListener("click", () => this.save());
    this.ui.reset.addEventListener("click", () => this.resetSave());
    this.ui.quality.addEventListener("change", () => this.setQuality(this.ui.quality.value));
  }

  startMission() {
    if (!this.mission.started) {
      this.mission.start();
      this.toast("Mission started: A New Start");
      this.updateMissionUI();
    } else {
      this.toast("Mission already active.");
    }
  }

  toggleVehicle() {
    const distance = this.player.position.distanceTo(this.car.position);
    if (!this.isDriving && distance < 4.5) {
      this.isDriving = true;
      this.player.visible = false;
      this.toast("Entered vehicle. Press F to exit.");
    } else if (this.isDriving) {
      this.isDriving = false;
      this.player.visible = true;
      this.player.position.copy(this.car.position).add(new THREE.Vector3(2.3, 0, 0));
      this.toast("Exited vehicle.");
    } else {
      this.toast("Move closer to the car to enter.");
    }
    this.updateHUD();
  }

  setPaused(value) {
    this.paused = value;
    this.ui.pauseOverlay.classList.toggle("hidden", !value);
    if (value && document.pointerLockElement) document.exitPointerLock?.();
    this.ui.pause.setAttribute("aria-label", value ? "Game paused" : "Pause game");
  }

  setQuality(level) {
    this.quality = level;
    const ratio = level === "low" ? 1 : level === "medium" ? 1.35 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio));
    this.sun.castShadow = level !== "low";
    this.sun.shadow.mapSize.setScalar(level === "high" ? 2048 : level === "medium" ? 1024 : 512);
    this.toast(`Graphics quality: ${level}`);
    this.resize();
  }

  updatePlayer(delta) {
    if (this.isDriving) {
      const forward = (this.keys.has("KeyW") ? 1 : 0) - (this.keys.has("KeyS") ? 1 : 0);
      const turn = (this.keys.has("KeyA") ? 1 : 0) - (this.keys.has("KeyD") ? 1 : 0);
      this.car.rotation.y += turn * 1.7 * delta * (forward >= 0 ? 1 : -1);
      const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.car.quaternion);
      this.car.position.addScaledVector(direction, forward * 17 * delta);
      this.car.position.x = clamp(this.car.position.x, -230, 230);
      this.car.position.z = clamp(this.car.position.z, -230, 230);
      return;
    }

    let x = (this.keys.has("KeyD") ? 1 : 0) - (this.keys.has("KeyA") ? 1 : 0);
    let z = (this.keys.has("KeyS") ? 1 : 0) - (this.keys.has("KeyW") ? 1 : 0);
    const input = new THREE.Vector2(x, z);
    if (input.lengthSq() > 1) input.normalize();
    const sprinting = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const speed = sprinting && this.stamina > 0 ? 10 : 5.5;
    if (input.lengthSq() > 0) {
      const direction = new THREE.Vector3(input.x, 0, input.y).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraYaw);
      this.player.position.addScaledVector(direction, speed * delta);
      this.playerYaw = Math.atan2(direction.x, direction.z);
      this.player.rotation.y = this.playerYaw;
    }
    if (sprinting && input.lengthSq() > 0) this.stamina = Math.max(0, this.stamina - 25 * delta);
    else this.stamina = Math.min(100, this.stamina + 15 * delta);

    if (this.playerGrounded && this.keys.has("Space")) {
      this.playerVelocityY = 7.2;
      this.playerGrounded = false;
    }
    this.playerVelocityY -= 19 * delta;
    this.player.position.y += this.playerVelocityY * delta;
    if (this.player.position.y <= 0) {
      this.player.position.y = 0;
      this.playerVelocityY = 0;
      this.playerGrounded = true;
    }
    this.player.position.x = clamp(this.player.position.x, -235, 235);
    this.player.position.z = clamp(this.player.position.z, -235, 235);
  }

  updateCamera(delta) {
    const target = this.isDriving ? this.car.position : this.player.position;
    const distance = this.isDriving ? 10 : 7;
    const height = this.isDriving ? 4.5 : 3.4;
    const offset = new THREE.Vector3(
      Math.sin(this.cameraYaw) * distance,
      height + this.cameraPitch * 5,
      Math.cos(this.cameraYaw) * distance
    );
    const desired = target.clone().add(offset);
    this.camera.position.lerp(desired, 1 - Math.exp(-7 * delta));
    this.camera.lookAt(target.x, target.y + (this.isDriving ? 1.1 : 1.5), target.z);
  }

  updateMission() {
    if (!this.mission.started || this.mission.isComplete) return;
    const current = MISSION.objectives.find(o => !this.mission.isObjectiveComplete(o.id));
    if (!current) return;
    const position = this.isDriving ? this.car.position : this.player.position;
    if (position.distanceTo(current.position) < 5) {
      this.mission.complete(current.id);
      this.toast(`Objective complete: ${current.title}`);
      const next = MISSION.objectives.find(o => !this.mission.isObjectiveComplete(o.id));
      if (next) this.missionMarker.position.copy(next.position);
      else this.missionMarker.visible = false;
      this.updateMissionUI();
    }
  }

  updateMissionUI() {
    const current = MISSION.objectives.find(o => !this.mission.isObjectiveComplete(o.id));
    this.ui.missionTitle.textContent = MISSION.title;
    this.ui.missionDescription.textContent = this.mission.isComplete
      ? "Job complete. More stories are coming."
      : current ? current.title : MISSION.description;
    this.ui.progress.style.width = `${(this.mission.count / this.mission.total) * 100}%`;
    this.ui.objectiveCount.textContent = `${this.mission.count} / ${this.mission.total} OBJECTIVES`;
    this.ui.startMission.textContent = this.mission.started ? "MISSION ACTIVE" : "START MISSION";
    this.ui.startMission.disabled = this.mission.started;
    this.ui.missionList.innerHTML = "";
    MISSION.objectives.forEach(o => {
      const row = document.createElement("div");
      row.className = "mission-item";
      const done = this.mission.isObjectiveComplete(o.id);
      row.textContent = `${done ? "✓" : "○"}  ${o.title}`;
      if (done) row.classList.add("done");
      this.ui.missionList.appendChild(row);
    });
  }

  updateHUD() {
    this.ui.health.textContent = `${Math.round(this.health)}`;
    this.ui.healthMeter.style.width = `${this.health}%`;
    this.ui.stamina.textContent = `${Math.round(this.stamina)}`;
    this.ui.staminaMeter.style.width = `${this.stamina}%`;
    this.ui.vehicle.textContent = this.isDriving ? "COUPE" : "ON FOOT";
    this.ui.worldTime.textContent = formatWorldTime(this.worldHours);
    this.ui.location.textContent = this.player.position.z < -60 ? "WATERFRONT" : "DOWNTOWN";
  }

  updateWorld(delta) {
    this.worldHours = (this.worldHours + delta * 0.025) % 24;
    const daylight = Math.max(0.12, Math.sin((this.worldHours - 6) / 12 * Math.PI));
    this.sun.intensity = 0.35 + daylight * 2.1;
    this.scene.fog.color.setHSL(0.56, 0.22, 0.42 + daylight * 0.18);
    this.scene.background.copy(this.scene.fog.color);
  }

  drawMinimap() {
    const ctx = this.ui.minimap.getContext("2d");
    const w = this.ui.minimap.width, h = this.ui.minimap.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#111923";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#53616b";
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const p = 12 + i * 39;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
    const p = this.isDriving ? this.car.position : this.player.position;
    const mx = clamp(w / 2 + p.x * 0.31, 5, w - 5);
    const my = clamp(h / 2 + p.z * 0.31, 5, h - 5);
    ctx.fillStyle = "#ff5b64";
    ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
    if (this.missionMarker.visible) {
      const m = this.missionMarker.position;
      ctx.fillStyle = "#ffcb57";
      ctx.beginPath(); ctx.arc(w / 2 + m.x * 0.31, h / 2 + m.z * 0.31, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  save() {
    const position = this.isDriving ? this.car.position : this.player.position;
    const data = {
      schemaVersion: 1,
      playerPosition: position.toArray(),
      mission: this.mission.serialize(),
      isDriving: this.isDriving,
      worldHours: this.worldHours
    };
    try {
      localStorage.setItem("vice-city-engine-save", JSON.stringify(data));
      this.toast("Progress saved in this browser.");
    } catch {
      this.toast("Save failed. Browser storage may be unavailable.");
    }
  }

  load() {
    const raw = localStorage.getItem("vice-city-engine-save");
    const data = safeParseSave(raw);
    if (!data) return false;
    const position = new THREE.Vector3(...data.playerPosition);
    if (![position.x, position.y, position.z].every(Number.isFinite)) return false;
    this.player.position.copy(position);
    if (data.mission) this.mission.restore(data.mission);
    if (Number.isFinite(data.worldHours)) this.worldHours = data.worldHours;
    this.isDriving = Boolean(data.isDriving);
    this.player.visible = !this.isDriving;
    if (this.isDriving) this.car.position.copy(position);
    const nextObjective = MISSION.objectives.find(o => !this.mission.isObjectiveComplete(o.id));
    this.missionMarker.visible = Boolean(nextObjective);
    if (nextObjective) this.missionMarker.position.copy(nextObjective.position);
    this.updateMissionUI();
    this.updateHUD();
    return true;
  }

  resetSave() {
    localStorage.removeItem("vice-city-engine-save");
    this.mission = new MissionProgress(MISSION);
    this.player.position.set(0, 0, 5);
    this.car.position.set(3.5, 0, 5);
    this.isDriving = false;
    this.player.visible = true;
    this.missionMarker.visible = true;
    this.missionMarker.position.copy(MISSION.objectives[0].position);
    this.updateMissionUI();
    this.updateHUD();
    this.toast("Local save reset.");
  }

  toast(message) {
    this.ui.toast.textContent = message;
    this.ui.toast.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.ui.toast.classList.remove("show"), 2400);
  }

  resize() {
    const width = window.innerWidth, height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.05);
    if (!this.paused) {
      this.updatePlayer(delta);
      this.updateCamera(delta);
      this.updateMission();
      this.updateWorld(delta);
      this.updateHUD();
      this.drawMinimap();
    }
    this.renderer.render(this.scene, this.camera);
  }
}
