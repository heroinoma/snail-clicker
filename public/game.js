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
  coins += COINS_PER_CLICK;
  totalClicks += 1;
  renderCoins();
  renderProfile();
  addHistory('Улиточка', COINS_PER_CLICK);
  renderHistory();
  save();
  floatText(`+${COINS_PER_CLICK}`, e.clientX, e.clientY - 20);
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

/* Инициализация */
setPanelOpen(false);
renderCoins();
renderHistory();
renderProfile();