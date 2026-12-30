import { CONFIG } from './config.js';
import { SoundEngine } from './audio.js';
import { ShopStore } from './shop.js';
import { GameEngine } from './engine.js';

const BEST_KEY = 'pulse_runner_best_v1';
const MUTE_KEY = 'pulse_runner_mute_v1';
const MUSIC_KEY = 'pulse_runner_music_mute_v1';

const el = (id) => document.getElementById(id);

const canvas = el('game');
const hud = el('hud');
const touchBar = el('touchBar');
const titleScreen = el('titleScreen');
const pauseScreen = el('pauseScreen');
const gameOverScreen = el('gameOverScreen');
const shopScreen = el('shopScreen');

const scoreVal = el('scoreVal');
const bestVal = el('bestVal');
const comboBadge = el('comboBadge');
const shieldPill = el('shieldPill');
const magnetPill = el('magnetPill');
const titleBest = el('titleBest');
const finalScore = el('finalScore');
const finalBest = el('finalBest');
const finalShards = el('finalShards');
const newRecordPill = el('newRecordPill');
const missionBanner = el('missionBanner');
const iconSoundOn = el('iconSoundOn');
const iconSoundOff = el('iconSoundOff');
const iconMusicOn = el('iconMusicOn');
const iconMusicOff = el('iconMusicOff');

let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
let sfxMuted = localStorage.getItem(MUTE_KEY) === '1';
let musicMuted = localStorage.getItem(MUSIC_KEY) === '1';
let shopReturnTo = 'title';

const shop = new ShopStore();
const sound = new SoundEngine();
sound.setSfxMuted(sfxMuted);
sound.setMusicMuted(musicMuted);

function refreshAudioIcons() {
  iconSoundOn.classList.toggle('hidden', sfxMuted);
  iconSoundOff.classList.toggle('hidden', !sfxMuted);
  iconMusicOn.classList.toggle('hidden', musicMuted);
  iconMusicOff.classList.toggle('hidden', !musicMuted);
}

function refreshBankLabels() {
  el('titleBank').textContent = shop.bank.toLocaleString();
  el('endBank').textContent = shop.bank.toLocaleString();
  el('shopBank').textContent = shop.bank.toLocaleString();
}

function refreshBestLabels() {
  bestVal.textContent = bestScore.toLocaleString();
  titleBest.textContent = bestScore > 0 ? `BEST: ${bestScore.toLocaleString()}` : '';
}

function renderShop() {
  refreshBankLabels();
  const m = shop.getMission();
  el('missionCard').innerHTML = `<strong>NEXT MISSION · +${m.reward} ◆</strong>${m.label}`;

  const grid = el('skinGrid');
  grid.innerHTML = '';
  for (const s of CONFIG.skins) {
    const unlocked = shop.unlocked.has(s.id);
    const equipped = shop.equipped === s.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skin-card' + (equipped ? ' equipped' : '');
    const label = equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : `${s.cost} ◆`;
    btn.innerHTML = `
      <span class="swatch" style="background:${s.body};--visor:${s.visor}"></span>
      <span class="skin-info">
        <span class="skin-name">${s.name}</span>
        <span class="skin-cost${unlocked ? ' ok' : ''}">${label}</span>
      </span>`;
    btn.addEventListener('click', () => {
      sound.unlock();
      const res = shop.unlockOrEquip(s.id);
      if (res.ok) {
        game.setSkin(shop.getSkin());
        if (res.action === 'bought') sound.buy();
        else sound.nearMiss();
        el('shopMsg').textContent = res.action === 'bought' ? `Unlocked ${s.name}!` : `${s.name} equipped.`;
      } else {
        el('shopMsg').textContent = `Need ${res.need} more shards for ${s.name}.`;
      }
      renderShop();
    });
    grid.appendChild(btn);
  }
}

function setScreens(active) {
  titleScreen.classList.toggle('hidden', active !== 'title');
  pauseScreen.classList.toggle('hidden', active !== 'paused');
  gameOverScreen.classList.toggle('hidden', active !== 'gameover');
  shopScreen.classList.toggle('hidden', active !== 'shop');
  const inRun = active === 'playing' || active === 'paused';
  hud.classList.toggle('hidden', !inRun);
  touchBar.classList.toggle('hidden', active !== 'playing');
}

