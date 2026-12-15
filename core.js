export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function formatWorldTime(hours) {
  const safe = ((Number(hours) % 24) + 24) % 24;
  const h = Math.floor(safe);
  const m = Math.floor((safe - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export class MissionProgress {
  constructor(definition) {
    if (!definition || !definition.id || !Array.isArray(definition.objectives) || definition.objectives.length === 0) {
      throw new TypeError("Mission requires an id and at least one objective.");
    }
    this.definition = definition;
    this.completed = new Set();
    this.started = false;
  }

  start() {
    this.started = true;
  }

  complete(objectiveId) {
    if (!this.started) return false;
    if (!this.definition.objectives.some(item => item.id === objectiveId)) return false;
    if (this.completed.has(objectiveId)) return false;
    this.completed.add(objectiveId);
    return true;
  }

  get count() { return this.completed.size; }
  get total() { return this.definition.objectives.length; }
  get isComplete() { return this.started && this.count === this.total; }
  isObjectiveComplete(id) { return this.completed.has(id); }

  serialize() {
    return { missionId: this.definition.id, started: this.started, completed: [...this.completed] };
  }

  restore(data) {
    if (!data || data.missionId !== this.definition.id || !Array.isArray(data.completed)) return false;
    this.started = Boolean(data.started);
    this.completed.clear();
    for (const id of data.completed) {
      if (this.definition.objectives.some(item => item.id === id)) this.completed.add(id);
    }
    return true;
  }
}

export function safeParseSave(raw) {
  if (typeof raw !== "string" || raw.length > 100_000) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schemaVersion !== 1) return null;
    if (!Array.isArray(parsed.playerPosition) || parsed.playerPosition.length !== 3 ||
        !parsed.playerPosition.every(Number.isFinite)) return null;
    return parsed;
  } catch {
    return null;
  }
}
