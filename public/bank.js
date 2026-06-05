// ══════════════════════════════════════════════
//  KhmerBank v2 — MySQL-backed, API-driven UI
// ══════════════════════════════════════════════

const API = '/api/accounts';

// ── State ─────────────────────────────────────
let accounts       = [];      // loaded from server
let activeStatement = null;   // account id currently shown

// ── Prototype models (mirrors server logic) ───

function BankAccount(data) {
  this.id           = data.id;
  this.owner        = data.owner;
  this.number       = data.number;
  this.type         = data.type;
  this.balance      = parseFloat(data.balance);
  this.interestRate = parseFloat(data.interest_rate || 0);
}

BankAccount.prototype.getBalance = function() { return this.balance; };

function SavingsAccount(data) {
  BankAccount.call(this, data);
}
SavingsAccount.prototype = Object.create(BankAccount.prototype);
SavingsAccount.prototype.constructor = SavingsAccount;
SavingsAccount.prototype.isSavings = function() { return true; };


// ── Utility ───────────────────────────────────

function fmt(n) {
  return '$' + parseFloat(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function setDBStatus(ok) {
  const el = document.getElementById('db-status');
  el.className = 'db-status ' + (ok ? 'online' : 'offline');
  el.innerHTML = `<span class="dot"></span> ${ok ? 'MySQL Connected' : 'DB Offline — retrying'}`;
}


// ── API helpers ───────────────────────────────

async function apiFetch(url, opts = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Server error');
    return data;
  } catch (err) {
    throw err;
  }
}


// ── Bootstrap ─────────────────────────────────

async function init() {
  try {
    const raw = await apiFetch(API);
    setDBStatus(true);
    accounts = raw.map(d => d.type === 'savings' ? new SavingsAccount(d) : new BankAccount(d));
    renderCards();
    if (accounts.length) {
      activeStatement = accounts[0].id;
      renderStatementTabs();
      loadStatement(accounts[0].id);
    }
  } catch (err) {
    setDBStatus(false);
    // Fallback to in-memory demo data so UI is never broken
    accounts = [
      new BankAccount({ id: 1, number: 'ACC-001', owner: 'Vanna', type: 'checking', balance: 1000, interest_rate: 0 }),
      new SavingsAccount({ id: 2, number: 'ACC-002', owner: 'Vanna', type: 'savings', balance: 500, interest_rate: 0.03 }),
    ];
    renderCards();
    renderStatementTabs();
  }
}


// ── Render cards ──────────────────────────────

function renderCards() {
  const grid = document.getElementById('accounts-grid');
  grid.innerHTML = '';

  accounts.forEach((acc, idx) => {
    const isSavings = acc.type === 'savings';
    const card = document.createElement('div');
    card.className = 'account-card' + (isSavings ? ' savings' : '');
    card.id = 'card-' + acc.id;
    card.style.animationDelay = (idx * 0.1) + 's';

    card.innerHTML = `
      <div class="card-tag">
        ${isSavings ? 'Savings' : 'Checking'}
        ${isSavings ? `<span class="interest-badge">${(acc.interestRate * 100).toFixed(0)}% APY</span>` : ''}
      </div>
      <div class="card-number">${acc.number}</div>
      <div class="card-owner">${acc.owner}</div>
      <div class="balance-label">Available Balance</div>
      <div class="balance-amount" id="bal-${acc.id}">${fmt(acc.getBalance())}</div>
      <div class="card-actions">
        <input type="number" id="inp-${acc.id}" placeholder="Enter amount" min="1" step="0.01" />
        <div class="btn-row">
          <button class="btn-dep" onclick="actDeposit(${acc.id})">Deposit</button>
          <button class="btn-wd"  onclick="actWithdraw(${acc.id})">Withdraw</button>
        </div>
        ${isSavings ? `<button class="btn-interest" onclick="actInterest(${acc.id})">✦ Apply Interest</button>` : ''}
      </div>
      <div class="msg" id="msg-${acc.id}"></div>
    `;
    grid.appendChild(card);
  });
}


// ── Statement ─────────────────────────────────

function renderStatementTabs() {
  const tabs = document.getElementById('statement-tabs');
  tabs.innerHTML = '';
  accounts.forEach(acc => {
    const btn = document.createElement('button');
    btn.className = 'stab' + (acc.id === activeStatement ? ' active' : '');
    btn.textContent = acc.type.charAt(0).toUpperCase() + acc.type.slice(1) + ' Statement';
    btn.onclick = () => switchStatement(acc.id);
    tabs.appendChild(btn);
  });
}

async function loadStatement(accId) {
  const body = document.getElementById('statement-body');
  const foot = document.getElementById('statement-footer');
  body.innerHTML = '<div class="empty-state loading-pulse">Loading transactions…</div>';

  try {
    const txs = await apiFetch(`${API}/${accId}/transactions`);
    const acc = accounts.find(a => a.id === accId);

    if (!txs.length) {
      body.innerHTML = '<div class="empty-state">No transactions yet — make a deposit or withdrawal.</div>';
      foot.innerHTML = '';
      return;
    }

    body.innerHTML = txs.map((tx, i) => {
      const sign = tx.type === 'withdraw' ? '-' : '+';
      const cls  = tx.type === 'withdraw' ? 'neg' : 'pos';
      const date = new Date(tx.created_at).toLocaleString();
      return `
        <div class="tx-row" style="animation-delay:${i * 0.03}s">
          <span class="tx-index">${txs.length - i}</span>
          <span class="tx-type">${tx.type}${tx.note ? ` <em>${tx.note}</em>` : ''}</span>
          <span class="tx-date">${date}</span>
          <span class="tx-amt ${cls}">${sign}${fmt(tx.amount)}</span>
        </div>`;
    }).join('');

    foot.innerHTML = acc
      ? `<span>${acc.owner} · ${acc.number}</span>
         <span>Balance: <strong style="color:var(--gold2)">${fmt(acc.getBalance())}</strong></span>`
      : '';
  } catch {
    body.innerHTML = '<div class="empty-state">Could not load transactions (offline mode).</div>';
  }
}

function switchStatement(accId) {
  activeStatement = accId;
  renderStatementTabs();
  loadStatement(accId);
}


// ── Balance UI ────────────────────────────────

function updateBalanceUI(accId, newBalance) {
  const acc = accounts.find(a => a.id === accId);
  if (acc) acc.balance = parseFloat(newBalance);

  const el = document.getElementById('bal-' + accId);
  if (!el) return;
  el.textContent = fmt(newBalance);
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function showMsg(accId, text, type) {
  const el = document.getElementById('msg-' + accId);
  if (!el) return;
  el.textContent = text;
  el.className = 'msg ' + type;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.className = 'msg'; }, 2800);
}

