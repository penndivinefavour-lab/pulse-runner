import { CONFIG } from './config.js';

const BANK_KEY = 'pulse_runner_bank_v2';
const SKINS_KEY = 'pulse_runner_skins_v2';
const EQUIP_KEY = 'pulse_runner_equip_v2';
const MISSION_KEY = 'pulse_runner_mission_idx_v2';

export class ShopStore {
  constructor() {
    this.bank = Number(localStorage.getItem(BANK_KEY) || 0);
    try {
      const saved = JSON.parse(localStorage.getItem(SKINS_KEY) || '["pulse"]');
      this.unlocked = Array.isArray(saved) ? new Set(saved) : new Set(['pulse']);
    } catch {
      this.unlocked = new Set(['pulse']);
    }
    this.unlocked.add('pulse');
    this.equipped = localStorage.getItem(EQUIP_KEY) || 'pulse';
    if (!this.unlocked.has(this.equipped)) this.equipped = 'pulse';
    this.missionIdx = Number(localStorage.getItem(MISSION_KEY) || 0) % CONFIG.missions.length;
  }

  save() {
    localStorage.setItem(BANK_KEY, String(this.bank));
    localStorage.setItem(SKINS_KEY, JSON.stringify([...this.unlocked]));
    localStorage.setItem(EQUIP_KEY, this.equipped);
    localStorage.setItem(MISSION_KEY, String(this.missionIdx));
  }

  addShards(n) {
    if (n <= 0) return;
    this.bank += Math.floor(n);
    this.save();
  }

  getSkin() {
    return CONFIG.skins.find((s) => s.id === this.equipped) || CONFIG.skins[0];
  }

  unlockOrEquip(skinId) {
    const skin = CONFIG.skins.find((s) => s.id === skinId);
    if (!skin) return { ok: false, reason: 'missing' };
    if (this.unlocked.has(skin.id)) {
      this.equipped = skin.id;
      this.save();
      return { ok: true, action: 'equipped', skin };
    }
    if (this.bank < skin.cost) {
      return { ok: false, reason: 'funds', need: skin.cost - this.bank };
    }
    this.bank -= skin.cost;
    this.unlocked.add(skin.id);
    this.equipped = skin.id;
    this.save();
    return { ok: true, action: 'bought', skin };
  }

  getMission() {
    return CONFIG.missions[this.missionIdx % CONFIG.missions.length];
  }

  evaluateRunMission(stats) {
    const m = this.getMission();
    const val = Math.floor(stats[m.key] || 0);
    if (val >= m.target) {
      this.bank += m.reward;
      this.missionIdx = (this.missionIdx + 1) % CONFIG.missions.length;
      this.save();
      return { completed: true, mission: m, next: this.getMission() };
    }
    return { completed: false, mission: m, progress: Math.min(val, m.target) };
  }
}