const game = new GameEngine(canvas, sound, {
  onHud({ score, combo, shield, magnetTimer }) {
    scoreVal.textContent = score.toLocaleString();
    if (score > bestScore) bestVal.textContent = score.toLocaleString();

    if (combo > 1) {
      comboBadge.textContent = `x${combo}`;
      comboBadge.classList.remove('hidden');
    } else {
      comboBadge.classList.add('hidden');
    }
    shieldPill.classList.toggle('hidden', !shield);
    if (magnetTimer > 0) {
      magnetPill.textContent = `M ${Math.ceil(magnetTimer)}s`;
      magnetPill.classList.remove('hidden');
    } else {
      magnetPill.classList.add('hidden');
    }
  },
  onGameOver(stats) {
    const isRecord = stats.score > bestScore;
    if (isRecord) {
      bestScore = stats.score;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    shop.addShards(stats.shards);
    const mRes = shop.evaluateRunMission(stats);
    if (mRes.completed) {
      sound.missionDone();
      missionBanner.textContent = `MISSION DONE: +${mRes.mission.reward} ◆`;
      missionBanner.classList.remove('hidden');
    } else {
      missionBanner.classList.add('hidden');
    }
    refreshBestLabels();
    refreshBankLabels();
    finalScore.textContent = stats.score.toLocaleString();
    finalBest.textContent = bestScore.toLocaleString();
    finalShards.textContent = stats.shards.toLocaleString();
    newRecordPill.classList.toggle('hidden', !isRecord);
    setScreens('gameover');
  },
});

game.setSkin(shop.getSkin());
refreshAudioIcons();
refreshBestLabels();
refreshBankLabels();
setScreens('title');
game.startLoop();

// Buttons
el('playBtn').addEventListener('click', () => {
  setScreens('playing');
  game.startGame();
});

el('retryBtn').addEventListener('click', () => {
  setScreens('playing');
  game.startGame();
});

el('restartFromPauseBtn').addEventListener('click', () => {
  setScreens('playing');
  game.startGame();
});

el('homeBtn').addEventListener('click', () => {
  game.toTitle();
  setScreens('title');
});

el('openShopTitleBtn').addEventListener('click', () => {
  sound.unlock();
  shopReturnTo = 'title';
  el('shopMsg').textContent = '';
  renderShop();
  setScreens('shop');
});

el('openShopEndBtn').addEventListener('click', () => {
  sound.unlock();
  shopReturnTo = 'gameover';
  el('shopMsg').textContent = '';
  renderShop();
  setScreens('shop');
});

el('closeShopBtn').addEventListener('click', () => {
  setScreens(shopReturnTo);
});

el('pauseBtn').addEventListener('click', () => {
  if (game.mode === 'playing') {
    game.pause();
    setScreens('paused');
  } else if (game.mode === 'paused') {
    game.resume();
    setScreens('playing');
  }
});

el('resumeBtn').addEventListener('click', () => {
  game.resume();
  setScreens('playing');
});

el('muteBtn').addEventListener('click', () => {
  sfxMuted = !sfxMuted;
  localStorage.setItem(MUTE_KEY, sfxMuted ? '1' : '0');
  sound.setSfxMuted(sfxMuted);
  if (!sfxMuted) sound.unlock();
  refreshAudioIcons();
});

el('musicBtn').addEventListener('click', () => {
  musicMuted = !musicMuted;
  localStorage.setItem(MUSIC_KEY, musicMuted ? '1' : '0');
  sound.setMusicMuted(musicMuted);
  refreshAudioIcons();
});

el('slideBtn').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  game.triggerSlide();
});

// Touch controls
let touchStartY = null;
let swiped = false;

canvas.addEventListener('pointerdown', (e) => {
  if (game.mode !== 'playing') return;
  touchStartY = e.clientY;
  swiped = false;
  game.queueJump();
});

canvas.addEventListener('pointermove', (e) => {
  if (game.mode !== 'playing' || touchStartY === null || swiped) return;
  if (e.clientY - touchStartY > 36) {
    swiped = true;
    game.triggerSlide();
  }
});

canvas.addEventListener('pointerup', () => { touchStartY = null; swiped = false; });
canvas.addEventListener('pointercancel', () => { touchStartY = null; swiped = false; });

// Keyboard support
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (game.mode === 'title' || game.mode === 'gameover') {
      setScreens('playing');
      game.startGame();
    } else if (game.mode === 'playing') {
      game.queueJump();
    }
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    game.triggerSlide();
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.mode === 'playing') {
      game.pause();
      setScreens('paused');
    } else if (game.mode === 'paused') {
      game.resume();
      setScreens('playing');
    }
  }
});

window.addEventListener('resize', () => game.resize());

// Offline PWA Service Worker v2
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
