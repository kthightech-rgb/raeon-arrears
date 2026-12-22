/* 래온 체납 불러오기 (XpERP → 관리비 체납관리 도우미 래온)
   Aside가 소장님 XpERP 로그인 화면 안에서 실행하는 조회 코드입니다.
   - XpERP 자체 조회 기능(미납집계표·미납대장)을 숨은 화면에서 호출합니다.
   - 성명·주민/사업자번호·은행 등 개인정보는 버리고 동·호·부과년월·금액만 앱으로 넘깁니다.
   - 조회만 하며 XpERP 자료를 바꾸지 않습니다. */
(function () {
  var APP = 'https://kthightech-rgb.github.io/raeon-arrears/';
  if (!/xperp\.co\.kr$/.test(location.hostname)) { alert('XpERP(xperp.co.kr)에 로그인한 화면에서 눌러 주세요.'); return; }
  if (window.__raeonBusy) return; window.__raeonBusy = true;
  var top0 = window.top, D = top0.document;
  var box = D.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;right:20px;bottom:20px;background:#13294b;color:#fff;padding:14px 18px;border-radius:12px;font:15px/1.5 "Malgun Gothic",sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.3);max-width:360px';
  var say = function (t) { box.innerHTML = '<b>래온 미납 가져오기</b><br>' + t; };
  say('XpERP 자료를 읽는 중입니다…'); D.body.appendChild(box);
  var done = function (msg, ok) { say(msg); window.__raeonBusy = false; setTimeout(function () { box.remove(); }, ok ? 4000 : 12000); };
  var menu = function (id, navi, nm, up) { return location.origin + '/' + navi + '?MENU_INFO=' + encodeURIComponent(JSON.stringify({ MENU_ID: id, MENU_NAVI: navi, MENU_NM: nm, MENU_AUTH: 'TTFFFFTFFFFF', BTN_READ: 'T', DX_USE_FLAG: 'F', HRANK_MENU_ID: up, USER_FAVO: null })); };
  var frame = function (url) {
    return new Promise(function (res, rej) {
      var f = D.createElement('iframe'); f.style.cssText = 'position:absolute;left:-9999px;width:1200px;height:800px'; f.src = url; D.body.appendChild(f);
      var t0 = Date.now();
      (function wait() {
        var w = f.contentWindow;
        try { if (w && w.CmmnUtil && w.fnSearchList && w.callRcptObjyymm && w.$ && w.document.readyState === 'complete' && (w.sheetA || w.IBSheet && w.IBSheet.length)) { setTimeout(function () { res(f); }, 600); return; } } catch (e) { }
        if (Date.now() - t0 > 20000) { f.remove(); rej(new Error('XpERP 화면을 열지 못했습니다. 로그인 상태(남은시간)를 확인하세요.')); return; }
        setTimeout(wait, 300);
      })();
    });
  };
  var post = function (w, url, p) { return new Promise(function (res, rej) { try { w.CmmnUtil.ajax.post(url, p, function (r) { res(r); }); } catch (e) { rej(e); } setTimeout(function () { rej(new Error('응답 시간 초과')); }, 20000); }); };
  var ymd = function (d) { return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
  var dot = function (ym) { ym = String(ym || ''); return ym.slice(0, 4) + '.' + ym.slice(4, 6); };
  var n = function (v) { return Number(v) || 0; };
  var today = ymd(new Date());
  var f1, f2;
  frame(menu('RECP5090', 'bindURL/psl/recp/recp_020m01.do', '미납집계표', 'RECP5010')).then(function (f) {
    f1 = f; var w = f.contentWindow; say('미납집계표 조회 중…');
    var oy = w.callRcptObjyymm('1');
    var base = { noti_kind: '1', hshd_dv: '0', obj_yymm: oy, stand_audit_dt: today, recp_dt: today, start_apt_no: w.g_start_apt_no, start_apt_room: w.g_start_apt_room, end_apt_no: w.g_end_apt_no, end_apt_room: w.g_end_apt_room, noti_start_ym: '199001', noti_end_ym: oy, current_yn: '0', money_gbn: '0' };
    w.$.extend(base, w.getConvDateParam(oy), w.getIlhalParam(oy));
    var U = '/bindSELECT/psl/recp/select_recp020m01_div_99_new.ajax';
    return Promise.all(['0', '1', '2'].map(function (sc) { return post(w, U, w.$.extend({}, base, { search_cond: sc })); })).then(function (r) {
      var aptNm = ''; try { aptNm = (w.userInfo || w.getObjectUserInfos()).aptName; } catch (e) { }
      return { oy: oy, base: base, r: r, aptNm: aptNm };
    });
  }).then(function (S) {
    return frame(menu('RECP5070', 'bindURL/psl/recp/recp_019m01.do', '미납대장', 'RECP5010')).then(function (f) {
      f2 = f; var w = f.contentWindow; say('미납대장(세대별) 조회 중…');
      return new Promise(function (res, rej) {
        var sheets = Array.prototype.slice.call(w.IBSheet || []), got = false;
        sheets.forEach(function (s) { var o = s.loadSearchData; s.loadSearchData = function (d) { if (!got && Array.isArray(d)) { got = true; res(d); } return o.apply(this, arguments); }; });
        var oa = w.alert; w.alert = function (m) { w.alert = oa; rej(new Error('XpERP 알림: ' + m)); };
        w.document.getElementById('search_cond').value = '3';
        w.document.getElementById('rcpt_over_from_mm').value = '2';
        w.document.getElementById('rcpt_over_to_mm').value = '999';
        try { w.fnSearchList(); } catch (e) { rej(e); }
        setTimeout(function () { w.alert = oa; if (!got) rej(new Error('미납대장 응답이 없습니다.')); }, 25000);
      }).then(function (rows) { S.rows = rows; return S; });
    });
  }).then(function (S) {
    var r0 = S.r[0] || [], r1 = S.r[1] || [], r2 = S.r[2] || [], b = S.base;
    var sum = function (a, k) { return a.reduce(function (s, x) { return s + n(x[k]); }, 0); };
    var data = {
      raeonSite: 1, site: 'xperp', app: 'arrears', via: 'bookmarklet', host: location.host,
      checked: today.slice(0, 4) + '-' + today.slice(4, 6) + '-' + today.slice(6, 8), apt: S.aptNm || '', baseYm: dot(S.oy),
      lateRule: { rate: n(b.dly_rate), overRate: n(b.dly_over_rate), ilhal: b.g_ilhal, calc: b.dly_cal_gbn, oldPayClos: b.old_pay_clos },
      summary: {
        byMonths: r0.map(function (x) { return { months: n(x.UNRCV_CNT), count: n(x.ROOM_CNT), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE), total: n(x.UNRCV_TOTAL_AMT) }; }),
        byYm: r1.map(function (x) { return { ym: dot(x.NOTI_YYMM), count: n(x.ROOM_CNT), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE) }; }),
        byDong: r2.map(function (x) { return { dong: String(x.APT_NO || '').replace(/^0+(?=\d{3})/, ''), count: n(x.ROOM_CNT), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE) }; }),
        total: { count: sum(r0, 'ROOM_CNT'), charge: sum(r0, 'THMM_SUTT'), late: sum(r0, 'UNRCV_TOTAL_FEE'), sum: sum(r0, 'UNRCV_TOTAL_AMT') }
      },
      /* 개인정보(성명·주민/사업자번호·은행)는 여기서 버립니다 */
      rows: S.rows.filter(function (x) { return x.APT_NO && x.NOTI_YYMM; }).map(function (x) {
        return { item: 'ARR', target: (x.PRT_APT_NO || n(x.APT_NO)) + '-' + (x.PRT_APT_ROOM || n(x.APT_ROOM)), ym: dot(x.NOTI_YYMM), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE), hshd: x.DIS_HSHD_DV || '', src: '미납대장' };
      })
    };
    [f1, f2].forEach(function (f) { f && f.remove(); });
    if (window.__RAEON_TEST) { D.body.dataset.raeonOut = JSON.stringify(data); done('테스트 완료', true); return; }
    var json = JSON.stringify(data);
    var op = null; try { op = top0.opener && !top0.opener.closed ? top0.opener : null; } catch (e) { op = null; }
    if (op) { op.postMessage({ raeon: 'arrears', data: data }, 'https://kthightech-rgb.github.io'); done('✅ 앱으로 보냈습니다. 래온 앱 창을 확인하세요. (체납 ' + data.rows.length + '건)', true); try { op.focus(); } catch (e) { } return; }
    var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    window.open(APP + '#raeon=' + b64, 'raeon_arrears');
    done('✅ 래온 앱을 새 탭으로 열었습니다. (체납 ' + data.rows.length + '건)', true);
  }).catch(function (e) {
    [f1, f2].forEach(function (f) { f && f.remove(); });
    D.body.dataset.raeonErr = String(e && e.message || e);
    done('❌ 가져오지 못했습니다.<br>' + String(e && e.message || e) + '<br><small>XpERP 화면을 새로고침한 뒤 다시 눌러 보세요.</small>', false);
  });
})();
