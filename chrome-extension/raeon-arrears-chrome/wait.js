const $ = id => document.getElementById(id), send = t => chrome.runtime.sendMessage({ t });
$('cancel').addEventListener('click', async () => { await send('cancel'); window.close(); });
const iv = setInterval(async () => { if (!(await send('armed')).armed) { clearInterval(iv); $('msg').textContent = '기다리는 시간이 끝났습니다. 체납관리 앱에서 [미납 불러오기]를 다시 눌러 주세요.'; } }, 10000);
