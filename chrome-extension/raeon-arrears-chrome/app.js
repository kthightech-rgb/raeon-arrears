/* 래온 체납관리 앱 쪽: 확장 프로그램이 가져온 자료를 앱에 넣는다. */
document.documentElement.dataset.raeonExt = chrome.runtime.getManifest().version; // 앱이 설치 여부를 알 수 있게
async function pull() {
  const r = await chrome.runtime.sendMessage({ t: 'take' }); if (!r || !r.data) return false;
  /* 앱에는 XpERP 창이 보낸 자료를 받는 기능이 이미 있어 그 형식대로 넣는다 */
  window.dispatchEvent(new MessageEvent('message', { data: { raeon: 'arrears', data: r.data }, origin: 'https://' + r.data.host }));
  return true;
}
chrome.runtime.onMessage.addListener((m, s, reply) => { if (m.t === 'pull') { pull().then(ok => reply({ ok })); return true; } });
window.addEventListener('message', e => { if (e.source === window && e.data && e.data.raeonExt === 'start') chrome.runtime.sendMessage({ t: 'start' }); });
pull();
