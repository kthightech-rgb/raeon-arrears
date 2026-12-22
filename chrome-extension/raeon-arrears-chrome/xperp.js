/* XpERP 화면 쪽: 로그인이 끝났는지 보고, 끝나면 조회(grab.js)를 시켜 결과를 넘긴다.
   확장 프로그램 아이콘을 눌러 시작했을 때만 움직인다. 평소 XpERP를 쓸 때는 아무 일도 하지 않는다. */
let box = null, timer = null, running = false, waited = 0;
function draw(text, buttons = []) {
  if (!box) { box = document.createElement('div'); box.id = 'raeonBox'; box.style.cssText = 'position:fixed;z-index:2147483647;right:20px;bottom:20px;background:#13294b;color:#fff;padding:14px 18px;border-radius:12px;font:15px/1.5 "Malgun Gothic",sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.3);max-width:380px;text-align:left'; document.body.appendChild(box); }
  box.textContent = ''; const b = document.createElement('b'), p = document.createElement('div'); b.textContent = '래온 체납 불러오기'; p.textContent = text; p.style.whiteSpace = 'pre-line'; box.append(b, p);
  for (const [label, fn] of buttons) { const k = document.createElement('button'); k.type = 'button'; k.textContent = label; k.style.cssText = 'margin:10px 6px 0 0;padding:7px 13px;border:0;border-radius:8px;background:#ffd84d;color:#1d2329;font:700 14px "Malgun Gothic",sans-serif;cursor:pointer'; k.addEventListener('click', () => fn(k)); box.append(k); }
}
const close = () => { if (box) box.remove(); box = null; };
const stop = () => { clearTimeout(timer); timer = null; };
const ask = m => chrome.runtime.sendMessage(m);
const onAuth = () => /_auth/i.test(location.pathname); // 모바일 2차 인증 화면 (xperp_auth.do)
const onLogin = () => onAuth() || /login/i.test(location.pathname) || !!document.querySelector('input[type=password]');
/* XpERP 본 화면의 위쪽 메뉴. 2차 인증 화면에서 성급하게 조회하지 않도록, 이것이 보일 때만 자동으로 시작한다. */
const onMain = () => !!document.querySelector('.top_Menu');
/* 로그인 전에 조회 화면을 열면 XpERP가 경고창을 띄우고 로그인 화면으로 보내 버린다. 그래서 먼저 응답 글만 받아 로그인 여부를 확인한다. */
async function loggedIn() { const r = await fetch('/bindURL/psl/recp/recp_020m01.do', { cache: 'no-store' }); if (!r.ok || /login/i.test(new URL(r.url).pathname)) return false; const t = await r.text(); return !(t.length < 3000 && /goLogout|login\.do/.test(t)); }
const cancel = () => { stop(); running = false; ask({ t: 'cancel' }); close(); };
async function tick() {
  stop(); if (running) return;
  if (!(await ask({ t: 'armed' })).armed) { close(); return; }
  let ok = false; if (!onLogin()) try { ok = await loggedIn(); } catch (e) { }
  if (ok && !onLogin() && onMain()) { run(); return; }
  waited++;
  draw(ok && !onLogin() && waited > 2 ? '로그인과 2차 인증을 모두 마쳤다면 「지금 가져오기」를 누르세요.' : onAuth() ? '인증번호 6자리를 넣고 [인증]을 누르세요.\n그다음은 자동으로 가져옵니다.' : onLogin() ? 'XpHUB로 로그인해 XPERP2를 여세요.\n인증을 마치면 자동으로 가져옵니다.' : '로그인 상태를 확인하는 중입니다…', (ok && !onLogin() && waited > 2 ? [['지금 가져오기', run]] : []).concat([['취소', cancel]]));
  timer = setTimeout(tick, 3000);
}
function run() { stop(); if (running) return; running = true; draw('XpERP 자료를 읽는 중입니다…'); window.postMessage({ raeonExt: 'run' }, location.origin); }
window.addEventListener('message', async e => {
  if (e.source !== window || !e.data || !running) return; const m = e.data;
  if (m.raeonExt === 'step') draw(m.step + ' …');
  if (m.raeonExt === 'ok') {
    const r = await ask({ t: 'data', data: m.data }).catch(x => ({ error: String(x) })); running = false;
    if (r && r.ok) { draw('✅ 래온 체납관리 앱으로 보냈습니다.'); setTimeout(close, 6000); } else fail({ step: '앱으로 보내기', msg: (r && r.error) || '확장 프로그램 응답 없음', sec: m.sec });
  }
  if (m.raeonExt === 'err') { running = false; ask({ t: 'cancel' }); fail(m); }
});
function fail(m) {
  const all = `[래온 체납 불러오기 ${chrome.runtime.getManifest().version} 오류]\n멈춘 단계: ${m.step}\n이유: ${m.msg}${m.diag ? '\n화면 상태: ' + m.diag : ''}\n걸린 시간: ${m.sec}초`;
  draw(`❌ 가져오지 못했습니다.\n멈춘 단계: ${m.step}\n이유: ${m.msg}`, [
    ['다시 시도', run],
    ['오류 내용 복사', async b => { try { await navigator.clipboard.writeText(all); b.textContent = '✔ 복사됨'; } catch (e) { b.textContent = '복사 실패'; } }],
    ['닫기', close]]);
}
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === 'probe') { if (onLogin()) { reply({ ready: false }); return; } loggedIn().then(ok => reply({ ready: ok }), () => reply({ ready: false })); return true; }
  if (m.t === 'start') { reply({ ok: true }); waited = 0; tick(); }
});
ask({ t: 'armed' }).then(r => { if (r && r.armed) timer = setTimeout(tick, 1200); });
