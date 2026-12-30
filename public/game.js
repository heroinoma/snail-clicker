const COINS_PER_CLICK = 10;
const STORAGE_KEY = 'snail-wallet-coins';
const HISTORY_KEY = 'snail-wallet-history';
const CLICKS_KEY = 'snail-wallet-total-clicks';
const TIME_KEY = 'snail-wallet-time-spent';
const MAX_TX_KEY = 'snail-wallet-max-tx';
const SPACE_PROFILE_KEY = 'snail-wallet-spaceten-profile';

const coinsEl = document.getElementById('coins');
const snailEl = document.getElementById('snail');
const historyEl = document.getElementById('history');
const stage = document.querySelector('.stage');
const txPanel = document.getElementById('txPanel');
const txToggle = document.getElementById('txToggle');

const settingsOpenBtn = document.getElementById('settingsOpen');
const settingsView = document.getElementById('settingsView');
const settingsCloseBtn = document.getElementById('settingsClose');
const totalClicksEl = document.getElementById('totalClicks');

const profileOpenBtn = document.getElementById('profileOpen');
const profileView = document.getElementById('profileView');
const profileCloseBtn = document.getElementById('profileClose');

const timeSpentEl = document.getElementById('timeSpent');
const profileApplesEl = document.getElementById('profileApples');
const maxTxEl = document.getElementById('maxTx');
const profileClicksEl = document.getElementById('profileClicks');

const spaceAvatarEl = document.getElementById('spaceAvatar');
const spaceNameEl = document.getElementById('spaceName');
const spaceSubEl = document.getElementById('spaceSub');

const resetBtn = document.getElementById('reset');
const resetModal = document.getElementById('resetModal');
const resetCancelBtn = document.getElementById('resetCancel');
const resetConfirmBtn = document.getElementById('resetConfirm');

const shopView = document.getElementById('shopView');
const shopOpenBtn = document.getElementById('shopOpen');
const shopCloseBtn = document.getElementById('shopClose');
const shopCoinsEl = document.getElementById('shopCoins');
const clickLevelEl = document.getElementById('clickLevel');
const autoLevelEl = document.getElementById('autoLevel');
const farmLevelEl = document.getElementById('farmLevel');
const autoStatusEl = document.getElementById('autoStatus');
const shopIncomeEl = document.getElementById('shopIncome');
const buyClickBtn = document.getElementById('buyClick');
const buyAutoBtn = document.getElementById('buyAuto');
const buyAutoLevelBtn = document.getElementById('buyAutoLevel');
const buyFarmBtn = document.getElementById('buyFarm');
const UPGRADES_KEY = 'snail-wallet-upgrades';
let upgrades = JSON.parse(localStorage.getItem(UPGRADES_KEY) || '{"click":0,"auto":false,"autoLevel":0,"farm":0}');
upgrades = { click: Number(upgrades.click)||0, auto: Boolean(upgrades.auto), autoLevel: Number(upgrades.autoLevel)||0, farm: Number(upgrades.farm)||0 };
const price = (base, level, factor) => Math.floor(base * Math.pow(factor, level));
const clickPower = () => COINS_PER_CLICK + upgrades.click * 5;
const passiveIncome = () => (upgrades.auto ? 1 + upgrades.autoLevel : 0) + upgrades.farm;
function saveUpgrades() { localStorage.setItem(UPGRADES_KEY, JSON.stringify(upgrades)); }
function purchase(cost, apply) {
  if (coins < cost) return;
  coins -= cost; apply(); save(); saveUpgrades(); renderCoins(); renderProfile(); renderShop();
}
function renderShop() {
  if (!shopView) return;
  const clickCost = price(50, upgrades.click, 1.65);
  const autoCost = 250;
  const autoLevelCost = price(120, upgrades.autoLevel, 1.7);
  const farmCost = price(100, upgrades.farm, 1.7);
  shopCoinsEl.textContent = coins;
  clickLevelEl.textContent = upgrades.click;
  autoLevelEl.textContent = upgrades.autoLevel;
  farmLevelEl.textContent = upgrades.farm;
  autoStatusEl.textContent = upgrades.auto ? 'Куплен · работает автоматически' : 'Открывает автоматический сбор яблок';
  buyClickBtn.textContent = clickCost + ' 🍎'; buyClickBtn.disabled = coins < clickCost;
  buyAutoBtn.textContent = upgrades.auto ? 'Куплен' : autoCost + ' 🍎'; buyAutoBtn.disabled = upgrades.auto || coins < autoCost;
  buyAutoLevelBtn.textContent = upgrades.auto ? autoLevelCost + ' 🍎' : 'Сначала купи'; buyAutoLevelBtn.disabled = !upgrades.auto || coins < autoLevelCost;
  buyFarmBtn.textContent = farmCost + ' 🍎'; buyFarmBtn.disabled = coins < farmCost;
  shopIncomeEl.textContent = 'Пассивный доход: ' + passiveIncome() + ' 🍎/сек';
}
function setShopOpen(open) {
  shopView.hidden = !open;
  if (open) { settingsView.hidden = true; profileView.hidden = true; renderShop(); }
}
shopOpenBtn.addEventListener('click', () => setShopOpen(true));
shopCloseBtn.addEventListener('click', () => setShopOpen(false));
buyClickBtn.addEventListener('click', () => purchase(price(50, upgrades.click, 1.65), () => upgrades.click++));
buyAutoBtn.addEventListener('click', () => purchase(250, () => { upgrades.auto = true; }));
buyAutoLevelBtn.addEventListener('click', () => purchase(price(120, upgrades.autoLevel, 1.7), () => upgrades.autoLevel++));
buyFarmBtn.addEventListener('click', () => purchase(price(100, upgrades.farm, 1.7), () => upgrades.farm++));


