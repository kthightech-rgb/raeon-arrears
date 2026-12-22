/* 래온 체납 불러오기 - 시작·전달 담당.
   자료는 메모리(storage.session)에 잠깐만 두었다가 래온 앱에 넘기면 지운다. 외부 서버로 보내지 않는다. */
const APP = 'https://kthightech-rgb.github.io/raeon-arrears/';
const APP_TABS = [APP, APP + 'index.html'];
const WAIT_MS = 15 * 60e3; // 시작을 누른 뒤 로그인을 기다리는 시간

const WAIT = chrome.runtime.getURL('wait.html');
const waitTabs = () => chrome.tabs.query({ url: WAIT });
const armed = async () => ((await chrome.storage.session.get('armed')).armed || 0) > Date.now();
const badge = on => { chrome.action.setBadgeText({ text: on ? '…' : '' }); chrome.action.setBadgeBackgroundColor({ color: '#b26a00' }); };
async function disarm() { await chrome.storage.session.remove('armed'); badge(false); }
async function show(tab) { await chrome.tabs.update(tab.id, { active: true }); await chrome.windows.update(tab.windowId, { focused: true }); }

async function start() {
  await chrome.storage.session.set({ armed: Date.now() + WAIT_MS }); badge(true);
  /* 이미 로그인된 XpERP 탭이 있으면 거기서 바로 가져온다. (설치 전에 열어 둔 탭은 답이 없다) */
  const tabs = (await chrome.tabs.query({ url: 'https://*.xperp.co.kr/*' })).sort((a, b) => (b.active - a.active) || ((b.lastAccessed || 0) - (a.lastAccessed || 0)));
  const probes = await Promise.all(tabs.map(t => chrome.tabs.sendMessage(t.id, { t: 'probe' }).catch(() => null)));
  const i = probes.findIndex(r => r && r.ready);
  if (i >= 0) { await chrome.tabs.sendMessage(tabs[i].id, { t: 'start' }); await show(tabs[i]); return; }
  /* 없으면 안내 화면을 띄우고 기다린다. XpHUB로 로그인해 XpERP가 크롬에 열리면 xperp.js가 알아서 시작한다. */
  const w = (await waitTabs())[0]; if (w) await show(w); else await chrome.tabs.create({ url: WAIT });
}
async function web() {
  const { host } = await chrome.storage.local.get('host');
  await chrome.tabs.create({ url: `https://${host || 'ags2'}.xperp.co.kr/` });
}

async function deliver(data) {
  await disarm(); for (const w of await waitTabs()) await chrome.tabs.remove(w.id).catch(() => { });
  const m = String(data.host || '').match(/^([a-z0-9-]+)\.xperp\.co\.kr$/); if (m) await chrome.storage.local.set({ host: m[1] });
  await chrome.storage.session.set({ pending: { at: Date.now(), data } });
  const tab = (await chrome.tabs.query({ url: APP_TABS })).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
  if (!tab) { await chrome.tabs.create({ url: APP }); return; }
  let r = null; try { r = await chrome.tabs.sendMessage(tab.id, { t: 'pull' }); } catch (e) { }
  if (!r) await chrome.tabs.reload(tab.id); // 설치 전에 열어 둔 앱 탭: 새로 열리면서 자료를 받아 간다 (앱 자료는 저장돼 있음)
  await show(tab);
}

/* 설치·업데이트 직후: 열려 있는 래온 체납 앱을 새로 열어 「설치됨」이 바로 보이게 한다 (앱 자료는 저장돼 있음). 없으면 앱을 연다. */
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  const tabs = await chrome.tabs.query({ url: APP_TABS });
  for (const t of tabs) await chrome.tabs.reload(t.id);
  if (reason === 'install' && !tabs.length) await chrome.tabs.create({ url: APP });
});
chrome.action.onClicked.addListener(start);
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  const from = sender.url || '';
  const isXp = /^https:\/\/[a-z0-9-]+\.xperp\.co\.kr\//.test(from), isApp = from.startsWith(APP), isWait = from.startsWith(WAIT);
  (async () => {
    if (m.t === 'armed' && (isXp || isWait)) return { armed: await armed() };
    if (m.t === 'cancel' && (isXp || isWait)) { await disarm(); return { ok: true }; }
    if (m.t === 'web' && isWait) { await web(); return { ok: true }; }
    if (m.t === 'data' && isXp) { await deliver(m.data); return { ok: true }; }
    if (m.t === 'start' && isApp) { await start(); return { ok: true }; }
    if (m.t === 'take' && isApp) { const { pending } = await chrome.storage.session.get('pending'); await chrome.storage.session.remove('pending'); return { data: pending && Date.now() - pending.at < 5 * 60e3 ? pending.data : null }; }
    return null;
  })().then(reply, e => reply({ error: String(e && e.message || e) }));
  return true;
});
