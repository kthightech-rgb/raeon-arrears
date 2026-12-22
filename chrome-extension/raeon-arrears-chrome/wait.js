const $ = id => document.getElementById(id), send = t => chrome.runtime.sendMessage({ t });
$('web').addEventListener('click', () => send('web'));
$('cancel').addEventListener('click', async () => { await send('cancel'); window.close(); });
const iv = setInterval(async () => { if (!(await send('armed')).armed) { clearInterval(iv); $('state').textContent = '기다리는 시간이 끝났습니다. 래온 아이콘을 다시 눌러 주세요.'; } }, 10000);
