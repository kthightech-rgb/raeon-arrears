/* XpERP 화면 안에서 실행되는 조회 코드. xperp.js가 시킬 때만 실행한다.
   XpERP의 미납집계표·미납대장 조회 기능을 숨은 화면에서 부른다. 조회만 하고 자료를 바꾸지 않는다.
   성명·주민/사업자번호·은행은 여기서 버리고 동·호·부과년월·금액만 넘긴다. */
(function () {
window.addEventListener('message', function (ev) { if (ev.source === window && ev.data && ev.data.raeonExt === 'run') grab(); });
var busy = false;
function grab() {
  if (busy) return; busy = true;
  var D = document, frames = [], step = '', diag = '', t00 = Date.now();
  var tell = function (m) { m.sec = Math.round((Date.now() - t00) / 1000); window.postMessage(m, location.origin); };
  var go = function (t) { step = t; tell({ raeonExt: 'step', step: t }); };
  var end = function () { busy = false; frames.forEach(function (f) { f.remove(); }); };
  var menu = function (id, navi, nm, up) { return location.origin + '/' + navi + '?MENU_INFO=' + encodeURIComponent(JSON.stringify({ MENU_ID: id, MENU_NAVI: navi, MENU_NM: nm, MENU_AUTH: 'TTFFFFTFFFFF', BTN_READ: 'T', DX_USE_FLAG: 'F', HRANK_MENU_ID: up, USER_FAVO: null })); };
  /* 숨은 화면이 어디까지 열렸는지 (개인정보 없음) */
  var look = function (f) { try { var w = f.contentWindow, y = function (v) { return v ? 'O' : 'X'; }; return '주소 ' + w.location.pathname + ' / 공통기능 ' + y(w.CmmnUtil) + ' 조회기능 ' + y(w.fnSearchList) + ' 부과월 ' + y(w.callRcptObjyymm) + ' 표 ' + y(w.IBSheet && w.IBSheet.length); } catch (e) { return '화면 접근 불가'; } };
  var frame = function (url) {
    return new Promise(function (res, rej) {
      var f = D.createElement('iframe'); f.style.cssText = 'position:absolute;left:-9999px;width:1200px;height:800px'; f.src = url; D.body.appendChild(f); frames.push(f);
      var t0 = Date.now();
      (function wait() {
        var w = f.contentWindow;
        try { if (w && w.CmmnUtil && w.fnSearchList && w.callRcptObjyymm && w.$ && w.document.readyState === 'complete' && (w.sheetA || w.IBSheet && w.IBSheet.length)) { setTimeout(function () { res(f); }, 600); return; } } catch (e) { }
        if (Date.now() - t0 > 30000) { diag = look(f); rej(new Error('XpERP 조회 화면이 30초 안에 열리지 않았습니다. 이 계정에 미납집계표·미납대장 메뉴 권한이 있는지 확인하세요.')); return; }
        setTimeout(wait, 300);
      })();
    });
  };
  var post = function (w, url, p) { return new Promise(function (res, rej) { try { w.CmmnUtil.ajax.post(url, p, function (r) { res(r); }); } catch (e) { rej(e); } setTimeout(function () { rej(new Error('XpERP 응답 시간이 지났습니다.')); }, 20000); }); };
  var n = function (v) { return Number(v) || 0; };
  var dot = function (ym) { ym = String(ym || ''); return ym.slice(0, 4) + '.' + ym.slice(4, 6); };
  var d0 = new Date(), today = d0.getFullYear() + String(d0.getMonth() + 1).padStart(2, '0') + String(d0.getDate()).padStart(2, '0');
  go('1/4 미납집계표 화면 열기');
  frame(menu('RECP5090', 'bindURL/psl/recp/recp_020m01.do', '미납집계표', 'RECP5010')).then(function (f) {
    var w = f.contentWindow; go('2/4 미납집계표 조회');
    var oy = w.callRcptObjyymm('1');
    var base = { noti_kind: '1', hshd_dv: '0', obj_yymm: oy, stand_audit_dt: today, recp_dt: today, start_apt_no: w.g_start_apt_no, start_apt_room: w.g_start_apt_room, end_apt_no: w.g_end_apt_no, end_apt_room: w.g_end_apt_room, noti_start_ym: '199001', noti_end_ym: oy, current_yn: '0', money_gbn: '0' };
    w.$.extend(base, w.getConvDateParam(oy), w.getIlhalParam(oy));
    return Promise.all(['0', '1', '2'].map(function (sc) { return post(w, '/bindSELECT/psl/recp/select_recp020m01_div_99_new.ajax', w.$.extend({}, base, { search_cond: sc })); })).then(function (r) {
      var nm = ''; try { nm = (w.userInfo || w.getObjectUserInfos()).aptName; } catch (e) { }
      return { oy: oy, base: base, r: r, nm: nm };
    });
  }).then(function (S) {
    go('3/4 미납대장 화면 열기');
    return frame(menu('RECP5070', 'bindURL/psl/recp/recp_019m01.do', '미납대장', 'RECP5010')).then(function (f) {
      var w = f.contentWindow; go('4/4 미납대장 조회');
      return new Promise(function (res, rej) {
        var got = false;
        Array.prototype.slice.call(w.IBSheet || []).forEach(function (s) { var o = s.loadSearchData; s.loadSearchData = function (d) { if (!got && Array.isArray(d)) { got = true; res(d); } return o.apply(this, arguments); }; });
        w.alert = function (m) { rej(new Error('XpERP 알림: ' + m)); };
        w.document.getElementById('search_cond').value = '3';
        w.document.getElementById('rcpt_over_from_mm').value = '2';
        w.document.getElementById('rcpt_over_to_mm').value = '999';
        w.fnSearchList();
        setTimeout(function () { if (!got) rej(new Error('미납대장 응답이 없습니다.')); }, 25000);
      }).then(function (rows) { S.rows = rows; return S; });
    });
  }).then(function (S) {
    var r0 = S.r[0] || [], r1 = S.r[1] || [], r2 = S.r[2] || [], b = S.base;
    var sum = function (a, k) { return a.reduce(function (s, x) { return s + n(x[k]); }, 0); };
    var data = {
      raeonSite: 1, site: 'xperp', app: 'arrears', via: 'chrome-extension', host: location.host,
      checked: today.slice(0, 4) + '-' + today.slice(4, 6) + '-' + today.slice(6, 8), apt: S.nm || '', baseYm: dot(S.oy),
      lateRule: { rate: n(b.dly_rate), overRate: n(b.dly_over_rate), ilhal: b.g_ilhal, calc: b.dly_cal_gbn, oldPayClos: b.old_pay_clos },
      summary: {
        byMonths: r0.map(function (x) { return { months: n(x.UNRCV_CNT), count: n(x.ROOM_CNT), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE), total: n(x.UNRCV_TOTAL_AMT) }; }),
        byYm: r1.map(function (x) { return { ym: dot(x.NOTI_YYMM), count: n(x.ROOM_CNT), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE) }; }),
        byDong: r2.map(function (x) { return { dong: String(x.APT_NO || '').replace(/^0+(?=\d{3})/, ''), count: n(x.ROOM_CNT), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE) }; }),
        total: { count: sum(r0, 'ROOM_CNT'), charge: sum(r0, 'THMM_SUTT'), late: sum(r0, 'UNRCV_TOTAL_FEE'), sum: sum(r0, 'UNRCV_TOTAL_AMT') }
      },
      rows: S.rows.filter(function (x) { return x.APT_NO && x.NOTI_YYMM; }).map(function (x) {
        return { item: 'ARR', target: (x.PRT_APT_NO || n(x.APT_NO)) + '-' + (x.PRT_APT_ROOM || n(x.APT_ROOM)), ym: dot(x.NOTI_YYMM), charge: n(x.THMM_SUTT), late: n(x.UNRCV_TOTAL_FEE), src: '미납대장' };
      })
    };
    end(); tell({ raeonExt: 'ok', data: data });
  }).catch(function (e) { end(); tell({ raeonExt: 'err', step: step, msg: String(e && e.message || e), diag: diag }); });
}
})();