function getInput(accId) {
  const inp = document.getElementById('inp-' + accId);
  const val = parseFloat(inp.value);
  if (!val || val <= 0) {
    showMsg(accId, '⚠ Enter a valid amount', 'err');
    return null;
  }
  inp.value = '';
  return val;
}


// ── Actions ───────────────────────────────────

async function actDeposit(accId) {
  const amount = getInput(accId);
  if (!amount) return;
  try {
    const data = await apiFetch(`${API}/${accId}/deposit`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
    updateBalanceUI(accId, data.balance);
    showMsg(accId, `✅ Deposited ${fmt(amount)}`, 'ok');
    if (activeStatement === accId) loadStatement(accId);
  } catch (err) {
    showMsg(accId, `❌ ${err.message}`, 'err');
  }
}

async function actWithdraw(accId) {
  const amount = getInput(accId);
  if (!amount) return;
  try {
    const data = await apiFetch(`${API}/${accId}/withdraw`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
    updateBalanceUI(accId, data.balance);
    showMsg(accId, `✅ Withdrew ${fmt(amount)}`, 'ok');
    if (activeStatement === accId) loadStatement(accId);
  } catch (err) {
    showMsg(accId, `❌ ${err.message}`, 'err');
  }
}

async function actInterest(accId) {
  try {
    const data = await apiFetch(`${API}/${accId}/interest`, { method: 'POST' });
    updateBalanceUI(accId, data.balance);
    showMsg(accId, `📈 Interest applied: +${fmt(data.interest)}`, 'ok');
    if (activeStatement === accId) loadStatement(accId);
  } catch (err) {
    showMsg(accId, `❌ ${err.message}`, 'err');
  }
}


// ── Start ─────────────────────────────────────
init();
