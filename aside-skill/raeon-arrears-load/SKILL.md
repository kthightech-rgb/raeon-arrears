---
name: "raeon-arrears-load"
description: "'우리 아파트 체납 불러와줘', '래온 체납 불러와줘', '체납 불러와줘', '미납 불러와줘' 요청 시 사용. XpERP에 로그인(2차 인증은 사용자)해서 미납집계표·미납대장을 조회하고 동·호·금액만 '관리비 체납관리 도우미 래온' 앱으로 넘긴다."
---

# 래온 체납 불러오기 (XpERP → 래온 앱)

앱 주소(APP): https://kthightech-rgb.github.io/raeon-arrears/

목표: 사용자가 하는 일은 **2차 인증 번호 입력**과 **평소 쓰는 래온 앱 창으로 돌아가기** 두 가지뿐이다. 중간에 진행 여부를 묻거나 답을 기다리며 멈추지 않는다.

## 순서

1. **XpERP 열기**: 이미 열린 XpERP 탭이 있으면 그 탭을 쓰고, 없으면 `openTab('https://ags2.xperp.co.kr/main.do')`. 단지에 따라 앞 글자(ags2)가 다를 수 있으니, 저장된 로그인 항목의 주소가 다르면 그 주소를 쓴다. 이미 로그인돼 있으면(좌측 메뉴·남은시간 표시) 3번으로.
2. **로그인**: `passwordManager.listItems`로 xperp 항목을 찾아 `autofillItem`. 2차 인증 화면이 나오면
   `handOff(page, {reason:'카카오 알림톡으로 온 6자리 번호를 넣고 [인증]을 눌러 주세요 (3분 안에). 누르면 나머지는 자동으로 진행됩니다.'})`.
   그다음 **사용자의 답을 기다리지 말고**, 3초마다 로그인 완료(좌측 메뉴·남은시간 표시)를 확인한다. 한 번에 90초씩, 모두 합쳐 3분까지 확인하고, 완료되면 바로 3번으로 간다.
   도구가 handOff 뒤에 턴을 끝내게 하는 경우에만 턴을 끝내고, 사용자가 화면을 돌려주거나 무슨 말이든 하면 묻지 말고 이어서 3번을 한다.
3. **조회**: 이 스킬 폴더의 `scripts/xperp-arrears.js`를 XpERP 메인 화면의 메인 world에서 실행한다 (frame.evaluate는 격리 world라 안 되므로 script 태그로 넣는다).
   ```js
   const src = await fs.readFile('<이 스킬 폴더>/scripts/xperp-arrears.js','utf8');
   await page.evaluate(s => { const d = document.body.dataset; delete d.raeonOut; delete d.raeonErr; const t = document.createElement('script'); t.textContent = 'window.__RAEON_TEST=1;' + s; document.body.appendChild(t); }, src);
   ```
   1초마다 `document.body.dataset`을 본다. `raeonOut`이 생기면 성공(JSON), `raeonErr`가 생기면 실패다. **한 번에 60초씩, 모두 합쳐 2분까지** 기다린다. 기다리는 동안 다시 실행하지 않는다.
   실패하면 XpERP 화면을 새로고침하고 **한 번만** 자동으로 다시 해 본다. 로그인이 풀렸으면 2번부터 한다. 또 실패하면 `raeonErr` 문구를 그대로 사용자에게 전하고 끝낸다.
4. **앱에 넣기**: JSON을 base64url(b64)로 바꾼다. 래온 체납 앱 탭이 있으면(listBrowserTabs에서 '관리비 체납관리 도우미 래온') attach해서 `location.hash = 'raeon=' + b64`, 없으면 `openTab(APP + '#raeon=' + b64)`. `#loadMsg` 글자에 "검산 일치"가 있는지 확인한다.
5. **평소 쓰는 래온 앱으로 넘기기**: 사용자는 보통 크롬·엣지에 설치한 래온 앱을 쓰며, 그 창과 Aside는 저장 공간이 다르다. 앱 탭에서 위쪽 단계 표시줄의 2단계를 누르고 `#btnXferOut`을 실제로 클릭(locator.click)한다. 버튼 글자가 "✅ 복사됨"으로 바뀌었는지 확인한다. (page.evaluate의 navigator.clipboard나 PowerShell Set-Clipboard는 쓰지 않는다.)
   Aside 탭을 채팅 옆에 띄우지 않는다. "✅ 복사됨"이 아니면 한 번 더 누르고, 그래도 안 되면 앱 탭을 handOff해서 사용자가 [📋 내 PC 앱으로 보내기]를 직접 누르게 한다.
6. **보고** (네 줄 이내): 첫 줄은 "✅ 다 됐습니다. **평소 쓰는 래온 앱 창으로 돌아가면 자동으로 들어옵니다.** (안 들어오면 2단계의 [📥 Aside 자료 받기])". 이어서 기준일, 원금 체납 세대 수와 금액, 검산 결과, 가장 빠른 시효 만료일. 동·호는 꼭 필요할 때만 쓴다. 검산이 맞지 않으면 첫 줄에 그 사실을 먼저 알린다.

## 규칙

- 개인정보(성명·주민/사업자번호·계좌)는 스크립트가 XpERP 안에서 버린다. 결과 JSON을 파일로 저장하거나 외부로 보내지 않는다.
- 조회만 한다. XpERP에서 발송·저장·수정 버튼은 누르지 않는다 (톡독촉·독촉장 발송은 사용자가 직접).
- 비밀번호·인증번호를 채팅으로 받지 않는다.
