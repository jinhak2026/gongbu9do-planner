// 상세실적 엑셀 → 공부9도 코치·회원 명단
// 상품명에 '공부9도'가 들어가고 자료타입이 T(교육)인 줄만 씀. 회원별로 가장 최근 변동이 휴회면 '해지'.
const TERM = /^휴회/;

export function parseRoster(sheets) {
  // sheets: [[{헤더: 값}, ...], ...]
  const seen = new Set(); const rows = [];
  for (const sh of sheets) for (const r of sh) {
    if (!r || !String(r['상품'] || '').includes('공부9도')) continue;
    // 자료타입이 T(교육)인 줄만: 실제로 수업하는 코치. S(보급) 등은 제외
    const tk = Object.keys(r).find(k => k.startsWith('자료타입'));
    if (tk && String(r[tk] || '').trim().toUpperCase() !== 'T') continue;
    const sabun = String(r['\uC0AC\uBC88'] ?? '').trim(); /* 엑셀의 코치ID 칸 */ const mid = String(r['회원아이디'] ?? '').trim().toLowerCase();
    if (!/^\d{7}$/.test(sabun) || !mid) continue;
    const k = [r['주문번호'], r['실적'], r['수량'], sabun, mid, r['등록일']].join('|');
    if (seen.has(k)) continue; seen.add(k);
    rows.push({ sabun, coachName: String(r['코치명'] || '').trim(), mid, name: String(r['회원명'] || '').trim(),
      evt: String(r['실적'] || '').trim(), date: String(r['등록일'] ?? ''), product: String(r['상품'] || '') });
  }
  const coaches = new Map(); const by = new Map();
  for (const r of rows) {
    if (!coaches.has(r.sabun)) coaches.set(r.sabun, r.coachName);
    if (!by.has(r.mid)) by.set(r.mid, []); by.get(r.mid).push(r);
  }
  const members = [];
  const latest = arr => arr.reduce((a, b) => (!a || b.date > a.date ? b : a), null);
  for (const [mid, rs] of by) {
    // 상품·코치별로: 마지막 휴회가 마지막 유지·입회 기록보다 늦으면 그 코치의 그 상품은 해지
    // (한 회원이 같은 상품으로 여러 코치에게 동시에 배정될 수 있음)
    const live = [];
    for (const pk of new Set(rs.map(r => r.product + '|' + r.sabun))) {
      const ps = rs.filter(r => r.product + '|' + r.sabun === pk && !r.evt.includes('보정'));
      const term = latest(ps.filter(r => TERM.test(r.evt)));
      const on = latest(ps.filter(r => !TERM.test(r.evt) && !r.evt.startsWith('인계')));
      if (on && (!term || on.date > term.date)) live.push(on);
    }
    const terminated = live.length === 0;
    const src = latest(live) || latest(rs.filter(r => TERM.test(r.evt))) || latest(rs);
    const coaches = [src.sabun, ...[...live].sort((x, y) => (y.date > x.date ? 1 : -1)).map(r => r.sabun)].filter((v, i, a) => a.indexOf(v) === i);
    members.push({ id: mid, name: rs[0].name, coach: src.sabun, coaches: terminated ? [src.sabun] : coaches, terminated });
  }
  return { coaches: [...coaches].map(([id, name]) => ({ id, name })), members, rows: rows.length };
}