let coins = Number(localStorage.getItem(STORAGE_KEY)) || 0;
let history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
let totalClicks = Number(localStorage.getItem(CLICKS_KEY)) || 0;
let timeSpent = Number(localStorage.getItem(TIME_KEY)) || 0;
let maxTx = Number(localStorage.getItem(MAX_TX_KEY)) || 0;
let spaceProfile = JSON.parse(localStorage.getItem(SPACE_PROFILE_KEY) || 'null');

function save() {
  localStorage.setItem(STORAGE_KEY, String(coins));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
  localStorage.setItem(CLICKS_KEY, String(totalClicks));
  localStorage.setItem(TIME_KEY, String(timeSpent));
  localStorage.setItem(MAX_TX_KEY, String(maxTx));
}

function renderCoins() {
  coinsEl.textContent = coins;
  if (shopView && !shopView.hidden) renderShop();
}

function formatTime(minutes) {
  if (minutes < 1) return 'меньше минуты';
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

function renderProfile() {
  if (totalClicksEl) totalClicksEl.textContent = totalClicks;
  if (profileClicksEl) profileClicksEl.textContent = totalClicks;
  if (profileApplesEl) profileApplesEl.textContent = `${coins} 🍎`;
  if (maxTxEl) maxTxEl.textContent = `${maxTx} 🍎`;
  if (timeSpentEl) timeSpentEl.textContent = formatTime(timeSpent);

  if (spaceProfile) {
    spaceNameEl.textContent = spaceProfile.display_name || spaceProfile.username || 'SpaceTen';
    spaceSubEl.textContent = spaceProfile.username ? `@${spaceProfile.username}` : 'Подключено';
    if (spaceProfile.avatar_url) {
      spaceAvatarEl.innerHTML = `<img src="${spaceProfile.avatar_url}" alt="">`;
    }
  } else {
    spaceNameEl.textContent = 'Аккаунт SpaceTen';
    spaceSubEl.textContent = 'Не подключено';
    spaceAvatarEl.textContent = '👤';
  }
}

function renderHistory() {
  historyEl.innerHTML = '';
  if (!history.length) {
    historyEl.innerHTML =
      '<div class="tx-item"><span class="who" style="color:rgba(255,255,255,0.45)">Пока пусто</span></div>';
    return;
  }
  history.forEach(item => {
    const row = document.createElement('div');
    row.className = 'tx-item';
    row.innerHTML =
      `<span class="who">${item.label}</span><span class="amount">+${item.amount} 🍎</span>`;
    historyEl.appendChild(row);
  });
}

function addHistory(label, amount) {
  history.unshift({ label, amount });
  history = history.slice(0, 30);
  if (amount > maxTx) maxTx = amount;
}

function floatText(text, x, y) {
  const el = document.createElement('div');
  el.className = 'float';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

/* Клик по улитке */
snailEl.addEventListener('click', (e) => {
  coins += clickPower();
  totalClicks += 1;
  renderCoins();
  renderProfile();
  addHistory('Улиточка', clickPower());
  renderHistory();
  save();
  floatText(`+${clickPower()}`, e.clientX, e.clientY - 20);
});

/* Настройки */
function setSettingsOpen(open) {
  settingsView.hidden = !open;
  if (open) {
    setProfileOpen(false);
    renderProfile();
  }
}
settingsOpenBtn.addEventListener('click', () => setSettingsOpen(true));
settingsCloseBtn.addEventListener('click', () => setSettingsOpen(false));

/* Профиль */
function setProfileOpen(open) {
  profileView.hidden = !open;
  if (open) {
    setSettingsOpen(false);
    renderProfile();
  }
}
profileOpenBtn.addEventListener('click', () => setProfileOpen(true));
profileCloseBtn.addEventListener('click', () => setProfileOpen(false));

/* Подтверждение сброса */
resetBtn.addEventListener('click', () => {
  resetModal.hidden = false;
});

resetCancelBtn.addEventListener('click', () => {
  resetModal.hidden = true;
});

resetModal.addEventListener('click', (e) => {
  if (e.target === resetModal) resetModal.hidden = true;
});

resetConfirmBtn.addEventListener('click', () => {
  coins = 0;
  history = [];
  totalClicks = 0;
  timeSpent = 0;
  maxTx = 0;
  upgrades = { click: 0, auto: false, autoLevel: 0, farm: 0 };
  localStorage.removeItem(UPGRADES_KEY);
  renderCoins();
  renderHistory();
  renderProfile();
  save();
  resetModal.hidden = true;
});

/* Транзакции */
let panelOpen = false;

function setPanelOpen(open) {
  panelOpen = open;
  txPanel.dataset.open = String(open);
  stage.dataset.panel = open ? 'open' : 'closed';
}

txToggle.addEventListener('click', () => {
  setPanelOpen(!panelOpen);
});

/* Время в игре */
setInterval(() => {
  timeSpent += 1;
  localStorage.setItem(TIME_KEY, String(timeSpent));
  if (!profileView.hidden) renderProfile();
}, 60000);

/* Пассивный доход: начисляется только пока игра открыта */
let passiveBuffer = 0;
setInterval(() => {
  const income = passiveIncome();
  if (!income) return;
  coins += income;
  passiveBuffer += income;
  renderCoins();
  if (passiveBuffer >= 10) {
    addHistory('Автосбор', passiveBuffer);
    passiveBuffer = 0;
    renderHistory();
  }
  save();
}, 1000);

/* Инициализация */
setPanelOpen(false);
renderCoins();
renderHistory();
renderProfile();