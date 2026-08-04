const demoRows = [
  [575, .82, 16.8, 18.15, 18.35, 241, 4120, -.18, 17.7, .30, .32, 189, 6640],
  [580, .74, 16.5, 13.75, 13.91, 392, 7110, -.25, 17.1, .49, .52, 648, 8915],
  [585, .64, 16.2, 9.78, 9.91, 1140, 10672, -.34, 16.7, .78, .81, 901, 13944],
  [590, .54, 15.9, 6.55, 6.67, 2804, 18430, -.44, 16.3, 1.34, 1.38, 3201, 22018],
  [592, .50, 15.8, 5.37, 5.48, 5021, 25438, -.48, 16.2, 1.78, 1.82, 4748, 19880],
  [595, .43, 15.7, 3.94, 4.03, 3980, 17850, -.55, 16.0, 2.62, 2.68, 4210, 20014],
  [600, .33, 15.5, 2.22, 2.28, 2441, 13560, -.65, 15.8, 4.44, 4.53, 2053, 18995],
  [605, .24, 15.4, 1.14, 1.18, 901, 9124, -.74, 15.8, 7.11, 7.22, 786, 12020],
  [610, .16, 15.6, .53, .57, 320, 6877, -.82, 16.0, 10.72, 10.88, 382, 7599]
];
const ideas = [
  { strategy: 'Credit spread', tag: 'High probability', title: 'Bull put spread', legs: 'Sell 585P · Buy 580P', metrics: [['Credit', '$1.18'], ['Max risk', '$382'], ['POP', '74%']] },
  { strategy: 'Iron condor', tag: 'Neutral', title: 'Defined-risk range', legs: '580P / 585P · 600C / 605C', metrics: [['Credit', '$1.96'], ['Max risk', '$304'], ['POP', '63%']] },
  { strategy: 'Calendar', tag: 'Long vega', title: 'Put calendar', legs: 'Buy Aug 21 590P · Sell Aug 07 590P', metrics: [['Debit', '$1.45'], ['B/E', '$588.55'], ['IV edge', '+4.2%']] }
];
const body = document.querySelector('#chainBody');
function fmt(n) { return Number(n).toFixed(2); }
function renderRows(rows = demoRows) {
  body.innerHTML = rows.map(row => {
    const [strike, cd, civ, cb, ca, cv, coi, pd, piv, pb, pa, pv, poi] = row;
    const atm = Math.abs(strike - 592) <= 2 ? 'atm' : '';
    return `<tr class="${atm}"><td class="delta-call">${cd.toFixed(2)}</td><td>${fmt(civ)}%</td><td>${fmt(cb)}</td><td>${fmt(ca)}</td><td class="liquid-mark">${cv.toLocaleString()} / ${coi.toLocaleString()}</td><td>${strike}</td><td class="delta-put">${pd.toFixed(2)}</td><td>${fmt(piv)}%</td><td>${fmt(pb)}</td><td>${fmt(pa)}</td><td class="liquid-mark">${pv.toLocaleString()} / ${poi.toLocaleString()}</td></tr>`;
  }).join('');
}
function renderIdeas() {
  const template = document.querySelector('#ideaTemplate'); const target = document.querySelector('#ideaGrid');
  ideas.forEach(idea => { const node = template.content.cloneNode(true); node.querySelector('.strategy').textContent = idea.strategy; node.querySelector('.tag').textContent = idea.tag; node.querySelector('h3').textContent = idea.title; node.querySelector('.legs').textContent = idea.legs; node.querySelector('.idea-metrics').innerHTML = idea.metrics.map(([label, value]) => `<div class="metric"><span>${label}</span><b>${value}</b></div>`).join(''); target.append(node); });
}
async function loadChain() {
  const symbol = document.querySelector('#symbolInput').value.trim().toUpperCase() || 'SPY';
  document.querySelector('#symbolInput').value = symbol; document.querySelector('#chainSymbol').textContent = symbol;
  const status = document.querySelector('#sourceStatus'); status.textContent = 'Refreshing...';
  try {
    const response = await fetch(`/api/chain?symbol=${encodeURIComponent(symbol)}`);
    if (!response.ok) throw new Error('API unavailable');
    const data = await response.json();
    if (!data.rows?.length) throw new Error('No usable rows');
    renderRows(data.rows); status.textContent = data.source || 'Tastytrade API';
    if (data.underlying) document.querySelector('#underlyingPrice').textContent = Number(data.underlying).toFixed(2);
  } catch { renderRows(); status.textContent = 'Demo market data'; }
}
renderRows(); renderIdeas();
const connectionButton = document.querySelector('#connectionButton');
const connectDialog = document.querySelector('#connectDialog');
const connectForm = document.querySelector('#connectForm');
const connectionLabel = document.querySelector('#connectionLabel');
const connectionError = document.querySelector('#connectionError');
const connectSubmit = document.querySelector('#connectSubmit');
function setConnectionState(connected, user) {
  connectionLabel.textContent = connected ? `Sandbox: ${user?.username || 'connected'}` : 'Connect sandbox';
}
async function loadConnectionState() {
  try { const response = await fetch('/api/health'); const state = await response.json(); setConnectionState(state.configured, state.user); }
  catch { setConnectionState(false); }
}
connectionButton.addEventListener('click', () => { connectionError.textContent = ''; connectDialog.showModal(); });
connectForm.addEventListener('submit', async event => {
  event.preventDefault(); connectionError.textContent = ''; connectSubmit.disabled = true; connectSubmit.textContent = 'Connecting...';
  try {
    const response = await fetch('/api/tasty/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: document.querySelector('#tastyLogin').value, password: document.querySelector('#tastyPassword').value }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to connect.');
    document.querySelector('#tastyPassword').value = ''; setConnectionState(true, result.user); connectDialog.close();
  } catch (error) { connectionError.textContent = error.message; }
  finally { connectSubmit.disabled = false; connectSubmit.textContent = 'Connect sandbox'; }
});
loadConnectionState();
document.querySelector('#refreshButton').addEventListener('click', loadChain);
document.querySelector('#symbolInput').addEventListener('keydown', event => { if (event.key === 'Enter') loadChain(); });
document.querySelector('#liquidOnly').addEventListener('change', event => { if (!event.target.checked) renderRows(demoRows); });
document.addEventListener('keydown', event => { if (event.key === '/' && document.activeElement.tagName !== 'INPUT') { event.preventDefault(); document.querySelector('#symbolInput').focus(); } });
