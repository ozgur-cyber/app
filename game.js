const STORAGE_KEY = 'crystal-kingdom-save';
const PRESTIGE_GOAL = 100000;

const upgrades = [
  { id: 'pickaxe', name: 'Parlak Kazma', description: 'Her tıklama daha fazla kristal verir.', baseCost: 15, basePower: 1, type: 'click' },
  { id: 'miner', name: 'Madenci', description: 'Sen izlerken otomatik kristal çıkarır.', baseCost: 50, basePower: 1, type: 'passive' },
  { id: 'cart', name: 'Maden Arabası', description: 'Pasif üretimi hızlıca büyütür.', baseCost: 350, basePower: 8, type: 'passive' },
  { id: 'golem', name: 'Kristal Golem', description: 'Geç oyunda güçlü otomatik üretim sağlar.', baseCost: 2200, basePower: 42, type: 'passive' },
];

let state = loadGame();
let lastTick = Date.now();

const crystalCount = document.querySelector('#crystal-count');
const perSecond = document.querySelector('#per-second');
const clickPower = document.querySelector('#click-power');
const mineButton = document.querySelector('#mine-button');
const upgradesContainer = document.querySelector('#upgrades');
const floatingText = document.querySelector('#floating-text');
const prestigeButton = document.querySelector('#prestige-button');
const prestigeBar = document.querySelector('#prestige-bar');
const prestigePercent = document.querySelector('#prestige-percent');
const resetButton = document.querySelector('#reset-button');

function defaultState() {
  return {
    crystals: 0,
    lifetimeCrystals: 0,
    prestige: 0,
    levels: Object.fromEntries(upgrades.map((upgrade) => [upgrade.id, 0])),
    savedAt: Date.now(),
  };
}

function loadGame() {
  const rawSave = localStorage.getItem(STORAGE_KEY);
  if (!rawSave) return defaultState();

  const save = { ...defaultState(), ...JSON.parse(rawSave) };
  const offlineSeconds = Math.min(7200, Math.max(0, (Date.now() - save.savedAt) / 1000));
  const offlineGain = getPassiveIncome(save) * offlineSeconds;
  save.crystals += offlineGain;
  save.lifetimeCrystals += offlineGain;
  return save;
}

function saveGame() {
  state.savedAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function prestigeMultiplier(currentState = state) {
  return 1 + currentState.prestige * 0.25;
}

function getClickPower(currentState = state) {
  const pickaxeLevel = currentState.levels.pickaxe ?? 0;
  return (1 + pickaxeLevel) * prestigeMultiplier(currentState);
}

function getPassiveIncome(currentState = state) {
  return upgrades
    .filter((upgrade) => upgrade.type === 'passive')
    .reduce((total, upgrade) => total + (currentState.levels[upgrade.id] ?? 0) * upgrade.basePower, 0) * prestigeMultiplier(currentState);
}

function getCost(upgrade) {
  return Math.floor(upgrade.baseCost * Math.pow(1.18, state.levels[upgrade.id] ?? 0));
}

function formatNumber(value) {
  return Intl.NumberFormat('tr-TR', { maximumFractionDigits: value >= 100 ? 0 : 1 }).format(value);
}

function render() {
  crystalCount.textContent = formatNumber(state.crystals);
  perSecond.textContent = `${formatNumber(getPassiveIncome())}/sn`;
  clickPower.textContent = formatNumber(getClickPower());

  const progress = Math.min(100, (state.lifetimeCrystals / PRESTIGE_GOAL) * 100);
  prestigeBar.style.width = `${progress}%`;
  prestigePercent.textContent = `${Math.floor(progress)}%`;
  prestigeButton.disabled = state.lifetimeCrystals < PRESTIGE_GOAL;

  upgradesContainer.innerHTML = upgrades.map((upgrade) => {
    const cost = getCost(upgrade);
    const level = state.levels[upgrade.id] ?? 0;
    const powerLabel = upgrade.type === 'click' ? `+${formatNumber(upgrade.basePower)} tık gücü` : `+${formatNumber(upgrade.basePower * prestigeMultiplier())}/sn`;
    return `
      <article class="upgrade-card">
        <div>
          <h3>${upgrade.name} <small>Seviye ${level}</small></h3>
          <p class="upgrade-meta">${upgrade.description}</p>
          <p class="upgrade-meta">Etki: ${powerLabel}</p>
        </div>
        <button class="upgrade-button" type="button" data-upgrade="${upgrade.id}" ${state.crystals < cost ? 'disabled' : ''}>
          ${formatNumber(cost)} kristal
        </button>
      </article>
    `;
  }).join('');
}

function addCrystals(amount) {
  state.crystals += amount;
  state.lifetimeCrystals += amount;
}

mineButton.addEventListener('click', () => {
  const gained = getClickPower();
  addCrystals(gained);
  floatingText.textContent = `+${formatNumber(gained)} kristal!`;
  render();
});

upgradesContainer.addEventListener('click', (event) => {
  const button = event.target.closest('[data-upgrade]');
  if (!button) return;

  const upgrade = upgrades.find((item) => item.id === button.dataset.upgrade);
  const cost = getCost(upgrade);
  if (state.crystals < cost) return;

  state.crystals -= cost;
  state.levels[upgrade.id] += 1;
  render();
});

prestigeButton.addEventListener('click', () => {
  if (state.lifetimeCrystals < PRESTIGE_GOAL) return;
  state = { ...defaultState(), prestige: state.prestige + 1 };
  floatingText.textContent = `Prestij ${state.prestige}: üretim kalıcı olarak arttı!`;
  render();
  saveGame();
});

resetButton.addEventListener('click', () => {
  if (!confirm('Tüm ilerlemeyi silmek istediğine emin misin?')) return;
  state = defaultState();
  saveGame();
  render();
});

setInterval(() => {
  const now = Date.now();
  const seconds = (now - lastTick) / 1000;
  lastTick = now;
  addCrystals(getPassiveIncome() * seconds);
  render();
}, 1000);

setInterval(saveGame, 5000);
window.addEventListener('beforeunload', saveGame);

render();
