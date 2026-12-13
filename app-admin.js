'use strict';
/* =====================================================================
   CRM روافد — شاشات الأدمن (متولّد تلقائيًا — متعدلش فيه)
   عدّل في app/src/*.js وبعدين شغّل build.ps1
   ===================================================================== */

// ==================== [ admin.js ] ====================
/* CRM روافد — لوحة الأدمن: اللوحة، التقرير اليومي، المبيعات، العملاء، الفريق، الإعدادات */

// ================== واجهة الأدمن ==================
function viewAdmin() {
  const tabs = [
    ['dash', '📊 اللوحة'], ['daily', '📍 التقرير اليومي'], ['sales', '🛒 الطلبات والتحصيلات'],
    ['customers', '👥 العملاء'], ['team', '🧑‍💼 المناديب والمناطق'], ['leads', '🎯 الليدز'],
    ['entries', '📒 القيود اليومية'], ['targets', '🏁 الأهداف'], ['reports', '📄 التقارير'],
    ['settings', '⚙️ الإعدادات']
  ];
  let body = '';
  if (!S.data) body = '<div class="empty"><div class="big">⏳</div>بيحمل البيانات...<br><button class="btn mt" onclick="A.doRefresh()">حاول تاني</button></div>';
  else body = {
    dash: adDash, daily: adDaily, sales: adSales, customers: adCustomers, team: adTeam, leads: adLeads,
    entries: adEntries, targets: adTargets, reports: adReports, settings: adSettings
  }[S.adminTab]();
  return topbar('لوحة تحكم الأدمن') +
    '<div class="admin-tabs">' + tabs.map(t =>
      `<button class="${S.adminTab === t[0] ? 'active' : ''}" onclick="A.adminTab('${t[0]}')">${t[1]}</button>`).join('') +
    (adHrOn() ? '<button onclick="A.adOpenHr()">⏱️ الحضور والإجازات ↗</button>' : '') + '</div>' +
    '<div class="page">' + body + '</div>';
}
A.adminTab = t => { S.adminTab = t; render(); window.scrollTo(0, 0); };

// الحضور والإجازات (backend/Hr.gs): الأدمن بيدخل البوابة بحسابه كمدير (موافقات الفريق والنظرة العامة)
function adHrOn() {
  const s = (S.data && S.data.allSettings) || {};
  return hrEnabled() || (!!s.HR_PORTAL_URL && !!s.HR_LINK_SECRET);
}
/** للأدمن في تاب جديد عشان اللوحة تفضل مفتوحة — التاب بيتفتح قبل النداء عشان المتصفح مايمنعوش */
A.adOpenHr = async () => {
  const w = window.open('', '_blank');
  try {
    const r = await api('hrLink', { go: 'home' }, { label: 'بنفتح الحضور والإجازات...' });
    if (w) w.location.href = r.url; else location.href = r.url;
  } catch (e) {
    if (w) w.close();
    toast(e.msg || e.fatal || (e.offline ? 'محتاج نت عشان تفتح الحضور والإجازات' : 'معرفناش نفتح الحضور والإجازات'), 'err');
  }
};

function regionName(id) {
  const r = (S.data.regions || []).find(x => String(x.id) === String(id));
  return r ? r.name : '—';
}
function repName(id) {
  const u = (S.data.users || []).find(x => String(x.id) === String(id));
  return u ? u.name : '—';
}

/**
 * بطاقة التقييم في لوحة المتابعة — من أول الشهر لغاية النهارده،
 * بنفس أرقام تقرير المناطق وبمقارنة بالفترة السابقة وسنة وسنتين.
 * بتتحمّل لوحدها أول ما اللوحة تتفتح، ومبتعطّلش باقي الصفحة لو فشلت.
 */
function dashScorecard() {
  const sc = S.scorecard;
  if (S.scorecardErr) return `<div class="card" style="border-right:4px solid var(--amber)">
    <b>⭐ التقييم مش متاح دلوقتي</b>
    <p class="muted">${esc(S.scorecardErr)}</p>
    <button class="btn sm ghost" onclick="A.loadScorecard(true)">حاول تاني</button></div>`;
  if (!sc) {
    setTimeout(() => A.loadScorecard(), 0);
    return '<div class="card"><b>⭐ بيحسب تقييم الشهر...</b></div>';
  }

  const t = sc.totals;
  const cur$ = sc.currency || cur();
  const pctv = v => v === null || v === undefined ? '—' : v + '%';
  const cls = v => v === null || v === undefined ? 'gray'
    : v >= 80 ? 'cool' : v >= 60 ? 'info' : v >= 40 ? 'warm' : 'hot';

  return `
    <div class="card" style="border-right:4px solid var(--blue)">
      <div class="flex" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div>
          <b style="font-size:15px">⭐ تقييم الشهر لغاية النهارده</b>
          <div class="muted">${esc(sc.from)} ← ${esc(sc.to)}</div>
        </div>
        <span class="badge ${cls(t.score)}" style="font-size:15px;padding:6px 14px">
          ${t.score === null || t.score === undefined ? esc(t.rating || 'مفيش بيانات') : t.score + ' / 100 — ' + esc(t.rating)}
        </span>
      </div>

      <div class="kpi-grid mt">
        <div class="kpi"><div class="num">${money(t.grossSales)}</div><div class="lbl">المبيعات شامل الضريبة (${esc(cur$)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--green)">${money(t.collected)}</div><div class="lbl">التحصيلات (${pctv(t.collectionRate)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--red)">${money(t.returns)}</div><div class="lbl">المرتجعات (${pctv(t.returnRate)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--amber)">${money(t.discount)}</div><div class="lbl">الخصومات (${pctv(t.discountRate)})</div></div>
      </div>

      ${(sc.periods && sc.periods.length) ? `<div class="table-wrap mt"><table>
        <tr><th>مقارنة بـ</th><th>المبيعات</th><th>التحصيلات</th><th>المرتجعات</th><th>الخصومات</th></tr>
        ${sc.periods.map(p => `<tr>
          <td><b>${esc(p.label)}</b><div class="muted" style="font-size:10px">${esc(p.from)} ← ${esc(p.to)}</div></td>
          <td>${money(p.totals.grossSales)}<div>${chgBadge(p.change.grossSales, false)}</div></td>
          <td>${money(p.totals.collected)}<div>${chgBadge(p.change.collected, false)}</div></td>
          <td>${money(p.totals.returns)}<div>${chgBadge(p.change.returns, true)}</div></td>
          <td>${money(p.totals.discount)}<div>${chgBadge(p.change.discount, true)}</div></td>
        </tr>`).join('')}
      </table></div>` : ''}

      ${(sc.regions || []).length ? `<div class="table-wrap mt"><table>
        <tr><th>المنطقة</th><th>التقييم</th><th>المبيعات</th><th>% تحصيل</th><th>مقابل الفترة السابقة</th></tr>
        ${sc.regions.slice().sort((a, b) => (b.score || 0) - (a.score || 0)).map(g => `<tr>
          <td><b>${esc(g.name)}</b></td>
          <td><span class="badge ${cls(g.score)}">${g.score === null || g.score === undefined ? esc(g.rating) : g.score + ' — ' + esc(g.rating)}</span></td>
          <td>${money(g.grossSales)}</td>
          <td>${pctv(g.collectionRate)}</td>
          <td>${chgBadge(g.growthPrev, false)}</td>
        </tr>`).join('')}
      </table></div>` : ''}

      <div class="flex mt">
        <button class="btn sm ghost" onclick="A.adminTab('reports'); A.repTab('regions')">📊 التقرير الكامل</button>
        <button class="btn sm ghost" onclick="A.loadScorecard(true)">🔄 تحديث</button>
      </div>
    </div>`;
}

A.loadScorecard = async (force) => {
  if (S.scorecardLoading) return;
  if (S.scorecard && !force) return;
  S.scorecardLoading = true;
  if (force) { S.scorecard = null; S.scorecardErr = ''; render(); }
  try {
    const r = await api('scorecard', {}, { quiet: true });
    S.scorecard = r; S.scorecardErr = '';
  } catch (e) {
    S.scorecardErr = e.msg || 'مش قادر أجيب التقييم دلوقتي';
  }
  S.scorecardLoading = false;
  if (S.adminTab === 'dash') bgRender();
};

// ----- لوحة المتابعة -----
function adDash() {
  const customers = S.data.customers || [];
  const visits = S.data.visits || [];
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const reps = (S.data.users || []).filter(u => u.role === 'rep');
  const visitsToday = visits.filter(v => String(v.date).slice(0, 10) === today && v.status === 'تمت');
  const visitsMonth = visits.filter(v => String(v.date).slice(0, 7) === month && v.status === 'تمت');
  const totalOverdue = customers.reduce((s, c) => s + (Number(c.overdue) || 0), 0);
  // سندات القبض من عملائنا بس — السند اللي جهته مش عميل عندنا سند دفع لمورد
  const custQ = {};
  customers.forEach(c => { if (c.qoyod_id) custQ[String(c.qoyod_id)] = 1; });
  const collectedMonth = (S.data.receipts || []).filter(r => String(r.date).slice(0, 7) === month && custQ[String(r.qoyod_customer_id)])
    .reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const visited = customers.filter(c => c.last_visit_date && (new Date() - new Date(c.last_visit_date)) / 86400000 <= 30).length;
  const coverage = customers.length ? Math.round(visited / customers.length * 100) : 0;
  const noLoc = customers.filter(c => !c.lat).length;
  const noRegion = customers.filter(c => !c.region_id).length;

  const topOverdue = customers.filter(c => Number(c.overdue) > 0)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue)).slice(0, 8);

  return `
    ${dashScorecard()}
    <div class="kpi-grid">
      <div class="kpi"><div class="num">${visitsToday.length}</div><div class="lbl">زيارات اليوم</div></div>
      <div class="kpi"><div class="num">${visitsMonth.length}</div><div class="lbl">زيارات الشهر</div></div>
      <div class="kpi"><div class="num">${coverage}%</div><div class="lbl">تغطية العملاء (30 يوم)</div>
        <div class="bar"><i style="width:${coverage}%"></i></div></div>
      <div class="kpi"><div class="num" style="color:var(--red)">${money(totalOverdue)}</div><div class="lbl">إجمالي المتأخرات (${esc(cur())})</div></div>
      <div class="kpi"><div class="num" style="color:var(--green)">${money(collectedMonth)}</div><div class="lbl">تحصيلات الشهر (${esc(cur())})</div></div>
      <div class="kpi"><div class="num">${customers.length}</div><div class="lbl">إجمالي العملاء</div></div>
    </div>
    ${(noLoc || noRegion) ? `<div class="card" style="border-right:4px solid var(--amber)">
      ⚠️ <b>محتاج انتباهك:</b> ${noRegion ? noRegion + ' عميل من غير منطقة' : ''}${noLoc && noRegion ? ' و ' : ''}${noLoc ? noLoc + ' عميل من غير لوكيشن' : ''} — كمّل بياناتهم من صفحة العملاء عشان خط السير والأولويات يشتغلوا صح.
    </div>` : ''}
    <div class="section-title"><span>أداء المناديب</span></div>
    <div class="table-wrap"><table>
      <tr><th>المندوب</th><th>المنطقة</th><th>زيارات اليوم</th><th>زيارات الشهر</th><th>تليجرام</th></tr>
      ${reps.map(r => `<tr>
        <td><b>${esc(r.name)}</b></td><td>${esc(regionName(r.region_id))}</td>
        <td>${visitsToday.filter(v => String(v.rep_id) === String(r.id)).length}</td>
        <td>${visitsMonth.filter(v => String(v.rep_id) === String(r.id)).length}</td>
        <td>${r.telegram_chat_id ? esc(r.telegram_chat_id) : '<span class="muted">غير متصل</span>'}</td>
      </tr>`).join('') || '<tr><td colspan="5" class="muted">ضيف مناديب من صفحة المناديب والمناطق</td></tr>'}
    </table></div>
    <div class="section-title"><span>💰 أعمار الديون</span>
      <button class="btn sm amber" onclick="A.followupsAdmin()">📌 متابعات المناديب</button></div>
    <div class="kpi-grid">
      ${[['aging_30', '1-30 يوم'], ['aging_60', '31-60 يوم'], ['aging_90', '61-90 يوم'], ['aging_90p', 'أكتر من 90 يوم']]
        .map((a, i) => {
          const sum = customers.reduce((s, c) => s + (Number(c[a[0]]) || 0), 0);
          const pct = totalOverdue ? Math.round(sum / totalOverdue * 100) : 0;
          return `<div class="kpi"><div class="num" style="color:${i >= 2 ? 'var(--red)' : 'var(--amber)'}">${money(sum)}</div>
            <div class="lbl">${a[1]} (${pct}%)</div></div>`;
        }).join('')}
    </div>
    <div class="section-title"><span>💰 أعلى متأخرات</span></div>
    <div class="table-wrap"><table>
      <tr><th>العميل</th><th>المنطقة</th><th>المتأخر</th><th>1-30</th><th>31-60</th><th>61-90</th><th>+90</th><th>آخر دفعة</th></tr>
      ${topOverdue.map(c => `<tr>
        <td><b>${esc(c.name)}</b></td><td>${esc(regionName(c.region_id))}</td>
        <td style="color:var(--red);font-weight:700">${money(c.overdue)}</td>
        <td>${Number(c.aging_30) ? money(c.aging_30) : '—'}</td>
        <td>${Number(c.aging_60) ? money(c.aging_60) : '—'}</td>
        <td class="neg">${Number(c.aging_90) ? money(c.aging_90) : '—'}</td>
        <td class="neg"><b>${Number(c.aging_90p) ? money(c.aging_90p) : '—'}</b></td>
        <td>${esc(c.last_payment_date || '—')}</td>
      </tr>`).join('') || '<tr><td colspan="8" class="muted">مفيش متأخرات — أو المزامنة مع قيود لسه</td></tr>'}
    </table></div>
    <div class="section-title"><span>آخر الزيارات</span></div>
    <div class="table-wrap"><table>
      <tr><th>التاريخ</th><th>المندوب</th><th>العميل</th><th>الحالة</th><th>النتيجة</th><th>المدة</th><th>مرفقات</th></tr>
      ${visits.slice(-15).reverse().map(v => `<tr>
        <td>${esc(String(v.date).slice(0, 10))}</td><td>${esc(v.rep_name)}</td><td>${esc(v.customer_name)}</td>
        <td><span class="badge ${v.status === 'تمت' ? 'cool' : 'gray'}">${esc(v.status)}</span></td>
        <td>${esc(v.outcome || '—')}</td><td>${v.duration_min ? v.duration_min + ' د' : '—'}</td>
        <td>${attachLinks(v)}</td>
      </tr>`).join('') || '<tr><td colspan="7" class="muted">لسه مفيش زيارات</td></tr>'}
    </table></div>`;
}

// ----- التقرير اليومي وخطوط السير -----
function adDaily() {
  const date = S.dailyDate || new Date().toISOString().slice(0, 10);
  const rep = S.daily;
  return `
    <div class="card">
      <div class="flex">
        <div><label>تاريخ التقرير</label><input type="date" id="dr-date" value="${esc(date)}" max="${new Date().toISOString().slice(0, 10)}"></div>
        <div style="flex:none;align-self:flex-end"><button class="btn" onclick="A.loadDaily()">عرض التقرير</button></div>
        <div style="flex:none;align-self:flex-end"><button class="btn ghost" onclick="A.loadDaily(-1)">← اليوم اللي فات</button></div>
      </div>
    </div>
    ${!rep ? '<div class="empty"><div class="big">📍</div>اختار التاريخ واضغط "عرض التقرير"</div>' : `
      ${rep.trackingEnabled ? '' : '<div class="card" style="border-right:4px solid var(--amber)">⚠️ تتبع خطوط السير مقفول من الإعدادات — الزيارات بتتسجل عادي بس المسافات مش هتظهر.</div>'}
      <div class="section-title"><span>ملخص يوم ${esc(rep.dayName)} — ${esc(rep.date)}</span></div>
      <div class="kpi-grid">
        <div class="kpi"><div class="num">${rep.totals.visitsDone}</div><div class="lbl">زيارة منفذة</div></div>
        <div class="kpi"><div class="num">${rep.totals.plannedDone}/${rep.totals.plannedCount}</div><div class="lbl">تغطية خط السير</div>
          ${rep.totals.plannedCount ? '<div class="bar"><i style="width:' + Math.round(rep.totals.plannedDone / rep.totals.plannedCount * 100) + '%"></i></div>' : ''}</div>
        <div class="kpi"><div class="num" style="color:var(--green)">${money(rep.totals.collected)}</div><div class="lbl">تحصيلات اليوم (${esc(rep.currency || cur())})</div></div>
        <div class="kpi"><div class="num">${money(rep.totals.netSales)}</div><div class="lbl">صافي مبيعات اليوم</div></div>
        <div class="kpi"><div class="num">${rep.totals.distanceKm}</div><div class="lbl">كم مقطوعة</div></div>
        <div class="kpi"><div class="num">${rep.totals.activeReps}/${rep.totals.totalReps}</div><div class="lbl">مندوب نشط</div></div>
      </div>
      <div class="flex" style="margin-bottom:10px">
        <button class="btn ghost sm" onclick="A.sendSummaryNow()">📲 تقرير اليوم على تليجرام</button>
        <button class="btn ghost sm" onclick="A.sendMonthNow()">📅 ملخص الشهر على تليجرام</button>
        <button class="btn ghost sm" onclick="A.sendRepReportsNow()">📝 تقارير المناديب على تليجرام</button>
        <button class="btn amber sm" onclick="A.leaderboard('week')">🏆 ترتيب المناديب</button>
      </div>
      <p class="muted" style="margin-top:-4px">التلاتة بيتبعتوا لوحدهم كل يوم: تقارير المناديب 7 مساءً،
      وتقرير اليوم وملخص الشهر 8 مساءً. وكمان أول ما أي مندوب يكتب تقرير زيارة
      بيوصلك على طول (تقدر تقفلها من الإعدادات).</p>
      <div class="table-wrap"><table>
        <tr><th>المندوب</th><th>المنطقة</th><th>الزيارات</th><th>التغطية</th><th>التحصيلات</th><th>صافي المبيعات</th><th>خارج الخطة</th><th>المسافة</th><th>أول تحرك</th><th>آخر تحرك</th><th>ساعات</th><th>متوسط الزيارة</th><th></th></tr>
        ${rep.reps.map(r => `<tr>
          <td><b>${esc(r.rep_name)}</b></td>
          <td>${esc(r.regionName || '—')}</td>
          <td>${r.visitsDone}${r.visits > r.visitsDone ? ' <span class="muted">(+' + (r.visits - r.visitsDone) + ' مش تمت)</span>' : ''}</td>
          <td>${r.coverage === null ? '—' : '<span class="badge ' + (r.coverage >= 80 ? 'cool' : r.coverage >= 50 ? 'warm' : 'hot') + '">' + r.coverage + '%</span>'}
            <div class="muted" style="font-size:11.5px">${r.plannedDone} من ${r.plannedCount}</div></td>
          <td style="color:var(--green);font-weight:700">${r.collected ? money(r.collected) : '—'}</td>
          <td style="font-weight:700">${r.netSales ? money(r.netSales) : '—'}${r.returns ? '<div class="muted" style="font-size:11.5px">مرتجع ' + money(r.returns) + '</div>' : ''}</td>
          <td>${r.offPlan || '—'}</td>
          <td>${r.distanceKm ? r.distanceKm + ' كم' : (r.visitsDone && !r.points ? '<span class="badge warm">مفيش تتبع</span>' : '<span class="muted">—</span>')}</td>
          <td>${esc(r.firstTime || '—')}</td>
          <td>${esc(r.lastTime || '—')}</td>
          <td>${r.workMins ? Math.floor(r.workMins / 60) + ':' + String(r.workMins % 60).padStart(2, '0') : '—'}</td>
          <td>${r.avgVisitMin ? r.avgVisitMin + ' د' : '—'}</td>
          <td>${(r.trail.length || r.visitMarkers.length) ? `<button class="btn sm ghost" onclick="A.showTrail('${r.rep_id}')">🗺️ خط سيره</button>` : '<span class="muted">مفيش تتبع</span>'}</td>
        </tr>`).join('') || '<tr><td colspan="13" class="muted">مفيش مناديب</td></tr>'}
      </table></div>
      ${rep.reps.filter(r => r.missed.length).map(r => `
        <div class="card">
          <h3>⚠️ عملاء ${esc(r.rep_name)} اللي متزاروش (${r.missed.length})</h3>
          <div class="muted">${r.missed.map(esc).join(' • ')}</div>
        </div>`).join('')}
      <button class="btn ghost full" onclick="A.exportDaily()">⬇️ تنزيل التقرير Excel</button>
    `}`;
}

A.loadDaily = async (offset) => {
  let date = ($('#dr-date') || {}).value || new Date().toISOString().slice(0, 10);
  if (offset) {
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + offset);
    date = d.toISOString().slice(0, 10);
  }
  S.dailyDate = date;
  toast('⏳ بجهز تقرير ' + date);
  try {
    const res = await api('dailyReport', { date: date });
    S.daily = res.report;
    render();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.showTrail = async (repId) => {
  const r = (S.daily.reps || []).find(x => String(x.rep_id) === String(repId));
  if (!r) return;
  if (typeof L === 'undefined') {
    busyOn('بيحمّل الخريطة...');
    try { await loadLeaflet(); }
    catch (e) { busyOff(); return toast(e.message, 'err'); }
    busyOff();
  }
  openModal(`
    <h2>🗺️ خط سير ${esc(r.rep_name)}</h2>
    <p class="modal-sub">${esc(S.daily.date)} — ${r.distanceKm} كم، ${r.visitsDone} زيارة، ${r.points} نقطة تتبع</p>
    <div id="map-pick"></div>
    <div class="muted mt">— خط أزرق متصل: تحرك متتبع • - - خط رمادي متقطع: فجوة (التطبيق كان مقفول) • 🟢 بداية اليوم • 🔴 آخر نقطة • 📍 زيارات</div>
    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, () => {
    const map = L.map('map-pick');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const pts = r.trail.map(p => [p[0], p[1]]);
    const bounds = [];
    const mins = t => { const p = String(t || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
    if (pts.length > 1) {
      // المسار المتصل بيتقسم: خط متصل للتحرك المتتبع، ومتقطع للفجوات (التطبيق كان مقفول)
      for (let i = 1; i < r.trail.length; i++) {
        const gap = mins(r.trail[i][2]) - mins(r.trail[i - 1][2]);
        const seg = [pts[i - 1], pts[i]];
        if (gap > 25) {
          L.polyline(seg, { color: '#94a3b8', weight: 3, opacity: .8, dashArray: '7,7' }).addTo(map)
            .bindPopup('فجوة ' + gap + ' دقيقة — التطبيق كان مقفول');
        } else {
          L.polyline(seg, { color: '#2f6fed', weight: 4, opacity: .8 }).addTo(map);
        }
      }
      L.circleMarker(pts[0], { radius: 7, color: '#16a34a', fillColor: '#16a34a', fillOpacity: 1 })
        .addTo(map).bindPopup('البداية ' + esc(r.trail[0][2]));
      L.circleMarker(pts[pts.length - 1], { radius: 7, color: '#dc2626', fillColor: '#dc2626', fillOpacity: 1 })
        .addTo(map).bindPopup('آخر نقطة ' + esc(r.trail[r.trail.length - 1][2]));
    }
    // نقاط التتبع نفسها
    r.trail.forEach((p, i) => {
      if (i === 0 || i === r.trail.length - 1) return;
      L.circleMarker([p[0], p[1]], { radius: 3, color: '#2f6fed', fillColor: '#2f6fed', fillOpacity: .9, weight: 1 })
        .addTo(map).bindPopup(esc(p[2]));
    });
    pts.forEach(p => bounds.push(p));
    r.visitMarkers.forEach(v => {
      const color = v.status === 'تمت' ? '#16a34a' : '#dc2626';
      L.marker([v.lat, v.lng]).addTo(map)
        .bindPopup('<b>' + esc(v.name) + '</b><br>' + esc(v.time || '') + ' — ' + esc(v.status) +
          (v.distance_m !== '' && v.distance_m != null ? '<br>على بعد ' + v.distance_m + ' م من العميل' : ''));
      L.circleMarker([v.lat, v.lng], { radius: 10, color: color, fill: false, weight: 3 }).addTo(map);
      bounds.push([v.lat, v.lng]);
    });
    if (bounds.length) map.fitBounds(bounds, { padding: [25, 25] });
    else map.setView([24.7136, 46.6753], 11);
    setTimeout(() => map.invalidateSize(), 250);
    return () => map.remove();
  });
};

A.followupsAdmin = async () => {
  toast('⏳ بجيب المتابعات...');
  try {
    const r = await api('followupsAdmin', {});
    openModal(`
      <h2>📌 متابعات المناديب</h2>
      <p class="modal-sub">وعود الدفع والمتابعات المفتوحة — والمتأخرة عن ميعادها.</p>
      <div class="table-wrap"><table>
        <tr><th>المندوب</th><th>مفتوحة</th><th>متأخرة</th><th>وعود دفع</th><th>مبلغ متأخر</th></tr>
        ${r.reps.map(x => `<tr>
          <td><b>${esc(x.rep_name)}</b></td><td>${x.open}</td>
          <td>${x.late ? '<span class="badge hot">' + x.late + '</span>' : '—'}</td>
          <td class="pos">${money(x.promised)}</td>
          <td class="neg">${x.lateAmount ? money(x.lateAmount) : '—'}</td>
        </tr>`).join('') || '<tr><td colspan="5" class="muted">مفيش متابعات مفتوحة</td></tr>'}
      </table></div>
      ${r.late.length ? `<div class="section-title"><span style="color:var(--red)">⚠️ متأخرة عن ميعادها (${r.late.length})</span></div>
        <div class="table-wrap"><table>
          <tr><th>العميل</th><th>المندوب</th><th>النوع</th><th>الميعاد</th><th>متأخرة</th><th>المبلغ</th><th>الملاحظة</th></tr>
          ${r.late.map(f => `<tr>
            <td><b>${esc(f.customer_name)}</b></td><td>${esc(f.rep_name)}</td>
            <td>${f.type === 'وعد دفع' ? '💰 وعد دفع' : '📌 متابعة'}</td>
            <td>${esc(f.due_date)}</td>
            <td><span class="badge hot">${f.lateDays} يوم</span></td>
            <td>${f.amount ? money(f.amount) : '—'}</td>
            <td class="muted">${esc(f.note || '')}</td>
          </tr>`).join('')}
        </table></div>` : '<div class="card" style="border-right:4px solid var(--green)">✅ مفيش متابعات متأخرة</div>'}
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.sendSummaryNow = async () => {
  toast('⏳ بجهز التقرير وببعته...');
  try { const r = await api('sendDailySummary', {}); toast(r.message, 'ok'); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// الاتنين دول بيرجّعوا فورًا والإرسال بيكمّل في الخلفية — عشان التقرير
// لما يكبر مكانش بيلحق يخلّص جوه الطلب وكان بيدي تايم أوت
A.sendMonthNow = async () => {
  toast('⏳ بجهز ملخص الشهر...');
  try { const r = await api('sendMonthSummaryNow', {}); toast(r.message, 'ok'); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.sendRepReportsNow = async () => {
  toast('⏳ بجهز تقارير المناديب...');
  try { const r = await api('sendRepReportsNow', { date: (S.daily && S.daily.date) || '' }); toast(r.message, 'ok'); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.exportDaily = () => {
  const rows = (S.daily.reps || []).map(r => ({
    'التاريخ': S.daily.date, 'المندوب': r.rep_name, 'المنطقة': r.regionName || '',
    'زيارات منفذة': r.visitsDone, 'التحصيلات': r.collected, 'صافي المبيعات': r.netSales, 'المرتجعات': r.returns,
    'إجمالي الزيارات': r.visits, 'عملاء الخطة': r.plannedCount, 'اتزاروا من الخطة': r.plannedDone,
    'نسبة التغطية %': r.coverage === null ? '' : r.coverage, 'زيارات خارج الخطة': r.offPlan,
    'المسافة كم': r.distanceKm, 'أول تحرك': r.firstTime, 'آخر تحرك': r.lastTime,
    'دقائق العمل': r.workMins, 'متوسط الزيارة دقيقة': r.avgVisitMin,
    'عملاء متزاروش': r.missed.join(' | ')
  }));
  downloadCsv('التقرير_اليومي_' + S.daily.date, rows);
};

// ----- الطلبات والتحصيلات (أدمن) -----
function adSales() {
  const d = S.sales;
  if (!d) {
    A.loadSales();
    return '<div class="empty"><div class="big">⏳</div>بيحمل الطلبات والتحصيلات...</div>';
  }
  const orders = (d.orders || []).slice().reverse();
  const cols = (d.collections || []).slice().reverse();
  const pending = orders.filter(o => o.status !== 'مرسل').length + cols.filter(c => c.status !== 'مرسل').length;
  const totalOrders = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const totalCols = cols.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const sub = S.salesTab || 'orders';

  return `
    <div class="kpi-grid">
      <div class="kpi"><div class="num">${orders.length}</div><div class="lbl">طلب مسجل</div></div>
      <div class="kpi"><div class="num">${money(totalOrders)}</div><div class="lbl">قيمة الطلبات (${esc(d.currency)})</div></div>
      <div class="kpi"><div class="num" style="color:var(--green)">${money(totalCols)}</div><div class="lbl">إجمالي التحصيلات</div></div>
      <div class="kpi"><div class="num" style="color:${pending ? 'var(--amber)' : 'var(--green)'}">${pending}</div><div class="lbl">مستني الإرسال لقيود</div></div>
    </div>
    ${pending ? `<button class="btn amber full" onclick="A.pushPending()">📤 ابعت كل المعلق لقيود (${pending})</button><div class="mt"></div>` : ''}
    <div class="pill-row">
      <button class="pill ${sub === 'orders' ? 'active' : ''}" onclick="A.salesTab('orders')">🛒 الطلبات</button>
      <button class="pill ${sub === 'collections' ? 'active' : ''}" onclick="A.salesTab('collections')">💵 التحصيلات</button>
      <button class="pill ${sub === 'cash' ? 'active' : ''}" onclick="A.salesTab('cash')">💰 عهد المناديب</button>
      <button class="pill ${sub === 'expenses' ? 'active' : ''}" onclick="A.salesTab('expenses')">🧾 المصروفات</button>
      <button class="pill ${sub === 'journal' ? 'active' : ''}" onclick="A.salesTab('journal')">📒 ترحيل المصروفات لقيود</button>
      <button class="pill ${sub === 'bank' ? 'active' : ''}" onclick="A.salesTab('bank')">🏦 مطابقة البنك</button>
    </div>
    ${sub === 'bank' ? adBank() : sub === 'journal' ? adExpJournal() : sub === 'expenses' ? adExpenses() : sub === 'orders' ? `
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>مرجع CRM</th><th>العميل</th><th>المندوب</th><th>الأصناف</th><th>الإجمالي</th><th>الحالة</th><th></th></tr>
        ${orders.map(o => `<tr>
          <td>${esc(String(o.date).slice(0, 10))} <span class="muted">${esc(o.time || '')}</span></td>
          <td style="direction:ltr;text-align:right">${o.ref_no ? '<b>' + esc(o.ref_no) + '</b>' : '<span class="muted">—</span>'}</td>
          <td><b>${esc(o.customer_name)}</b></td>
          <td>${esc(o.rep_name)}</td>
          <td>${o.items_count}</td>
          <td><b>${money(o.total)}</b></td>
          <td>${statusBadge(o.status, o.error)}</td>
          <td style="white-space:nowrap">
            <button class="btn sm ghost" onclick="A.orderView('${o.id}')">تفاصيل</button>
            ${o.status !== 'مرسل' ? `<button class="btn sm" onclick="A.pushOrder('${o.id}')">📤 ابعت</button>` : ''}
          </td></tr>`).join('') || '<tr><td colspan="8" class="muted">مفيش طلبات لسه</td></tr>'}
      </table></div>`
    : sub === 'collections' ? `
      ${(d.byMethod || []).length ? `<div class="kpi-grid">
        ${d.byMethod.map(m => `<div class="kpi">
          <div class="num" style="color:${m.custody ? 'var(--amber)' : 'var(--green)'}">${money(m.total)}</div>
          <div class="lbl">${esc(m.method)} (${m.count})${m.custody ? ' — عهدة' : ''}</div>
          ${m.pushed < m.total ? '<div class="muted" style="font-size:11px">في قيود: ' + money(m.pushed) + '</div>' : ''}
        </div>`).join('')}
      </div>` : ''}
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>سند رقم</th><th>مرجع CRM</th><th>العميل</th><th>المندوب</th><th>المبلغ</th><th>الطريقة</th><th>المرجع</th><th>الحالة</th><th>العهدة</th><th></th></tr>
        ${cols.map(c => `<tr>
          <td>${esc(String(c.date).slice(0, 10))} <span class="muted">${esc(c.time || '')}</span></td>
          <td><b>${esc(c.voucher || '—')}</b></td>
          <td style="direction:ltr;text-align:right">${c.ref_no ? '<b>' + esc(c.ref_no) + '</b>' : '<span class="muted">—</span>'}</td>
          <td><b>${esc(c.customer_name)}</b></td>
          <td>${esc(c.rep_name)}</td>
          <td><b style="color:var(--green)">${money(c.amount)}</b></td>
          <td>${esc(c.method)}</td>
          <td>${esc(c.reference || '—')}</td>
          <td>${c.status === 'بانتظار البنك' ? '<span class="badge warm">🏦 مستني البنك</span>'
              : c.status === 'مطابق' ? '<span class="badge info">🏦 اتطابق</span>'
              : statusBadge(c.status, c.error)}
            ${c.bank_name ? '<div class="muted" style="font-size:11px">' + esc(c.bank_name) + '</div>' : ''}</td>
          <td>${c.settlement_id ? '<span class="badge cool">اتورد</span>' : (c.method === 'كاش' ? '<span class="badge warm">في العهدة</span>' : '—')}</td>
          <td style="white-space:nowrap">
            ${c.receipt ? `<button class="btn sm ghost" onclick="A.viewReceipt('${c.id}')">📄 السند</button>`
              : c.signature ? attachLinks({ signature: c.signature })
              : '<span class="muted" style="font-size:11px">مفيش سند</span>'}
            ${c.status !== 'مرسل' ? `<button class="btn sm" onclick="A.pushCollection('${c.id}')">📤 ابعت</button>` : ''}
          </td>
        </tr>`).join('') || '<tr><td colspan="11" class="muted">مفيش تحصيلات لسه</td></tr>'}
      </table></div>`
    : `
      <div class="table-wrap"><table>
        <tr><th>المندوب</th><th>رصيد بداية</th><th>+ تحصيلات</th><th>− مصروفات</th><th>= اللي معاه</th><th>الصرف</th><th></th></tr>
        ${(d.repCash || []).map(r => `<tr>
          <td><b>${esc(r.rep_name)}</b></td>
          <td>${money(r.opening)}${r.openingDate ? '<div class="muted" style="font-size:11px">' + esc(r.openingDate) + '</div>' : ''}</td>
          <td class="pos">${money(r.collections)}</td>
          <td class="neg">${money(r.expenses)}</td>
          <td><b style="color:${r.cash ? 'var(--amber)' : 'inherit'}">${money(r.cash)} ${esc(d.currency)}</b></td>
          <td>${r.canSpend ? '<span class="badge warm">مسموح</span>' : '<span class="badge gray">ممنوع</span>'}</td>
          <td style="white-space:nowrap">
            <button class="btn sm ghost" onclick="A.openingForm('${r.rep_id}','${esc(r.rep_name)}',${r.opening})">رصيد بداية</button>
            ${(r.cash || r.count) ? `<button class="btn sm green" onclick="A.settleForm('${r.rep_id}','${esc(r.rep_name)}',${r.cash})">✔ استلام</button>` : ''}
          </td>
        </tr>`).join('') || '<tr><td colspan="7" class="muted">مفيش مناديب</td></tr>'}
      </table></div>
      <div class="section-title"><span>المصروفات (${(d.expenses || []).length})</span></div>
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>المندوب</th><th>النوع</th><th>المبلغ</th><th>البيان</th><th>الحالة</th><th></th></tr>
        ${(d.expenses || []).slice().reverse().slice(0, 60).map(e => `<tr>
          <td>${esc(String(e.date).slice(0, 10))}</td><td>${esc(e.rep_name)}</td>
          <td><span class="badge info">${esc(e.category)}</span></td>
          <td><b class="neg">${money(e.amount)}</b></td>
          <td>${esc(e.description || '')}</td>
          <td>${e.settlement_id ? '<span class="badge cool">اتقفل</span>' : '<span class="badge warm">مفتوح</span>'}</td>
          <td>${e.settlement_id ? '' : `<button class="btn sm red" onclick="A.deleteExpense('${e.id}')">حذف</button>`}</td>
        </tr>`).join('') || '<tr><td colspan="7" class="muted">مفيش مصروفات</td></tr>'}
      </table></div>
      <div class="section-title"><span>سجل التوريدات</span></div>
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>المندوب</th><th>رصيد بداية</th><th>تحصيلات</th><th>مصروفات</th><th>المستحق</th><th>المستلم</th><th>الباقي</th><th>استلمها</th></tr>
        ${(d.settlements || []).slice().reverse().map(s => `<tr>
          <td>${esc(String(s.date).slice(0, 10))}</td><td>${esc(s.rep_name)}</td>
          <td>${money(s.opening)}</td><td class="pos">${money(s.collections_total)}</td>
          <td class="neg">${money(s.expenses_total)}</td><td>${money(s.balance)}</td>
          <td><b>${money(s.amount)}</b></td>
          <td>${Number(s.carried) ? '<span class="badge warm">' + money(s.carried) + '</span>' : '—'}</td>
          <td>${esc(s.admin_name || '')}</td>
        </tr>`).join('') || '<tr><td colspan="9" class="muted">مفيش توريدات</td></tr>'}
      </table></div>`}`;
}

// ----- تقرير المصروفات (بأي فترة، حتى القديمة والمؤرشفة) -----
function adExpenses() {
  const r = S.exp;
  const reps = (S.data.users || []).filter(u => u.role === 'rep');
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  const cats = (r && r.categories) || [];
  return `
    <div class="card">
      <h3>🧾 تقرير المصروفات</h3>
      <div class="grid2">
        <div><label>من تاريخ</label><input type="date" id="ex-from" value="${esc((r && r.from) || monthStart)}"></div>
        <div><label>إلى تاريخ</label><input type="date" id="ex-to" value="${esc((r && r.to) || today)}"></div>
      </div>
      <div class="grid2">
        <div><label>المندوب</label>
          <select id="ex-rep"><option value="">كل المناديب</option>
            ${reps.map(u => `<option value="${esc(u.id)}" ${S.expRep === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}
          </select></div>
        <div><label>نوع المصروف</label>
          <select id="ex-cat"><option value="">كل الأنواع</option>
            ${cats.map(c => `<option ${S.expCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select></div>
      </div>
      <label><input type="checkbox" id="ex-arch" ${S.expArch ? 'checked' : ''} style="width:auto"> ضم المصروفات المؤرشفة (الأقدم من سنة)</label>
      <div class="flex mt">
        <button class="btn" onclick="A.loadExpenses()">عرض التقرير</button>
        <button class="btn ghost" onclick="A.quickExp('month')">الشهر ده</button>
        <button class="btn ghost" onclick="A.quickExp('year')">من أول السنة</button>
        <button class="btn ghost" onclick="A.quickExp('all')">من البداية</button>
      </div>
    </div>
    ${!r ? '<div class="empty"><div class="big">🧾</div>حدد الفترة واضغط "عرض التقرير"</div>' : `
      <div class="kpi-grid">
        <div class="kpi"><div class="num" style="color:var(--red)">${money(r.total)}</div>
          <div class="lbl">إجمالي المصروفات (${esc(r.currency)})</div></div>
        <div class="kpi"><div class="num">${r.count}</div><div class="lbl">عدد الحركات</div></div>
        ${r.byRep.slice(0, 2).map(x => `<div class="kpi"><div class="num">${money(x.total)}</div>
          <div class="lbl">${esc(x.name)}</div></div>`).join('')}
      </div>
      ${r.byCategory.length ? `<div class="section-title"><span>حسب النوع</span></div>
        <div class="table-wrap"><table>
          <tr><th>النوع</th><th>الإجمالي</th><th>النسبة</th></tr>
          ${r.byCategory.map(c => `<tr><td><span class="badge info">${esc(c.name)}</span></td>
            <td><b>${money(c.total)}</b></td>
            <td>${r.total ? Math.round(c.total / r.total * 100) : 0}%</td></tr>`).join('')}
        </table></div>` : ''}
      ${r.byRep.length > 1 ? `<div class="section-title"><span>حسب المندوب</span></div>
        <div class="table-wrap"><table>
          <tr><th>المندوب</th><th>الإجمالي</th><th>النسبة</th></tr>
          ${r.byRep.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${money(x.total)}</td>
            <td>${r.total ? Math.round(x.total / r.total * 100) : 0}%</td></tr>`).join('')}
        </table></div>` : ''}
      <div class="section-title"><span>التفاصيل (${r.rows.length}${r.truncated ? ' من ' + r.count : ''})</span>
        <button class="btn sm ghost" onclick="A.exportExpenses()">⬇️ تنزيل Excel</button></div>
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>سند رقم</th><th>المندوب</th><th>النوع</th><th>المبلغ</th><th>البيان</th>
            <th>قيود</th><th>التوريد</th></tr>
        ${r.rows.map(e => `<tr>
          <td>${esc(e.date)} <span class="muted">${esc(e.time || '')}</span></td>
          <td><b>${esc(e.voucher || '—')}</b></td>
          <td>${esc(e.rep_name)}</td>
          <td><span class="badge info">${esc(e.category)}</span></td>
          <td><b class="neg">${money(e.amount)}</b></td>
          <td>${esc(e.description || '')}</td>
          <td>${e.pushStatus === 'مرحّل' ? '<span class="badge cool">' + esc(e.journalRef || ('قيد ' + e.entryId)) + '</span>'
                : e.pushStatus === 'فشل' ? '<span class="badge hot">فشل</span>'
                : '<span class="badge gray">لسه</span>'}</td>
          <td>${e.settled ? '<span class="badge cool">اتورد ' + esc(e.settledDate) + '</span>'
                          : '<span class="badge warm">مفتوح</span>'}</td>
        </tr>`).join('') || '<tr><td colspan="8" class="muted">مفيش مصروفات في الفترة دي</td></tr>'}
      </table></div>
      ${r.truncated ? '<p class="muted">معروض أول 500 حركة — ضيّق الفترة أو نزّل الملف للتفاصيل الكاملة.</p>' : ''}
    `}`;
}

A.loadExpenses = async () => {
  const payload = {
    from: ($('#ex-from') || {}).value || '', to: ($('#ex-to') || {}).value || '',
    rep_id: ($('#ex-rep') || {}).value || '', category: ($('#ex-cat') || {}).value || '',
    includeArchive: ($('#ex-arch') || {}).checked || false
  };
  S.expRep = payload.rep_id; S.expCat = payload.category; S.expArch = payload.includeArchive;
  toast('⏳ بجهز التقرير...');
  try { S.exp = await api('expenseReport', payload); render(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.quickExp = (kind) => {
  const today = new Date().toISOString().slice(0, 10);
  const from = kind === 'month' ? today.slice(0, 8) + '01'
             : kind === 'year' ? today.slice(0, 4) + '-01-01' : '';
  $('#ex-from').value = from;
  $('#ex-to').value = today;
  if (kind === 'all') $('#ex-arch').checked = true;
  A.loadExpenses();
};
A.exportExpenses = () => {
  const rows = (S.exp.rows || []).map(e => ({
    'التاريخ': e.date, 'الوقت': e.time, 'رقم السند': e.voucher || '',
    'المندوب': e.rep_name, 'النوع': e.category,
    'المبلغ': e.amount, 'البيان': e.description,
    'مرجع القيد': e.journalRef || '',
    'رقم القيد في قيود': e.pushStatus === 'مرحّل' ? e.entryId : (e.pushStatus || 'لسه'),
    'حالة التوريد': e.settled ? 'اتورد ' + e.settledDate : 'مفتوح'
  }));
  downloadCsv('تقرير_المصروفات_' + (S.exp.from || 'من_البداية') + '_' + (S.exp.to || 'للنهارده'), rows);
};

// ----- ترحيل مصروفات المناديب لقيود كقيد يومية -----
// المندوب كتب: رقم السند + البيان + القيمة + التاريخ.
// الأدمن هنا بيحدد: الحساب لكل مصروف + فيه ضريبة ولا لأ + وبيرحّل.
function adExpJournal() {
  const r = S.expj;
  if (!r) { A.loadExpJournal(); return '<div class="empty"><div class="big">⏳</div>بيحمل المصروفات...</div>'; }
  const accs = A._accounts || [];
  const rows = (r.rows || []).filter(e => !S.expjRep || String(e.rep_id) === String(S.expjRep));
  const ready = rows.filter(e => e.account_id);
  const accSelect = (id, current) => `<select class="exj-acc" data-id="${esc(id)}" onchange="A.expjSet('${esc(id)}','acc',this.value)">
      ${accs.length
        ? '<option value="">— اختار الحساب —</option>' + accs.map(a =>
            `<option value="${esc(String(a.id))}" ${String(a.id) === String(current || '') ? 'selected' : ''}>${esc(a.name)}</option>`).join('')
        : `<option value="${esc(String(current || ''))}">${current ? 'حساب ' + esc(String(current)) : '— اضغط جيب الحسابات —'}</option>`}
    </select>`;

  return `
    <div class="card">
      <h3>📒 ترحيل المصروفات لقيود (قيد يومية)</h3>
      <p class="muted">المندوب سجّل السند والبيان والقيمة والتاريخ. انت اللي بتحدد الحساب والضريبة وبترحّل.
      أرقام السندات كلها بتتكتب في تفاصيل القيد على قيود عشان تبقى مرجع.</p>
      ${!accs.length ? `<button class="btn sm" onclick="A.expjAccounts()">🔄 جيب الحسابات من قيود</button>` : ''}
      <div class="grid2 mt">
        <div><label>الحساب الدائن (الفلوس خرجت منه)</label>
          <select id="exj-credit">
            ${accs.length
              ? '<option value="">— اختار —</option>' + accs.map(a =>
                  `<option value="${esc(String(a.id))}" ${String(a.id) === String(r.creditAccount || '') ? 'selected' : ''}>${esc(a.name)}</option>`).join('')
              : `<option value="${esc(String(r.creditAccount || ''))}">${r.creditAccount ? 'حساب ' + esc(String(r.creditAccount)) : '— اضغط جيب الحسابات —'}</option>`}
          </select></div>
        <div><label>حساب ضريبة المدخلات (${r.vatPercent}%)</label>
          <select id="exj-vatacc">
            ${accs.length
              ? '<option value="">— اختار —</option>' + accs.map(a =>
                  `<option value="${esc(String(a.id))}" ${String(a.id) === String(r.vatAccount || '') ? 'selected' : ''}>${esc(a.name)}</option>`).join('')
              : `<option value="${esc(String(r.vatAccount || ''))}">${r.vatAccount ? 'حساب ' + esc(String(r.vatAccount)) : '— اضغط جيب الحسابات —'}</option>`}
          </select></div>
      </div>
      <div class="flex mt">
        <button class="btn ghost sm" onclick="A.expjSaveAccounts()">💾 احفظ الحسابات دي</button>
        <button class="btn ghost sm" onclick="A.expjDefaults()">⚙️ حساب افتراضي لكل نوع مصروف</button>
        <button class="btn ghost sm" onclick="A.loadExpJournal()">🔄 تحديث</button>
      </div>
      ${(!r.creditAccount) ? '<p class="muted mt" style="color:var(--amber)">⚠️ لازم تحدد الحساب الدائن وتحفظه قبل أي ترحيل.</p>' : ''}
    </div>

    ${!rows.length ? '<div class="empty"><div class="big">✅</div>مفيش مصروفات مستنية الترحيل</div>' : `
    <div class="card">
      <div class="grid2">
        <div><label>المندوب</label>
          <select onchange="S.expjRep=this.value; render()">
            <option value="">كل المناديب</option>
            ${(S.data.users || []).filter(u => u.role === 'rep').map(u =>
              `<option value="${esc(u.id)}" ${String(S.expjRep) === String(u.id) ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}
          </select></div>
        <div><label>تاريخ القيد</label><input type="date" id="exj-date" value="${todayISO()}"></div>
      </div>
      <div class="flex mt">
        <button class="btn ghost sm" onclick="A.expjSelectAll(true)">✅ حدد الكل</button>
        <button class="btn ghost sm" onclick="A.expjSelectAll(false)">⬜ إلغاء التحديد</button>
        <button class="btn ghost sm" onclick="A.expjBulkAcc()">📌 طبّق حساب على المحدد</button>
        <button class="btn ghost sm" onclick="A.expjBulkVat(true)">➕ شامل ضريبة</button>
        <button class="btn ghost sm" onclick="A.expjBulkVat(false)">➖ من غير ضريبة</button>
      </div>
    </div>
    <div class="section-title"><span>مستني الترحيل (${rows.length}) — جاهز منهم ${ready.length}</span>
      <button class="btn sm amber" onclick="A.expjPreview()">👁 معاينة القيد</button></div>
    <div class="table-wrap"><table>
      <tr><th></th><th>التاريخ</th><th>سند رقم</th><th>المندوب</th><th>النوع</th><th>المبلغ</th>
          <th>البيان</th><th>الحساب في قيود</th><th>شامل ضريبة؟</th><th></th></tr>
      ${rows.map(e => `<tr>
        <td><input type="checkbox" class="exj-sel" data-id="${esc(e.id)}" ${e.account_id ? 'checked' : ''}></td>
        <td>${esc(e.date)}</td>
        <td><b>${esc(e.voucher || '—')}</b></td>
        <td>${esc(e.rep_name)}</td>
        <td><span class="badge info">${esc(e.category)}</span></td>
        <td><b class="neg">${money(e.amount)}</b></td>
        <td>${esc(e.description || '')}</td>
        <td>${accSelect(e.id, e.account_id)}</td>
        <td style="text-align:center"><input type="checkbox" class="exj-vat" data-id="${esc(e.id)}"
            ${e.has_vat ? 'checked' : ''} onchange="A.expjSet('${esc(e.id)}','vat',this.checked)"></td>
        <td>${e.push_status === 'فشل' ? '<span class="badge hot" title="' + esc(e.push_error || '') + '">فشل قبل كده</span>' : ''}</td>
      </tr>`).join('')}
    </table></div>
    <p class="muted">المبلغ اللي "شامل ضريبة" بيتقسم: الصافي على حساب المصروف، والضريبة على حساب المدخلات — والإجمالي بيتخصم من الحساب الدائن.</p>
    `}`;
}

A.loadExpJournal = async () => {
  if (A._expjLoading) return;
  A._expjLoading = true;
  try {
    S.expj = await api('expensesToPush', {});
    if (!A._accounts || !A._accounts.length) { try { await A.expjAccounts(true); } catch (e) { /* الشاشة بتشتغل من غيرهم */ } }
    render();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
  finally { A._expjLoading = false; }
};
A.expjAccounts = async (quiet) => {
  if (!quiet) toast('⏳ بجيب الحسابات من قيود...');
  const r = await api('qoyodLists', {});
  A._accounts = r.accounts || [];
  if (!quiet) { toast(A._accounts.length ? 'جبت ' + A._accounts.length + ' حساب ✅' : (r.accountsError || 'مفيش حسابات'), A._accounts.length ? 'ok' : 'err'); render(); }
};
/** بيحفظ اختيار الأدمن في الذاكرة عشان ميضيعش لما الشاشة تترسم تاني */
A.expjSet = (id, what, val) => {
  const row = (S.expj.rows || []).find(x => String(x.id) === String(id));
  if (!row) return;
  if (what === 'acc') row.account_id = val; else row.has_vat = !!val;
};
A.expjSelectAll = (on) => { document.querySelectorAll('.exj-sel').forEach(c => c.checked = on); };
A.expjSelected = () => Array.from(document.querySelectorAll('.exj-sel'))
  .filter(c => c.checked).map(c => c.dataset.id);
A.expjBulkAcc = () => {
  const accs = A._accounts || [];
  if (!accs.length) return toast('اضغط "جيب الحسابات من قيود" الأول', 'err');
  const ids = A.expjSelected();
  if (!ids.length) return toast('حدد المصروفات الأول', 'err');
  A._expjBulkIds = ids;
  openModal(`
    <h2>📌 حساب للمصروفات المحددة (${ids.length})</h2>
    <label>الحساب في قيود</label>
    <select id="exj-bulk-acc">${accs.map(a => `<option value="${esc(String(a.id))}">${esc(a.name)}</option>`).join('')}</select>
    <div class="modal-actions">
      <button class="btn" onclick="A.expjBulkAccApply()">طبّق</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.expjBulkAccApply = () => {
  const val = $('#exj-bulk-acc').value;
  const ids = A._expjBulkIds || A.expjSelected();
  closeModal();
  ids.forEach(id => A.expjSet(id, 'acc', val));
  document.querySelectorAll('.exj-sel').forEach(c => {
    if (!c.checked) return;
    const sel = document.querySelector('.exj-acc[data-id="' + c.dataset.id + '"]');
    if (sel) sel.value = val;
  });
  toast('اتطبق على ' + ids.length + ' مصروف', 'ok');
};
A.expjBulkVat = (on) => {
  const ids = A.expjSelected();
  if (!ids.length) return toast('حدد المصروفات الأول', 'err');
  ids.forEach(id => A.expjSet(id, 'vat', on));
  document.querySelectorAll('.exj-vat').forEach(c => { if (ids.indexOf(c.dataset.id) > -1) c.checked = on; });
  toast(on ? 'اتحددوا "شامل ضريبة"' : 'اتشالت الضريبة', 'ok');
};
/** بيجمع اختيارات الأدمن من الشاشة */
A.expjPayload = () => {
  const ids = A.expjSelected();
  const meta = {};
  ids.forEach(id => {
    const acc = document.querySelector('.exj-acc[data-id="' + id + '"]');
    const vat = document.querySelector('.exj-vat[data-id="' + id + '"]');
    meta[id] = { account_id: acc ? acc.value : '', has_vat: vat ? vat.checked : false };
  });
  return { ids: ids, meta: meta, date: ($('#exj-date') || {}).value || todayISO() };
};
A.expjPreview = async () => {
  const p = A.expjPayload();
  if (!p.ids.length) return toast('حدد المصروفات اللي عايز ترحّلها', 'err');
  const missing = p.ids.filter(id => !p.meta[id].account_id);
  if (missing.length) return toast('في ' + missing.length + ' مصروف من غير حساب — حدد الحساب الأول', 'err');
  toast('⏳ بجهز القيد...');
  try {
    const r = await api('pushExpenseJournal', Object.assign({ dryRun: true }, p));
    A._expjDraft = p;
    renderExpjPreview(r.summary);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
function accName(id) {
  const a = (A._accounts || []).find(x => String(x.id) === String(id));
  return a ? a.name : 'حساب ' + id;
}
function renderExpjPreview(s) {
  openModal(`
    <h2>👁 معاينة القيد قبل الترحيل</h2>
    <p class="modal-sub">${esc(s.date)} — ${s.count} سند</p>
    <p class="muted">المرجع في قيود هياخد أول رقم متاح في تسلسل المصروفات (${esc(String(s.ref || '').replace(/_+$/, 'xxxx'))})</p>
    <div class="card">
      <div class="stat-line"><span>إجمالي المصروفات</span><b>${money(s.totalGross)} ${esc(s.currency)}</b></div>
      <div class="stat-line"><span>منها صافي</span><b>${money(s.totalNet)}</b></div>
      <div class="stat-line"><span>منها ضريبة</span><b>${money(s.totalVat)}</b></div>
    </div>
    <div class="section-title"><span>شكل القيد</span></div>
    <div class="table-wrap"><table>
      <tr><th>الحساب</th><th>مدين</th><th>دائن</th></tr>
      ${s.debits.map(d => `<tr><td>${esc(accName(d.account_id))}</td>
        <td><b>${money(d.amount)}</b></td><td class="muted">—</td></tr>`).join('')}
      ${s.credits.map(c => `<tr><td>${esc(accName(c.account_id))}</td>
        <td class="muted">—</td><td><b>${money(c.amount)}</b></td></tr>`).join('')}
      <tr style="background:var(--blue-soft)"><td><b>الإجمالي</b></td>
        <td><b>${money(s.totalDebit)}</b></td><td><b>${money(s.totalCredit)}</b></td></tr>
    </table></div>
    <div class="section-title"><span>السندات اللي جوه القيد</span></div>
    <div class="table-wrap"><table>
      <tr><th>سند</th><th>التاريخ</th><th>المندوب</th><th>البيان</th><th>المبلغ</th><th>ضريبة</th></tr>
      ${s.lines.map(l => `<tr><td><b>${esc(l.voucher || '—')}</b></td><td>${esc(l.date)}</td>
        <td>${esc(l.rep)}</td><td>${esc(l.description || '')}</td>
        <td>${money(l.gross)}</td><td>${l.vat ? money(l.vat) : '—'}</td></tr>`).join('')}
    </table></div>
    ${s.problems && s.problems.length ? `<div class="card" style="border-right:4px solid var(--amber)">
      <b>⚠️ اتساب من القيد:</b><ul>${s.problems.map(p => '<li>' + esc(p) + '</li>').join('')}</ul></div>` : ''}
    <p class="muted mt">وصف القيد على قيود: <b>${esc(s.description)}</b></p>
    <div class="modal-actions">
      <button class="btn amber" onclick="A.expjPush()">📤 رحّل لقيود دلوقتي</button>
      <button class="btn outline" onclick="A.closeModal()">رجوع</button>
    </div>`, null, true);
}
A.expjPush = async () => {
  const p = A._expjDraft;
  if (!p) return toast('اعمل معاينة الأول', 'err');
  closeModal();
  toast('⏳ بيترحّل لقيود...');
  try {
    const r = await api('pushExpenseJournal', p);
    toast(r.message, 'ok');
    A._expjDraft = null;
    A.loadExpJournal();
  } catch (e) { toast(e.msg || 'خطأ في الترحيل', 'err'); A.loadExpJournal(); }
};
A.expjSaveAccounts = async () => {
  const payload = {
    map: (S.expj && S.expj.categoryAccounts) || {},
    creditAccount: ($('#exj-credit') || {}).value || '',
    vatAccount: ($('#exj-vatacc') || {}).value || ''
  };
  try { const r = await api('saveExpenseAccounts', payload); toast(r.message, 'ok'); A.loadExpJournal(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
/** حساب افتراضي لكل نوع مصروف — عشان المرة الجاية يتملي لوحده */
A.expjDefaults = () => {
  const r = S.expj, accs = A._accounts || [];
  if (!accs.length) return toast('اضغط "جيب الحسابات من قيود" الأول', 'err');
  openModal(`
    <h2>⚙️ الحساب الافتراضي لكل نوع مصروف</h2>
    <p class="modal-sub">لما المندوب يسجل مصروف من النوع ده، الحساب ده هيتحدد لوحده.</p>
    ${(r.categories || []).map(c => `
      <label>${esc(c)}</label>
      <select class="exj-def" data-cat="${esc(c)}">
        <option value="">— من غير —</option>
        ${accs.map(a => `<option value="${esc(String(a.id))}" ${String(a.id) === String((r.categoryAccounts || {})[c] || '') ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}
      </select>`).join('')}
    <div class="modal-actions">
      <button class="btn" onclick="A.expjDefaultsSave()">حفظ</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.expjDefaultsSave = async () => {
  const map = {};
  document.querySelectorAll('.exj-def').forEach(s => { if (s.value) map[s.dataset.cat] = s.value; });
  closeModal();
  try {
    const r = await api('saveExpenseAccounts', { map: map });
    toast(r.message, 'ok');
    A.loadExpJournal();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- مطابقة الحوالات البنكية -----
function adBank() {
  const b = S.bank;
  if (!b) { A.loadBank(); return '<div class="empty"><div class="big">⏳</div>بيحمل بيانات البنك...</div>'; }
  const banks = b.banks || [];
  const cur = b.currency;
  return `
    ${!banks.length ? `<div class="card" style="border-right:4px solid var(--amber)">
      <b>⚠️ لسه محددتش بنوكك</b>
      <p class="muted">روح <b>الإعدادات ← البنوك</b> وضيف بنوكك وحساب كل واحد في قيود، وبعدين ارجع هنا.</p>
    </div>` : `
    <div class="card">
      <h3>📥 ارفع كشف حساب البنك</h3>
      <p class="muted">النظام هيطابق التاريخ والمبلغ مع الحوالات اللي المناديب سجلوها.
      المتطابق بس هو اللي هيترفع لقيود على حساب البنك ده.</p>
      <label>البنك</label>
      <select id="bk-bank">${banks.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>
      <div class="flex mt">
        <button class="btn ghost sm" onclick="A.bankTemplate()">📄 نزّل التمبلت</button>
        <input type="file" id="bk-file" accept=".csv,text/csv" style="display:none" onchange="A.bankPreview(this)">
        <button class="btn sm" onclick="document.getElementById('bk-file').click()">⬆️ ارفع الكشف</button>
      </div>
      <p class="muted mt">التمبلت أعمدته: <b>التاريخ · المبلغ · رقم العملية · البيان</b> — احفظه CSV UTF-8.</p>
      <div id="bk-result"></div>
    </div>`}

    <div class="section-title"><span>⏳ حوالات مستنية تأكيد البنك (${(b.pending || []).length})</span></div>
    <div class="table-wrap"><table>
      <tr><th>تاريخ التسجيل</th><th>العميل</th><th>المندوب</th><th>المبلغ</th><th>المرجع</th><th>الحالة</th></tr>
      ${(b.pending || []).map(p => `<tr>
        <td>${esc(p.date)}</td><td><b>${esc(p.customer)}</b></td><td>${esc(p.rep)}</td>
        <td><b>${money(p.amount)}</b></td><td>${esc(p.ref || '—')}</td>
        <td><span class="badge warm">لسه مظهرتش في البنك</span></td>
      </tr>`).join('') || '<tr><td colspan="6" class="muted">مفيش حوالات معلقة 👍</td></tr>'}
    </table></div>

    <div class="section-title"><span>❓ حوالات في البنك ومحدش سجّلها (${(b.rows || []).length})</span></div>
    <div class="table-wrap"><table>
      <tr><th>التاريخ</th><th>البنك</th><th>المبلغ</th><th>رقم العملية</th><th>البيان</th><th></th></tr>
      ${(b.rows || []).map(r => `<tr>
        <td>${esc(r.date)}</td><td>${esc(r.bank_name)}</td>
        <td><b class="pos">${money(r.amount)}</b></td>
        <td>${esc(r.ref || '—')}</td>
        <td class="muted">${esc(r.description || '')}</td>
        <td style="white-space:nowrap">
          ${r.notified ? '<span class="badge info">اتبعت</span>'
            : `<button class="btn sm amber" onclick="A.notifyBank('${r.id}')">📣 اسأل المناديب</button>`}
          <button class="btn sm outline" onclick="A.closeBank('${r.id}')">إقفال</button>
        </td>
      </tr>`).join('') || '<tr><td colspan="6" class="muted">مفيش سطور بنك معلقة 👍</td></tr>'}
    </table></div>
    <p class="muted">"اسأل المناديب" بتبعت لكلهم إشعار في التطبيق وعلى تليجرام بمبلغ الحوالة وتاريخها.</p>`;
}

A.loadBank = async () => {
  if (A._bankLoading) return;
  A._bankLoading = true;
  try { S.bank = await api('bankUnmatched', {}); render(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
  finally { A._bankLoading = false; }
};

A.bankTemplate = () => {
  downloadCsv('تمبلت_كشف_البنك', [{ 'التاريخ': '2026-08-15', 'المبلغ': '5000', 'رقم العملية': '', 'البيان': '' }]);
  toast('املا الصفوف من كشف البنك واحفظه CSV UTF-8', 'ok');
};

A.bankPreview = async (input) => {
  const file = input.files && input.files[0];
  if (!file) return;
  input.value = '';
  const bankId = $('#bk-bank').value;
  const box = document.getElementById('bk-result');
  box.innerHTML = '<div class="card">⏳ بيقرا الكشف...</div>';
  const grid = parseCsv(await file.text());
  if (grid.length < 2) { box.innerHTML = '<div class="card" style="color:var(--red)">الملف فاضي</div>'; return; }
  const headers = grid[0].map(h => String(h).trim());
  const rows = grid.slice(1).map((r, i) => {
    const o = { __row: i + 2 };
    headers.forEach((h, j) => o[h] = r[j] === undefined ? '' : r[j]);
    return o;
  });
  A._bankRows = rows; A._bankId = bankId;
  try {
    const r = await api('bankMatch', { bank_id: bankId, rows: rows, dryRun: true });
    box.innerHTML = bankSummaryHtml(r.summary, true);
  } catch (e) {
    box.innerHTML = '<div class="card" style="color:var(--red)">' + esc(e.msg || 'خطأ') + '</div>';
  }
};

function bankSummaryHtml(s, isPreview) {
  return `
    <div class="card" style="border-right:4px solid ${s.matched ? 'var(--green)' : 'var(--amber)'}">
      <b>${isPreview ? 'نتيجة الفحص (لسه محفظتش حاجة)' : '✅ تم التنفيذ'} — ${esc(s.bank)}</b>
      <div class="stat-line"><span>سطور اتقرت من الكشف</span><b>${s.read}</b></div>
      <div class="stat-line"><span>حوالات هتتطابق وترفع لقيود</span><b class="pos">${s.matched} (${money(s.matchedAmount)} ${esc(s.currency)})</b></div>
      <div class="stat-line"><span>سطور بنك من غير صاحب</span><b class="${s.unmatchedBank ? 'neg' : ''}">${s.unmatchedBank} (${money(s.unmatchedBankAmount)})</b></div>
      <div class="stat-line"><span>حوالات مناديب لسه مظهرتش</span><b>${s.stillPending}</b></div>
      ${s.errorCount ? '<div class="stat-line"><span>سطور فيها مشاكل</span><b class="neg">' + s.errorCount + '</b></div>' : ''}
      ${s.sent !== undefined ? '<div class="stat-line"><span>اتبعت لقيود</span><b class="pos">' + s.sent + '</b></div>' : ''}
    </div>
    ${s.preview && s.preview.length ? `<div class="table-wrap"><table>
      <tr><th>تاريخ البنك</th><th>المبلغ</th><th>العميل</th><th>المندوب</th><th>تاريخ التسجيل</th></tr>
      ${s.preview.map(p => `<tr><td>${esc(p.date)}</td><td><b>${money(p.amount)}</b></td>
        <td>${esc(p.customer)}</td><td>${esc(p.rep)}</td><td>${esc(p.repDate)}</td></tr>`).join('')}
    </table></div>` : ''}
    ${s.errors && s.errors.length ? `<div class="card"><b>⚠️ سطور اتساب:</b>
      ${s.errors.map(e => '<div class="muted">صف ' + e.row + ': ' + esc(e.reason) + '</div>').join('')}</div>` : ''}
    ${s.pushErrors && s.pushErrors.length ? `<div class="card" style="color:var(--red)"><b>فشل إرسال:</b>
      ${s.pushErrors.map(e => '<div>' + esc(e) + '</div>').join('')}</div>` : ''}
    ${isPreview && s.matched ? `<button class="btn green full" onclick="A.bankApply()">✔ نفّذ المطابقة وابعت لقيود</button>` : ''}
    ${isPreview && !s.matched ? '<div class="card muted">مفيش حوالات متطابقة — السطور هتتسجل كـ"من غير صاحب" لو نفّذت.</div>' +
      '<button class="btn amber full" onclick="A.bankApply()">تسجيل سطور البنك من غير مطابقة</button>' : ''}`;
}

A.bankApply = async () => {
  const box = document.getElementById('bk-result');
  box.innerHTML = '<div class="card">⏳ بينفّذ ويبعت لقيود...</div>';
  try {
    const r = await api('bankMatch', { bank_id: A._bankId, rows: A._bankRows, dryRun: false });
    box.innerHTML = bankSummaryHtml(r.summary, false);
    toast(r.message, 'ok');
    S.bank = null; S.sales = null; A.loadBank();
  } catch (e) {
    box.innerHTML = '<div class="card" style="color:var(--red)">' + esc(e.msg || 'خطأ') + '</div>';
  }
};

A.notifyBank = async (id) => {
  if (!confirm('هيتبعت إخطار لكل المناديب بمبلغ الحوالة وتاريخها. نكمل؟')) return;
  try { const r = await api('notifyBankRow', { id: id }); toast(r.message, 'ok'); S.bank = null; A.loadBank(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.closeBank = async (id) => {
  const note = prompt('سبب الإقفال (مثال: تحويل من مورد مش عميل):', '');
  if (note === null) return;
  try { const r = await api('closeBankRow', { id: id, note: note }); toast(r.message, 'ok'); S.bank = null; A.loadBank(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

/** روابط الصور والتوقيع في جداول الأدمن */
function attachLinks(row) {
  const photos = String(row.photos || '').split(',').filter(Boolean);
  const sig = row.signature;
  if (!photos.length && !sig) return '<span class="muted">—</span>';
  let h = '';
  if (photos.length) h += `<button class="btn sm ghost" onclick="A.viewAttachments('${esc(JSON.stringify(photos).replace(/'/g, ''))}')">📷 ${photos.length}</button>`;
  if (sig) h += `<button class="btn sm ghost" onclick="A.viewAttachments('${esc(JSON.stringify([sig]).replace(/'/g, ''))}')">✍️</button>`;
  return h;
}
/** المرفقات محفوظة خاصة على درايف — بنجيبها من السيرفر بعد التحقق من الصلاحية */
A.viewAttachments = async (json) => {
  let urls = [];
  try { urls = JSON.parse(json); } catch (e) { return; }
  openModal(`
    <h2>📎 المرفقات (${urls.length})</h2>
    <div class="attach-grid" id="attach-box">${urls.map((u, i) =>
      `<div class="attach-cell" id="att-${i}"><span class="muted">⏳ بيحمّل...</span></div>`).join('')}</div>
    <p class="muted mt">الملفات محفوظة خاصة على درايف — مفيش رابط عام حد يقدر يفتحه.</p>
    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
  for (let i = 0; i < urls.length; i++) {
    const cell = document.getElementById('att-' + i);
    if (!cell) return;
    try {
      const r = await api('getAttachment', { url: urls[i] });
      cell.innerHTML = `<a href="${esc(urls[i])}" target="_blank" rel="noopener">
        <img src="${esc(r.data)}" alt="مرفق"></a>`;
    } catch (e) {
      cell.innerHTML = '<span class="muted">' + esc(e.msg || 'مقدرتش أعرضه') + '</span>';
    }
  }
};

function statusBadge(st, err) {
  if (st === 'مرسل') return '<span class="badge cool">✅ في قيود</span>';
  if (st === 'فشل') return '<span class="badge hot" title="' + esc(err || '') + '">❌ فشل</span>';
  return '<span class="badge warm">⏳ مستني</span>';
}

A.salesTab = (t) => { S.salesTab = t; render(); };
A.orderView = async (id) => {
  try {
    const r = await api('orderItems', { id: id });
    const o = r.order;
    openModal(`
      <h2>🛒 طلب ${esc(o.customer_name)}</h2>
      <p class="modal-sub">${esc(String(o.date).slice(0, 10))} • المندوب ${esc(o.rep_name)} • ${statusBadge(o.status, o.error)}</p>
      ${o.error ? `<div class="card" style="border-right:4px solid var(--red)">
        <b>❌ سبب الفشل (زي ما قيود رجّعه):</b>
        <div class="err-box" id="err-text">${esc(o.error)}</div>
        <button class="btn sm ghost mt" onclick="A.copyText('err-text')">📋 نسخ نص الخطأ</button>
      </div>` : ''}
      <div class="table-wrap"><table>
        <tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>
        ${r.items.map(i => `<tr><td>${esc(i.name)}<div class="muted">${esc(i.sku || '')}</div></td>
          <td>${i.qty}</td><td>${money(i.price)}</td><td><b>${money(i.total)}</b></td></tr>`).join('')}
      </table></div>
      <div class="card mt">
        <div class="stat-line"><span>قبل الضريبة</span><b>${money(o.subtotal)} ${esc(r.currency)}</b></div>
        <div class="stat-line"><span>الضريبة</span><b>${money(o.vat)}</b></div>
        <div class="stat-line"><span><b>الإجمالي</b></span><b>${money(o.total)}</b></div>
      </div>
      ${o.notes ? '<div class="card"><b>ملاحظات:</b> ' + esc(o.notes) + '</div>' : ''}
      <div class="modal-actions">
        ${o.status !== 'مرسل' ? `<button class="btn" onclick="A.closeModal();A.pushOrder('${o.id}')">📤 ابعت لقيود</button>
        <button class="btn red" onclick="A.deleteOrder('${o.id}')">حذف</button>` : ''}
        <button class="btn outline" onclick="A.closeModal()">إغلاق</button>
      </div>`);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.copyText = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  const txt = el.textContent;
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('✅ اتنسخ — ابعته عشان نظبط الإعداد', 'ok'));
  else toast('حدد النص وانسخه يدوي', 'err');
};

A.pushOrder = async (id) => {
  toast('⏳ ببعت لقيود...');
  try { const r = await api('pushOrder', { id: id }); toast(r.message, 'ok'); A.loadSales(); }
  catch (e) { toast(e.msg || 'فشل الإرسال', 'err'); A.loadSales(); }
};
A.pushCollection = async (id) => {
  toast('⏳ ببعت لقيود...');
  try { const r = await api('pushCollection', { id: id }); toast(r.message, 'ok'); A.loadSales(); }
  catch (e) { toast(e.msg || 'فشل الإرسال', 'err'); A.loadSales(); }
};
A.pushPending = async () => {
  toast('⏳ ببعت المعلق... ممكن ياخد دقيقة');
  try {
    const r = await api('pushPending', {});
    toast(r.message, r.errors && r.errors.length ? 'err' : 'ok');
    if (r.errors && r.errors.length) alert('فشل إرسال:\n' + r.errors.join('\n'));
    A.loadSales();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.deleteOrder = async (id) => {
  if (!confirm('متأكد من حذف الطلب؟')) return;
  closeModal();
  try { await api('deleteOrder', { id: id }); toast('اتحذف', 'ok'); A.loadSales(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.settleForm = (repId, name, balance) => {
  openModal(`
    <h2>✔ استلام عهدة: ${esc(name)}</h2>
    <p class="modal-sub">المستحق عليه دلوقتي: <b>${money(balance)} ${esc(S.sales.currency)}</b></p>
    <label>المبلغ اللي استلمته</label>
    <input id="st-amount" type="text" inputmode="decimal" value="${balance}">
    <p class="muted">لو استلمت جزء بس، الباقي هيتحول تلقائي لرصيد بداية جديد عنده.</p>
    <label>ملاحظات</label><input id="st-note" placeholder="رقم الإيصال أو أي ملاحظة">
    <div class="modal-actions">
      <button class="btn green" onclick="A.settleCash('${repId}')">تأكيد الاستلام ✔</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.settleCash = async (repId) => {
  const payload = { rep_id: repId, amount: normDigits($('#st-amount').value), note: $('#st-note').value.trim() };
  closeModal();
  try { const r = await api('settleCash', payload); toast(r.message, 'ok'); A.loadSales(); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.openingForm = (repId, name, current) => {
  openModal(`
    <h2>💼 رصيد بداية المدة: ${esc(name)}</h2>
    <p class="modal-sub">الفلوس اللي معاه قبل ما النظام يبدأ يحسب — عشان العهدة تسمع صح.</p>
    <label>المبلغ (${esc(S.sales.currency)})</label>
    <input id="op-amount" type="text" inputmode="decimal" value="${current || 0}">
    <label>تاريخ بداية المدة</label>
    <input id="op-date" type="date" value="${new Date().toISOString().slice(0, 10)}">
    <div class="modal-actions">
      <button class="btn green" onclick="A.openingSave('${repId}')">حفظ ✔</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.openingSave = async (repId) => {
  const payload = { rep_id: repId, amount: normDigits($('#op-amount').value), date: $('#op-date').value };
  closeModal();
  try { const r = await api('setCashOpening', payload); toast(r.message, 'ok'); A.loadSales(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.deleteExpense = async (id) => {
  if (!confirm('متأكد من حذف المصروف ده؟')) return;
  try { await api('deleteExpense', { id: id }); toast('اتحذف', 'ok'); A.loadSales(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ================== استيراد وتحديث من ملف Excel/CSV ==================
/** قارئ CSV بسيط بيتعامل مع علامات التنصيص والفواصل جوه النص */
function parseCsv(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);   // شيل علامة BOM
  const rows = [];
  let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (inQ) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',' || ch === ';' || ch === '\t') { row.push(cell); cell = ''; }
    else if (ch === '\r') { /* تجاهل */ }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}

A.importForm = (type) => {
  type = type || 'customers';
  const label = type === 'leads' ? 'الليدز' : 'العملاء';
  openModal(`
    <h2>📥 استيراد وتحديث ${esc(label)} من ملف</h2>
    <p class="modal-sub">نزّل التمبلت، املاه، وارفعه — الموجود هيتحدث والجديد هيتضاف.</p>
    <div class="card">
      <b>1️⃣ نزّل الملف</b>
      <div class="flex mt">
        <button class="btn ghost sm" onclick="A.downloadTemplate('${type}', false)">📄 تمبلت فاضي</button>
        <button class="btn ghost sm" onclick="A.downloadTemplate('${type}', true)">📋 بياناتي الحالية</button>
      </div>
      <p class="muted mt">لو هتعدّل على بيانات موجودة، نزّل "بياناتي الحالية" وعدّل فيها — <b>متمسحش عمود "معرف النظام"</b>.</p>
    </div>
    <div class="card">
      <b>2️⃣ املا الملف واحفظه</b>
      <p class="muted">افتحه بـ Excel، املا الصفوف، وبعدين احفظه بصيغة
      <b>CSV UTF-8</b> (من File ← Save As ← اختار "CSV UTF-8").</p>
    </div>
    <div class="card">
      <b>3️⃣ ارفعه</b>
      <input type="file" id="imp-file" accept=".csv,text/csv" style="display:none" onchange="A.importPreview('${type}', this)">
      <button class="btn full mt" onclick="document.getElementById('imp-file').click()">⬆️ اختار الملف</button>
    </div>
    <div id="imp-result"></div>
    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
};

A.downloadTemplate = async (type, withData) => {
  toast('⏳ بجهز الملف...');
  try {
    const t = await api('exportTemplate', { type: type, withData: !!withData });
    const rows = [t.headers].concat(t.rows || []);
    const csv = '﻿' + rows.map(r => r.map(c =>
      '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = (withData ? 'بيانات_' : 'تمبلت_') + t.label + '.csv';
    a.click();
    toast('✅ اتنزّل — المناطق المتاحة: ' + (t.regions.join('، ') || 'مفيش مناطق'), 'ok');
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.importPreview = async (type, input) => {
  const file = input.files && input.files[0];
  if (!file) return;
  const box = document.getElementById('imp-result');
  box.innerHTML = '<div class="card">⏳ بيقرا الملف...</div>';
  const text = await file.text();
  const grid = parseCsv(text);
  if (grid.length < 2) { box.innerHTML = '<div class="card" style="color:var(--red)">الملف فاضي أو مفيهوش بيانات تحت رؤوس الأعمدة</div>'; return; }
  const headers = grid[0].map(h => String(h).trim());
  const rows = grid.slice(1).map((r, i) => {
    const o = { __row: i + 2 };
    headers.forEach((h, j) => o[h] = r[j] === undefined ? '' : r[j]);
    return o;
  });
  A._impRows = rows; A._impType = type;

  box.innerHTML = '<div class="card">⏳ بيفحص ' + rows.length + ' صف...</div>';
  try {
    const totals = { added: 0, updated: 0, skipped: 0, errors: [] };
    for (let i = 0; i < rows.length; i += 200) {
      const r = await api('bulkImport', { type: type, rows: rows.slice(i, i + 200), dryRun: true });
      totals.added += r.result.added; totals.updated += r.result.updated; totals.skipped += r.result.skipped;
      totals.errors = totals.errors.concat(r.result.errors);
    }
    A._impCheck = totals;
    box.innerHTML = `
      <div class="card" style="border-right:4px solid ${totals.errors.length ? 'var(--amber)' : 'var(--green)'}">
        <b>نتيجة الفحص (لسه محفظتش حاجة):</b>
        <div class="stat-line"><span>هيتضافوا جدد</span><b class="pos">${totals.added}</b></div>
        <div class="stat-line"><span>هيتحدثوا</span><b>${totals.updated}</b></div>
        <div class="stat-line"><span>مفيش تغيير فيهم</span><b class="muted">${totals.skipped}</b></div>
        <div class="stat-line"><span>صفوف فيها مشاكل</span><b class="${totals.errors.length ? 'neg' : ''}">${totals.errors.length}</b></div>
      </div>
      ${totals.errors.length ? `<div class="card">
        <b>⚠️ الصفوف دي هتتساب من غير حفظ:</b>
        <div class="table-wrap mt"><table>
          <tr><th>الصف</th><th>الاسم</th><th>السبب</th></tr>
          ${totals.errors.slice(0, 40).map(e => `<tr><td>${e.row}</td><td>${esc(e.name)}</td><td>${esc(e.reason)}</td></tr>`).join('')}
        </table></div>
        ${totals.errors.length > 40 ? '<p class="muted">... و' + (totals.errors.length - 40) + ' صف كمان</p>' : ''}
      </div>` : ''}
      ${(totals.added + totals.updated) ? `<button class="btn green full" onclick="A.importApply()">✔ تمام — نفّذ التحديث</button>`
        : '<div class="card muted">مفيش أي صف صالح للحفظ.</div>'}`;
  } catch (e) {
    box.innerHTML = '<div class="card" style="color:var(--red)">' + esc(e.msg || 'خطأ في الفحص') + '</div>';
  }
};

A.importApply = async () => {
  const rows = A._impRows || [], type = A._impType;
  const box = document.getElementById('imp-result');
  box.innerHTML = '<div class="card">⏳ بيحفظ...</div>';
  try {
    const totals = { added: 0, updated: 0, skipped: 0, errors: [] };
    for (let i = 0; i < rows.length; i += 200) {
      box.innerHTML = '<div class="card">⏳ بيحفظ ' + Math.min(i + 200, rows.length) + ' من ' + rows.length + '...</div>';
      const r = await api('bulkImport', { type: type, rows: rows.slice(i, i + 200), dryRun: false });
      totals.added += r.result.added; totals.updated += r.result.updated;
      totals.errors = totals.errors.concat(r.result.errors);
    }
    if (type === 'customers') { try { await api('finishImport', {}); } catch (e) {} }
    box.innerHTML = `<div class="card" style="border-right:4px solid var(--green)">
      ✅ <b>تم بنجاح</b><div class="stat-line"><span>اتضافوا</span><b class="pos">${totals.added}</b></div>
      <div class="stat-line"><span>اتحدثوا</span><b>${totals.updated}</b></div>
      ${totals.errors.length ? '<div class="stat-line"><span>اتساب بمشاكل</span><b class="neg">' + totals.errors.length + '</b></div>' : ''}</div>`;
    toast('✅ اتحفظ: ' + totals.added + ' جديد و' + totals.updated + ' تحديث', 'ok');
    refresh(true);
  } catch (e) {
    box.innerHTML = '<div class="card" style="color:var(--red)">' + esc(e.msg || 'خطأ في الحفظ') + '</div>';
  }
};

// ----- إدارة العملاء -----
function adCustomers() {
  const regions = S.data.regions || [];
  let list = (S.data.customers || []).slice();
  if (S.custFilter) {
    const f = S.custFilter.toLowerCase();
    list = list.filter(c => String(c.name).toLowerCase().includes(f) || String(c.phone).includes(f));
  }
  if (S.custDay !== 'all') list = list.filter(c => String(c.region_id) === String(S.custDay)); // هنا الفلتر بالمنطقة
  return `
    <div class="flex">
      <button class="btn" onclick="A.custForm()">➕ عميل جديد</button>
      <button class="btn ghost" onclick="A.importQoyod()">⬇️ استيراد عملاء قيود</button>
      <button class="btn outline" onclick="A.dupForm()">🔀 العملاء المكررين</button>
      <button class="btn amber" onclick="A.plannerForm()">🗺️ تقسيم خط السير</button>
      <button class="btn outline" onclick="A.bulkTermsForm()">⏱️ مدة الاستحقاق لمجموعة</button>
      <button class="btn green" onclick="A.importForm('customers')">📥 استيراد/تحديث من ملف</button>
    </div>
    <div class="flex mt">
      <input placeholder="🔍 دور باسم العميل" value="${esc(S.custFilter)}" oninput="A.custSearch(this.value)">
      <select onchange="A.custDayF(this.value)" style="max-width:200px">
        <option value="all">كل المناطق</option>
        ${regions.map(r => `<option value="${r.id}" ${String(S.custDay) === String(r.id) ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
      </select>
    </div>
    <p class="muted mt">معروض ${list.length} عميل${list.length !== (S.data.customers || []).length ? ' من ' + (S.data.customers || []).length : ''}</p>
    <div class="table-wrap"><table>
      <tr><th>العميل</th><th>المنطقة</th><th>اليوم</th><th>لوكيشن</th><th>الاستحقاق</th><th>الرصيد</th><th>المتأخر</th><th>الأولوية</th><th></th></tr>
      ${list.map(c => `<tr>
        <td><b>${esc(c.name)}</b><div class="muted" style="font-size:11.5px">${esc(phoneOf(c.phone))}</div></td>
        <td>${esc(regionName(c.region_id))}</td>
        <td>${dayLabel(c.visit_day)}</td>
        <td>${c.lat ? '✅' : '<span class="badge warm">ناقص</span>'}</td>
        <td>${Number(c.payment_terms) > 0 ? '<b>' + esc(c.payment_terms) + '</b> يوم' : '<span class="muted">' + defaultTerms() + ' يوم</span>'}</td>
        <td>${money(c.balance)}</td>
        <td style="color:${Number(c.overdue) > 0 ? 'var(--red)' : 'inherit'}">${money(c.overdue)}</td>
        <td>${c.priority_score || 0}</td>
        <td style="white-space:nowrap"><button class="btn sm ghost" onclick="A.custForm('${c.id}')">تعديل</button>
          <button class="btn sm outline" onclick="A.statement('${c.id}')">📄</button>
          <button class="btn sm outline" onclick="A.overdueDetails('${c.id}')" title="تفاصيل حساب المتأخرات">🔬</button>
          <button class="btn sm outline" onclick="A.traceCustomer('${c.id}')" title="مصدر كل حركة في كشف حسابه">🔎</button></td>
      </tr>`).join('') || '<tr><td colspan="8" class="muted">مفيش عملاء — ضيفهم يدوي أو استوردهم من قيود</td></tr>'}
    </table></div>`;
}

A.custForm = (id) => {
  const c = id ? custById(id) : {};
  const regions = S.data.regions || [];
  openModal(`
    <h2>${id ? 'تعديل عميل' : 'عميل جديد'}</h2>
    <label>الاسم *</label><input id="c-name" value="${esc(c.name || '')}">
    <label>التليفون</label><input id="c-phone" value="${esc(phoneOf(c.phone))}">
    <label>العنوان</label><input id="c-address" value="${esc(c.address || '')}">
    <div class="grid2">
      <div><label>المنطقة</label>
        <select id="c-region"><option value="">—</option>
        ${regions.map(r => `<option value="${r.id}" ${String(c.region_id) === String(r.id) ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
      <div><label>يوم الزيارة</label>
        <select id="c-day"><option value="">تلقائي</option>
        ${[1, 2, 3, 4, 5, 6].map(d => `<option value="${d}" ${String(c.visit_day) === String(d) ? 'selected' : ''}>${dayLabel(d)}</option>`).join('')}</select></div>
    </div>
    <div class="grid2">
      <div><label>الحالة</label>
        <select id="c-status"><option ${c.status === 'نشط' ? 'selected' : ''}>نشط</option><option ${c.status === 'موقوف' ? 'selected' : ''}>موقوف</option></select></div>
      <div><label>مدة الاستحقاق (يوم)</label>
        <input id="c-terms" type="number" min="0" value="${esc(c.payment_terms || '')}"
          placeholder="الافتراضي ${esc(defaultTerms())} يوم"></div>
    </div>
    <label>حد الائتمان (${esc(cur())}) — 0 أو فاضي = مفيش حد</label>
    <input id="c-credit" type="number" min="0" value="${esc(c.credit_limit || '')}">
    <label>كود قيود (اختياري)</label><input id="c-qoyod" value="${esc(c.qoyod_id || '')}">
    <p class="muted">الفاتورة بتعتبر متأخرة بعد ${esc(c.payment_terms || defaultTerms())} يوم من تاريخ إصدارها. سيبها فاضية عشان تمشي على الافتراضي.</p>
    <button class="btn ghost sm mt" onclick="A.adCustLoc('${id || ''}')">📍 ${c.lat ? 'تعديل اللوكيشن (متحدد ✅)' : 'تحديد اللوكيشن على الخريطة'}</button>
    <span id="c-loc-txt" class="muted"></span>
    <div class="modal-actions">
      <button class="btn green" onclick="A.custSave('${id || ''}')">حفظ ✔</button>
      ${id ? `<button class="btn red" onclick="A.delEntity('customer','${id}')">حذف</button>` : ''}
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
  A._custLoc = c.lat ? { lat: c.lat, lng: c.lng } : null;
};
A.adCustLoc = (id) => {
  const vals = { name: $('#c-name').value, phone: $('#c-phone').value, address: $('#c-address').value, region: $('#c-region').value, day: $('#c-day').value, status: $('#c-status').value, qoyod: $('#c-qoyod').value, terms: $('#c-terms').value };
  const cur = A._custLoc || {};
  openMapPicker(cur.lat, cur.lng, ll => {
    A.custForm(id || undefined);
    $('#c-name').value = vals.name; $('#c-phone').value = vals.phone; $('#c-address').value = vals.address;
    $('#c-region').value = vals.region; $('#c-day').value = vals.day; $('#c-status').value = vals.status;
    $('#c-qoyod').value = vals.qoyod; $('#c-terms').value = vals.terms;
    A._custLoc = ll;
    $('#c-loc-txt').textContent = ' ✅ اللوكيشن اتحدد';
  });
};
A.custSave = async (id) => {
  const data = {
    id: id || undefined, name: $('#c-name').value.trim(), phone: $('#c-phone').value.trim(),
    address: $('#c-address').value.trim(), region_id: $('#c-region').value, visit_day: $('#c-day').value,
    status: $('#c-status').value, qoyod_id: $('#c-qoyod').value.trim(),
    payment_terms: $('#c-terms').value, credit_limit: $('#c-credit').value
  };
  if (A._custLoc) { data.lat = A._custLoc.lat; data.lng = A._custLoc.lng; }
  if (!data.name) return toast('اكتب اسم العميل', 'err');
  closeModal();
  try { await api('saveCustomer', { data }); toast('✅ اتحفظ', 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.bulkTermsForm = () => {
  const regions = S.data.regions || [];
  openModal(`
    <h2>⏱️ مدة الاستحقاق لمجموعة عملاء</h2>
    <p class="modal-sub">بدل ما تعدل كل عميل لوحده — حدد المدة لمجموعة مرة واحدة.</p>
    <label>المدة (يوم) *</label>
    <input id="bt-days" type="number" min="1" value="${defaultTerms()}">
    <label>تطبّق على</label>
    <select id="bt-region">
      <option value="">كل العملاء</option>
      ${regions.map(r => `<option value="${r.id}">عملاء منطقة ${esc(r.name)}</option>`).join('')}
    </select>
    <label><input type="checkbox" id="bt-empty" checked style="width:auto"> العملاء اللي مالهمش مدة محددة بس (متغيرش اللي عدّلتهم يدوي)</label>
    <div class="modal-actions">
      <button class="btn green" onclick="A.bulkTermsSave()">تطبيق ✔</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.bulkTermsSave = async () => {
  const payload = { days: $('#bt-days').value, region_id: $('#bt-region').value, onlyEmpty: $('#bt-empty').checked };
  if (!(Number(payload.days) > 0)) return toast('اكتب عدد أيام صحيح', 'err');
  closeModal();
  toast('⏳ بطبق المدة وبعيد حساب المتأخرات...');
  try { const r = await api('bulkTerms', payload); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- العملاء المكررين (من تحويل العميل المحتمل + نسخة قيود) -----
function dupLoc(c) {
  return c.lat && c.lng
    ? '<a href="https://maps.google.com/?q=' + encodeURIComponent(c.lat + ',' + c.lng) + '" target="_blank" rel="noopener">📍 لوكيشن</a>'
    : '<span class="badge warm">من غير لوكيشن</span>';
}
function dupSide(title, c) {
  return `<div class="card" style="margin:0;padding:10px">
    <div class="muted" style="font-size:12px">${title}</div>
    <b>${esc(c.name)}</b>
    <div class="muted" style="font-size:12px">${esc(phoneOf(c.phone) || '—')} • ${esc(c.region || 'من غير منطقة')}${c.visit_day ? ' • ' + dayLabel(c.visit_day) : ''}</div>
    <div style="font-size:12px">${dupLoc(c)} • ${c.refs} حركة</div></div>`;
}
A.dupForm = async () => {
  toast('⏳ بيدوّر على العملاء المكررين...');
  let r;
  try { r = await api('duplicateCustomers', {}); }
  catch (e) { return toast(e.msg || 'مقدرتش أجيب المكررين', 'err'); }
  const why = by => by === 'phone' ? 'نفس التليفون' : 'نفس الاسم';
  const pairCard = (p, i) => {
    const both = p.dst.lat && p.dst.lng && p.src.lat && p.src.lng;
    return `<div class="card">
      <label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" class="dup-ck" data-i="${i}" checked>
        <b>ادمج</b> <span class="badge info">${why(p.by)}</span></label>
      <div class="grid2 mt">${dupSide('عندنا (هيتمسح)', p.src)}${dupSide('من قيود #' + esc(p.dst.qoyod_id) + ' (هيفضل)', p.dst)}</div>
      ${both ? `<div class="mt" style="font-size:13px">الاتنين ليهم لوكيشن مختلف — يفضل أنهي؟
        <label style="display:inline;margin:0 8px"><input type="radio" name="dup-loc-${i}" value="dst" checked> بتاع قيود</label>
        <label style="display:inline;margin:0 8px"><input type="radio" name="dup-loc-${i}" value="src"> بتاعنا</label></div>` : ''}
    </div>`;
  };
  const unsureCard = (u, i) => `<div class="card">
      <label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" class="dup-uk" data-i="${i}">
        <b>ادمج في</b> <span class="badge warm">${why(u.by)} — أكتر من عميل في قيود</span></label>
      <div class="grid2 mt">${dupSide('عندنا (هيتمسح)', u.src)}
        <div><select class="dup-us" data-i="${i}">${u.options.map(o =>
          `<option value="${esc(o.id)}">${esc(o.name)} — قيود #${esc(o.qoyod_id)} (${o.refs} حركة)</option>`).join('')}</select></div></div>
    </div>`;
  A._dup = r;
  openModal(`
    <h2>🔀 العملاء المكررين</h2>
    <p class="modal-sub">عميل عندنا من غير رقم قيود (غالبًا اتحول من عميل محتمل) وليه نسخة جت من قيود.
      الدمج بيخلّي نسخة قيود باسمها وتليفونها ورقمها، وبينقلها كل الزيارات والتحصيلات والطلبات والمتابعات،
      وبياخد المنطقة ويوم الزيارة واللوكيشن من نسختنا لو ناقصين — وبعدين نسختنا بتتمسح.
      قبل الدمج بتتاخد نسخة احتياطية. الرصيد وكشف الحساب مبيتأثروش (بيتحسبوا برقم قيود).</p>
    ${r.pairs.length ? r.pairs.map(pairCard).join('') : '<p class="muted">✅ مفيش عملاء مكررين</p>'}
    ${r.unsure.length ? '<div class="section-title"><span>محتاجين تختار</span></div>' + r.unsure.map(unsureCard).join('') : ''}
    ${r.pairs.length || r.unsure.length ? `<div class="flex mt">
      <input id="dup-confirm" placeholder='اكتب "مسح" للتأكيد' style="max-width:200px">
      <button class="btn red" onclick="A.dupMerge()">🔀 ادمج المختار</button></div>` : ''}
    ${r.lost.length ? `<div class="section-title mt"><span>📍 لوكيشن ضاع ولسه محفوظ في العملاء المحتملين</span></div>
      ${r.lost.map((x, i) => `<div class="card"><label style="display:flex;gap:8px;align-items:center;margin:0">
        <input type="checkbox" class="dup-lk" data-i="${i}" checked> <b>${esc(x.customer.name)}</b>
        <span class="muted">← من "${esc(x.lead.name)}"</span> ${dupLoc(x.lead)}</label></div>`).join('')}
      <button class="btn green mt" onclick="A.dupRestore()">📍 رجّع اللوكيشن للمختارين</button>` : ''}
    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, null, true);
};
A.dupMerge = async () => {
  const r = A._dup || { pairs: [], unsure: [] };
  const pairs = [];
  document.querySelectorAll('.dup-ck:checked').forEach(el => {
    const p = r.pairs[Number(el.dataset.i)];
    const loc = document.querySelector('input[name="dup-loc-' + el.dataset.i + '"]:checked');
    pairs.push({ src: p.src.id, dst: p.dst.id, loc: loc ? loc.value : 'dst' });
  });
  document.querySelectorAll('.dup-uk:checked').forEach(el => {
    const u = r.unsure[Number(el.dataset.i)];
    const sel = document.querySelector('.dup-us[data-i="' + el.dataset.i + '"]');
    pairs.push({ src: u.src.id, dst: sel.value, loc: 'dst' });
  });
  if (!pairs.length) return toast('اختار عميل واحد على الأقل', 'err');
  const confirmWord = ($('#dup-confirm').value || '').trim();
  if (confirmWord !== 'مسح') return toast('اكتب كلمة "مسح" للتأكيد', 'err');
  toast('⏳ بياخد نسخة احتياطية وبيدمج ' + pairs.length + ' عميل...');
  try {
    const res = await api('mergeCustomers', { pairs: pairs, confirm: confirmWord }, { timeout: 180000 });
    closeModal();
    toast(res.message, 'ok');
    refresh();
  } catch (e) { toast(e.msg || 'الدمج مااتنفذش', 'err'); }
};
A.dupRestore = async () => {
  const r = A._dup || { lost: [] };
  const ids = [];
  document.querySelectorAll('.dup-lk:checked').forEach(el => ids.push(r.lost[Number(el.dataset.i)].customer.id));
  if (!ids.length) return toast('اختار عميل واحد على الأقل', 'err');
  try {
    const res = await api('restoreLeadLocations', { ids: ids });
    toast(res.message, 'ok');
    refresh(true);
    A.dupForm();
  } catch (e) { toast(e.msg || 'مااتنفذش', 'err'); }
};

A.importQoyod = async () => {
  if (!confirm('هستورد كل عملاء قيود اللي مش موجودين هنا — نكمّل؟')) return;
  toast('⏳ بستورد من قيود...');
  try { const r = await api('importQoyodCustomers', {}); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ في الاستيراد', 'err'); }
};

A.plannerForm = () => {
  const regions = S.data.regions || [];
  if (!regions.length) return toast('ضيف مناطق الأول', 'err');
  openModal(`
    <h2>🗺️ تقسيم خط السير</h2>
    <p class="modal-sub">هيقسم عملاء المنطقة على 6 أيام (السبت للخميس) حسب قربهم الجغرافي من بعض — كل يوم حتة متلاصقة.</p>
    <label>المنطقة</label>
    <select id="p-region">${regions.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>
    <div class="modal-actions">
      <button class="btn amber" onclick="A.runPlanner()">تقسيم ✔</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.runPlanner = async () => {
  const region_id = $('#p-region').value;
  closeModal();
  toast('⏳ بقسم خط السير...');
  try { const r = await api('runPlanner', { region_id }); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- المناديب والمناطق -----
function adTeam() {
  const users = S.data.users || [];
  const regions = S.data.regions || [];
  return `
    <div class="section-title"><span>المناديب والمستخدمين</span>
      <button class="btn sm" onclick="A.userForm()">➕ مستخدم جديد</button></div>
    <div class="table-wrap"><table>
      <tr><th>الاسم</th><th>اسم الدخول</th><th>الدور</th><th>المنطقة</th><th>الحالة</th><th>تليجرام</th><th></th></tr>
      ${users.map(u => `<tr>
        <td><b>${esc(u.name)}</b></td><td>${esc(u.username)}</td>
        <td>${u.role === 'admin' ? '<span class="badge info">أدمن</span>' : 'مندوب'}</td>
        <td>${esc(regionName(u.region_id))}</td>
        <td>${String(u.active) === 'FALSE' ? '<span class="badge gray">موقوف</span>' : '<span class="badge cool">نشط</span>'}
          ${String(u.can_spend).toUpperCase() === 'TRUE' ? '<span class="badge warm">يصرف من العهدة</span>' : ''}</td>
        <td>${esc(u.telegram_chat_id || '—')}</td>
        <td style="white-space:nowrap"><button class="btn sm ghost" onclick="A.userForm('${u.id}')">تعديل</button>
          <button class="btn sm outline" onclick="A.revokeSessions('${u.id}','${esc(u.name)}')" title="إنهاء جلساته على كل الأجهزة">🔒</button></td>
      </tr>`).join('')}
    </table></div>
    <div class="section-title"><span>🔐 الأجهزة المسجّل دخولها (${(S.data.sessions || []).length})</span></div>
    <div class="table-wrap"><table>
      <tr><th>المستخدم</th><th>الجهاز</th><th>آخر نشاط</th><th>تنتهي في</th></tr>
      ${(S.data.sessions || []).slice().reverse().slice(0, 30).map(s => `<tr>
        <td><b>${esc(s.user_name || '')}</b></td><td>${esc(s.device || '—')}</td>
        <td>${esc(String(s.last_seen || '').slice(0, 16))}</td><td>${esc(s.expires || '')}</td>
      </tr>`).join('') || '<tr><td colspan="4" class="muted">مفيش أجهزة مسجلة</td></tr>'}
    </table></div>
    <p class="muted">لو موبايل مندوب ضاع أو حد ساب الشغل، اضغط 🔒 جنب اسمه فوق عشان تقفل جلساته فورًا.</p>

    <div class="section-title"><span>المناطق</span>
      <button class="btn sm" onclick="A.regionForm()">➕ منطقة جديدة</button></div>
    <div class="table-wrap"><table>
      <tr><th>المنطقة</th><th>عدد العملاء</th><th>المندوب المسؤول</th><th>ملاحظات</th><th></th></tr>
      ${regions.map(r => `<tr>
        <td><b>${esc(r.name)}</b></td>
        <td>${(S.data.customers || []).filter(c => String(c.region_id) === String(r.id)).length}</td>
        <td>${esc((users.find(u => String(u.region_id) === String(r.id) && u.role === 'rep') || {}).name || '—')}</td>
        <td>${esc(r.notes || '')}</td>
        <td><button class="btn sm ghost" onclick="A.regionForm('${r.id}')">تعديل</button></td>
      </tr>`).join('') || '<tr><td colspan="5" class="muted">ضيف أول منطقة</td></tr>'}
    </table></div>`;
}

A.userForm = (id) => {
  const u = id ? (S.data.users || []).find(x => String(x.id) === String(id)) : {};
  const regions = S.data.regions || [];
  openModal(`
    <h2>${id ? 'تعديل مستخدم' : 'مستخدم جديد'}</h2>
    <label>الاسم *</label><input id="u-name" value="${esc(u.name || '')}">
    <label>اسم الدخول (انجليزي بدون مسافات) *</label><input id="u-username" value="${esc(u.username || '')}" style="direction:ltr">
    <label>الرقم السري ${id ? '(سيبه فاضي لو مش هتغيره)' : '*'}</label><input id="u-pin" inputmode="numeric" style="direction:ltr">
    <div class="grid2">
      <div><label>الدور</label>
        <select id="u-role"><option value="rep" ${u.role === 'rep' ? 'selected' : ''}>مندوب</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>أدمن</option></select></div>
      <div><label>المنطقة</label>
        <select id="u-region"><option value="">—</option>
        ${regions.map(r => `<option value="${r.id}" ${String(u.region_id) === String(r.id) ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
    </div>
    <label><input type="checkbox" id="u-active" ${String(u.active) !== 'FALSE' ? 'checked' : ''} style="width:auto"> الحساب نشط</label>
    <label><input type="checkbox" id="u-spend" ${String(u.can_spend).toUpperCase() === 'TRUE' ? 'checked' : ''} style="width:auto"> يقدر يصرف من فلوس العهدة</label>
    <p class="muted">لو مفعّلة، المندوب يقدر يسجل مصروفات (بنزين، صيانة...) بتنزل من عهدته فورًا.</p>
    <div class="modal-actions">
      <button class="btn green" onclick="A.userSave('${id || ''}')">حفظ ✔</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.userSave = async (id) => {
  const data = {
    id: id || undefined, name: $('#u-name').value.trim(), username: normDigits($('#u-username').value).toLowerCase(),
    pin: normDigits($('#u-pin').value), role: $('#u-role').value, region_id: $('#u-region').value,
    active: $('#u-active').checked, can_spend: $('#u-spend').checked
  };
  if (!data.name || !data.username) return toast('كمّل البيانات', 'err');
  closeModal();
  try {
    await api('saveUser', { data });
    // غيّرت بياناتك انت؟ السيرفر بيقفل كل الجلسات — فبنسجل دخول من جديد فورًا عشان متتقطعش
    if (id && String(id) === String(S.user.id) && data.pin) {
      const res = await api('login', { username: data.username, pin: data.pin, device: deviceLabel() }, { noRetry: true });
      S.token = res.token; S.user = res.user; S.device = res.device || '';
      localStorage.setItem('crm_token', S.token);
      localStorage.setItem('crm_device', S.device);
      save('crm_user', S.user);
      toast('✅ اتغير رقمك السري — وكل الأجهزة التانية اتقفلت', 'ok');
    } else toast('✅ اتحفظ', 'ok');
    refresh(true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.revokeSessions = async (userId, name) => {
  if (!confirm('هتقفل كل جلسات ' + name + ' على كل الأجهزة — هيحتاج يسجل دخول تاني. نكمل؟')) return;
  try {
    const r = await api('revokeSessions', { user_id: userId });
    toast(r.message, 'ok');
    if (String(userId) === String(S.user.id)) { doLogout(); return; }
    refresh(true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.regionForm = (id) => {
  const r = id ? (S.data.regions || []).find(x => String(x.id) === String(id)) : {};
  openModal(`
    <h2>${id ? 'تعديل منطقة' : 'منطقة جديدة'}</h2>
    <label>اسم المنطقة *</label><input id="r-name" value="${esc(r.name || '')}">
    <label>ملاحظات</label><input id="r-notes" value="${esc(r.notes || '')}">
    <div class="modal-actions">
      <button class="btn green" onclick="A.regionSave('${id || ''}')">حفظ ✔</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.regionSave = async (id) => {
  const data = { id: id || undefined, name: $('#r-name').value.trim(), notes: $('#r-notes').value.trim() };
  if (!data.name) return toast('اكتب اسم المنطقة', 'err');
  closeModal();
  try { await api('saveRegion', { data }); toast('✅ اتحفظت', 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.delEntity = async (entity, id) => {
  if (!confirm('متأكد من الحذف؟ مفيش رجوع في الخطوة دي.')) return;
  closeModal();
  try { await api('deleteEntity', { entity, id }); toast('اتحذف', 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- ليدز الأدمن -----
function adLeads() {
  const leads = (S.data.leads || []).slice().reverse();
  const reps = (S.data.users || []).filter(u => u.role === 'rep');
  return `
    <div class="flex">
      <button class="btn" onclick="A.leadForm()">➕ إضافة ليد</button>
      <button class="btn green" onclick="A.importForm('leads')">📥 استيراد/تحديث من ملف</button>
    </div>
    <div class="table-wrap mt"><table>
      <tr><th>الاسم</th><th>التليفون</th><th>المنطقة</th><th>المندوب</th><th>المرحلة</th><th>المصدر</th><th></th></tr>
      ${leads.map(l => `<tr>
        <td><b>${esc(l.name)}</b></td><td>${esc(phoneOf(l.phone) || '—')}</td>
        <td>${esc(regionName(l.region_id))}</td><td>${esc(repName(l.rep_id))}</td>
        <td><span class="badge ${l.stage === 'اتحول لعميل' ? 'cool' : 'info'}">${esc(l.stage)}</span></td>
        <td>${esc(l.source || '—')}</td>
        <td><button class="btn sm ghost" onclick="A.assignLeadForm('${l.id}')">تخصيص</button></td>
      </tr>`).join('') || '<tr><td colspan="7" class="muted">مفيش ليدز</td></tr>'}
    </table></div>`;
}
A.assignLeadForm = (id) => {
  const l = (S.data.leads || []).find(x => String(x.id) === String(id));
  const regions = S.data.regions || [];
  const reps = (S.data.users || []).filter(u => u.role === 'rep');
  openModal(`
    <h2>تخصيص الليد: ${esc(l.name)}</h2>
    <label>المنطقة</label>
    <select id="al-region">${regions.map(r => `<option value="${r.id}" ${String(l.region_id) === String(r.id) ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
    <label>المندوب (هيوصله تنبيه)</label>
    <select id="al-rep"><option value="">—</option>
      ${reps.map(u => `<option value="${u.id}" ${String(l.rep_id) === String(u.id) ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>
    <div class="modal-actions">
      <button class="btn green" onclick="A.assignLeadSave('${l.id}')">تخصيص ✔</button>
      <button class="btn red" onclick="A.delEntity('lead','${l.id}')">حذف</button>
      <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
    </div>`);
};
A.assignLeadSave = async (id) => {
  const payload = { id, region_id: $('#al-region').value, rep_id: $('#al-rep').value };
  closeModal();
  try { await api('assignLead', payload); toast('✅ اتخصص والمندوب هيوصله تنبيه', 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- القيود اليومية -----
function adEntries() {
  const entries = (S.data.entries || []).slice().reverse();
  const customers = (S.data.customers || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  return `
    <div class="card">
      <h3>➕ قيد يومية جديد</h3>
      <p class="muted">للحركات اللي مش مسجلة في قيود كفواتير أو سندات (رصيد افتتاحي، تسوية، خصم اتفاق...) — بتدخل في رصيد العميل وكشف حسابه فورًا.</p>
      <label>العميل *</label>
      <select id="e-cust">${customers.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      <div class="grid2">
        <div><label>نوع القيد</label><select id="e-type">
          <option value="مدين">مدين — على العميل (بيزوّد اللي عليه)</option>
          <option value="دائن">دائن — للعميل (بيقلل اللي عليه)</option></select></div>
        <div><label>المبلغ (${esc(cur())}) *</label><input id="e-amount" type="number" inputmode="decimal" min="0"></div>
      </div>
      <div class="grid2">
        <div><label>التاريخ</label><input id="e-date" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div><label>البيان *</label><input id="e-desc" placeholder="مثال: رصيد افتتاحي قبل قيود"></div>
      </div>
      <button class="btn green mt" onclick="A.entrySave()">حفظ القيد ✔</button>
    </div>
    <div class="section-title"><span>القيود المسجلة (${entries.length})</span></div>
    <div class="table-wrap"><table>
      <tr><th>التاريخ</th><th>العميل</th><th>البيان</th><th>مدين</th><th>دائن</th><th></th></tr>
      ${entries.map(e => `<tr>
        <td>${esc(String(e.date).slice(0, 10))}</td><td><b>${esc(e.customer_name)}</b></td><td>${esc(e.description || '')}</td>
        <td style="color:var(--red)">${e.type === 'مدين' ? moneyC(e.amount) : '—'}</td>
        <td style="color:var(--green)">${e.type === 'دائن' ? moneyC(e.amount) : '—'}</td>
        <td><button class="btn sm red" onclick="A.delEntity('entry','${e.id}')">حذف</button></td>
      </tr>`).join('') || '<tr><td colspan="6" class="muted">مفيش قيود مسجلة لسه</td></tr>'}
    </table></div>`;
}
A.entrySave = async () => {
  const data = {
    customer_id: $('#e-cust').value, type: $('#e-type').value,
    amount: $('#e-amount').value, date: $('#e-date').value, description: $('#e-desc').value.trim()
  };
  if (!data.customer_id) return toast('اختار العميل', 'err');
  if (!(Number(data.amount) > 0)) return toast('اكتب المبلغ', 'err');
  if (!data.description) return toast('اكتب البيان', 'err');
  try {
    await api('saveEntry', { data });
    toast('✅ القيد اتسجل ورصيد العميل اتحدث', 'ok');
    refresh(true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- كشف حساب العميل (PDF) -----
/** الخطوة الأولى: تحديد فترة الكشف */
// ----- سند القبض: عرض الصورة الأصلية + طباعة PDF -----
A.viewReceipt = async (id) => {
  const c = ((S.sales && S.sales.collections) || []).find(x => String(x.id) === String(id));
  if (!c) return toast('السند مش موجود', 'err');
  if (!c.receipt) return toast('السند ده مفيهوش صورة — اتسجل قبل التحديث', 'err');
  toast('⏳ بجيب السند...');
  try {
    const r = await api('getAttachment', { url: c.receipt });
    A._receipt = { c: c, img: r.data };
    openModal(`
      <h2>📄 سند قبض رقم ${esc(c.voucher || '—')}</h2>
      <p class="modal-sub">${esc(c.customer_name)} — ${esc(String(c.date).slice(0, 10))}</p>
      <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:6px;text-align:center">
        <img src="${r.data}" alt="سند قبض" style="max-width:100%;border-radius:6px">
      </div>
      <p class="muted mt">دي الصورة اللي اتوقّعت وقتها بالظبط — مبتتغيرش.</p>
      <div class="modal-actions">
        <button class="btn" onclick="A.printReceipt()">🖨️ حفظ PDF / طباعة</button>
        <button class="btn outline" onclick="A.closeModal()">إغلاق</button>
      </div>`);
  } catch (e) { toast(e.msg || 'مقدرتش أفتح السند', 'err'); }
};
/** نموذج سند بأرقام وهمية — عشان الأدمن يشوف الشكل قبل التسليم */
A.previewReceipt = async () => {
  const sig = document.createElement('canvas');
  sig.width = 600; sig.height = 220;
  const c = sig.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 600, 220);
  c.strokeStyle = '#111'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(90, 150);
  c.bezierCurveTo(190, 40, 270, 200, 360, 90);
  c.bezierCurveTo(420, 35, 480, 170, 530, 115);
  c.stroke();
  const img = await composeReceipt({
    voucher: '1001', date: todayISO(), time: '09:15',
    customer: 'مؤسسة بقالة النور التجارية', amount: 3327.75, method: 'كاش',
    reference: '', notes: 'دفعة تحت حساب فاتورة رقم 4471',
    rep: 'اسم المندوب', sigCanvas: sig, company: companyName(), currency: cur()
  });
  openModal(`
    <h2>👁 شكل سند القبض</h2>
    <p class="modal-sub">نموذج بأرقام وهمية — الشكل ده اللي بيتحفظ مع كل تحصيل</p>
    <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:6px;text-align:center">
      <img src="${img}" alt="نموذج سند" style="max-width:100%;border-radius:6px">
    </div>
    <p class="muted mt">عايز تغيّر الاسم أو اللوجو؟ عدّلهم فوق واحفظ الإعدادات وشوفه تاني.</p>
    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
};

A.printReceipt = () => {
  const r = A._receipt;
  if (!r) return;
  document.getElementById('print-area').innerHTML =
    '<div style="text-align:center"><img src="' + r.img + '" style="max-width:100%"></div>';
  window.print();
};

// ----- الأهداف -----
function adTargets() {
  const reps = (S.data.users || []).filter(u => u.role === 'rep');
  const month = new Date().toISOString().slice(0, 7);
  const targets = S.data.targets || [];
  return `
    <p class="muted">حدد تارجت الزيارات والتحصيل لكل مندوب — بيظهر للمندوب في حسابه وبيتحسب في اللوحة.</p>
    <div class="table-wrap mt"><table>
      <tr><th>المندوب</th><th>شهر</th><th>تارجت زيارات</th><th>تارجت تحصيل (${esc(cur())})</th><th></th></tr>
      ${reps.map(r => {
        const t = targets.find(x => String(x.rep_id) === String(r.id) && String(x.month) === month) || {};
        return `<tr>
          <td><b>${esc(r.name)}</b></td><td>${month}</td>
          <td><input style="max-width:110px" id="tv-${r.id}" type="number" value="${t.visits_target || ''}"></td>
          <td><input style="max-width:140px" id="tc-${r.id}" type="number" value="${t.collection_target || ''}"></td>
          <td><button class="btn sm green" onclick="A.saveTarget('${r.id}','${month}')">حفظ</button></td>
        </tr>`;
      }).join('') || '<tr><td colspan="5" class="muted">ضيف مناديب الأول</td></tr>'}
    </table></div>`;
}
A.saveTarget = async (repId, month) => {
  const data = { rep_id: repId, month, visits_target: $('#tv-' + repId).value, collection_target: $('#tc-' + repId).value };
  try { await api('saveTarget', { data }); toast('✅ اتحفظ', 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- التقارير -----
function adReports() {
  const sub = S.repTab || 'visits';
  return `
    <div class="pill-row">
      <button class="pill ${sub === 'visits' ? 'active' : ''}" onclick="A.repTab('visits')">📍 الزيارات</button>
      <button class="pill ${sub === 'regions' ? 'active' : ''}" onclick="A.repTab('regions')">🗺️ أداء المناطق</button>
      <button class="pill ${sub === 'customers' ? 'active' : ''}" onclick="A.repTab('customers')">👥 تفصيلي العملاء</button>
      <button class="pill ${sub === 'analysis' ? 'active' : ''}" onclick="A.repTab('analysis')">📈 التحليل المالي</button>
      <button class="pill ${sub === 'files' ? 'active' : ''}" onclick="A.repTab('files')">📄 تصدير البيانات</button>
    </div>
    ${sub === 'regions' ? adRegions() : sub === 'customers' ? adCustReport()
      : sub === 'analysis' ? adAnalysis() : sub === 'files' ? adExportFiles() : adVisitsReport()}`;
}
A.repTab = t => { S.repTab = t; render(); window.scrollTo(0, 0); };

// ================== التحليل المالي (أعمار الذمم · المبيعات · التحصيلات) ==================
// نفس أرقام ملف الإكسل — بتتحسب على السيرفر (analysisReport، Analysis.gs)
const AN_COLORS = ['#2f6fed', '#16a34a', '#d97706', '#8b5cf6', '#64748b'];
function anShort(n) {
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1) + ' م';
  if (a >= 1e3) return Math.round(n / 1e3) + ' ألف';
  return String(Math.round(n));
}
function anDM(d) { return String(d || '').slice(8, 10) + '/' + String(d || '').slice(5, 7); }
function anPct(v) { return v === null || v === undefined || !isFinite(v) ? '—' : (Math.round(v * 10) / 10) + '%'; }
function anGrowth(cur, prev) {
  if (!prev) return '<span class="muted">—</span>';
  const g = (cur / prev - 1) * 100;
  return '<span class="badge ' + (g >= 0 ? 'cool' : 'hot') + '">' + (g >= 0 ? '▲ ' : '▼ ') + anPct(Math.abs(g)) + '</span>';
}
/** أعمدة رأسية (مجمّعة أو متراصّة) — SVG بسيط من غير مكتبات */
function anBars(labels, series, stacked) {
  const W = 760, H = 230, padL = 54, padB = 34, padT = 10, n = labels.length;
  const totals = labels.map((_, i) => stacked ? series.reduce((s, x) => s + Math.max(0, x.values[i] || 0), 0)
    : Math.max.apply(null, series.map(x => x.values[i] || 0)));
  const max = Math.max(1, Math.max.apply(null, totals)) * 1.08;
  const y = v => padT + (H - padT - padB) * (1 - v / max);
  const slot = (W - padL - 6) / n, bw = stacked ? slot * 0.62 : slot * 0.8 / series.length;
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = max / 1.08 * k / 4, yy = y(v);
    g += `<line x1="${padL}" x2="${W}" y1="${yy}" y2="${yy}" stroke="#e3e8f0"/>` +
      `<text x="${padL - 6}" y="${yy + 4}" font-size="10" text-anchor="end" fill="#6b7a90">${anShort(v)}</text>`;
  }
  labels.forEach((lb, i) => {
    const x0 = padL + slot * i + (slot - (stacked ? bw : bw * series.length)) / 2;
    let acc = 0;
    series.forEach((s, j) => {
      const v = Math.max(0, s.values[i] || 0);
      if (!v) return;
      const top = stacked ? y(acc + v) : y(v), bottom = stacked ? y(acc) : y(0);
      const x = stacked ? x0 : x0 + j * bw;
      g += `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${(bw - 1).toFixed(1)}" height="${Math.max(0, bottom - top).toFixed(1)}" fill="${s.color}" rx="2"><title>${esc(lb)} — ${esc(s.name)}: ${money(s.values[i])}</title></rect>`;
      acc += v;
    });
    if (n <= 12 || i % 2 === 0) {
      g += `<text x="${(padL + slot * i + slot / 2).toFixed(1)}" y="${H - padB + 14}" font-size="10" text-anchor="middle" fill="#6b7a90">${esc(lb.slice(2))}</text>`;
    }
  });
  const legend = series.map(s => `<span style="display:inline-flex;align-items:center;gap:5px;margin-left:12px;font-size:12px">
    <i style="width:10px;height:10px;border-radius:2px;background:${s.color};display:inline-block"></i>${esc(s.name)}</span>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img">${g}</svg><div class="mt">${legend}</div>`;
}
/** أعمدة أفقية بالـ HTML (للترتيبات) */
function anHBars(items, color) {
  const max = Math.max(1, Math.max.apply(null, items.map(x => x.value)));
  return items.map(x => `<div style="margin:6px 0">
    <div style="display:flex;justify-content:space-between;font-size:12.5px;gap:8px"><span>${x.label}</span><b>${money(x.value)}</b></div>
    <div style="height:8px;background:var(--border);border-radius:4px;overflow:hidden">
      <i style="display:block;height:100%;width:${Math.max(1, x.value / max * 100).toFixed(1)}%;background:${x.color || color || 'var(--blue)'};border-radius:4px"></i></div></div>`).join('');
}
const AN_TABS = { overview: 'نظرة عامة', aging: 'أعمار الذمم', sales: 'المبيعات', coll: 'التحصيلات' };
function adAnalysis() {
  const r = S.an;
  const tab = S.anTab || 'overview';
  if (!r && !S.anLoading && !S.anErr) setTimeout(() => A.loadAnalysis(), 0);
  const head = `
    <div class="card">
      <h3>📈 التحليل المالي</h3>
      <div style="display:flex;gap:9px;align-items:flex-end;flex-wrap:wrap">
        <div><label>حتى تاريخ</label><input type="date" id="an-date" value="${esc((r && r.date) || S.anDate || todayISO())}" style="width:170px"></div>
        <button class="btn" onclick="A.loadAnalysis(true)">🔄 حدّث</button>
        <button class="btn outline" onclick="A.anPdf()" ${r ? '' : 'disabled'}>🖨️ PDF</button>
        <button class="btn outline" onclick="A.anExcel()" ${r ? '' : 'disabled'}>📊 Excel</button>
      </div>
      <p class="muted" style="font-size:12px;margin-top:6px">زرار PDF و Excel بيطلّعوا التبويب المفتوح دلوقتي: <b>${AN_TABS[tab]}</b>${tab === 'aging' && r && r.aging.rows.length ? ' — ' + esc(anAgingSel(r.aging).name) : ''}</p>
      <p class="muted mt" style="font-size:12.5px">كل المبالغ بالريال شاملة الضريبة · المسودات مش محسوبة · التحصيلات = سندات القبض
        من العملاء بس (سندات الدفع للموردين مش داخلة)${r && r.syncStatus ? ' · آخر مزامنة مع قيود: ' + esc(r.syncStatus) : ''}</p>
    </div>
    <div class="pill-row">
      ${[['overview', '📊 '], ['aging', '⏳ '], ['sales', '🧾 '], ['coll', '💰 ']].map(([k, ic]) =>
        `<button class="pill ${tab === k ? 'active' : ''}" onclick="A.anTab('${k}')">${ic}${AN_TABS[k]}</button>`).join('')}
    </div>`;
  if (S.anErr && !r) return head + `<div class="empty"><div class="big">⚠️</div>${esc(S.anErr)}<br>
    <button class="btn mt" onclick="A.loadAnalysis(true)">حاول تاني</button></div>`;
  if (!r) return head + '<div class="empty"><div class="big">⏳</div>بيحسب الأرقام...</div>';
  return head + (tab === 'aging' ? anAging(r) : tab === 'sales' ? anSales(r) : tab === 'coll' ? anColl(r) : anOverview(r));
}
A.anTab = t => { S.anTab = t; render(); };
A.loadAnalysis = async (force) => {
  if (S.anLoading) return;
  const el = document.getElementById('an-date');
  const date = (el && el.value) || S.anDate || todayISO();
  S.anDate = date; S.anLoading = true; S.anErr = '';
  if (force) { S.an = null; render(); }
  try { S.an = await api('analysisReport', { date: date }, { quiet: true, timeout: 180000 }); }
  catch (e) { S.anErr = e.msg || 'مقدرتش أحسب التقرير — جرب تاني'; }
  S.anLoading = false;
  if (S.adminTab === 'reports' && S.repTab === 'analysis') bgRender();
};

function anOverview(r) {
  const k = r.kpis, a = r.aging;
  const topRegion = a.rows.slice().sort((x, y) => y.overdue - x.overdue)[0];
  const allCust = [].concat.apply([], a.rows.map(x => x.list.map(c => Object.assign({ region: x.region }, c))));
  const top10 = allCust.slice().sort((x, y) => y.overdue - x.overdue).slice(0, 10).filter(c => c.overdue > 0);
  const top10Sum = top10.reduce((s, c) => s + c.overdue, 0);
  const last12 = r.monthly.slice(-12);
  return `
    <div class="kpi-grid">
      <div class="kpi"><div class="num">${money(k.receivable)}</div><div class="lbl">المديونية المستحقة — على ${k.receivableCustomers} عميل</div></div>
      <div class="kpi"><div class="num" style="color:var(--red)">${money(k.overdue)}</div><div class="lbl">المتأخر — ${anPct(k.receivable ? k.overdue / k.receivable * 100 : null)} من المديونية</div></div>
      <div class="kpi"><div class="num" style="color:var(--red)">${money(k.a90p)}</div><div class="lbl">متأخر أكتر من 90 يوم — ${anPct(k.overdue ? k.a90p / k.overdue * 100 : null)} من المتأخر</div></div>
      <div class="kpi"><div class="num">${k.dso === null ? '—' : k.dso}</div><div class="lbl">متوسط أيام التحصيل (يوم)</div></div>
      <div class="kpi"><div class="num">${money(k.ytdNet)}</div><div class="lbl">صافي مبيعات ${r.year} لحد ${anDM(r.date)} ${anGrowth(k.ytdNet, k.lyNet)}</div></div>
      <div class="kpi"><div class="num" style="color:var(--green)">${money(k.ytdColl)}</div><div class="lbl">تحصيلات ${r.year} لحد ${anDM(r.date)} ${anGrowth(k.ytdColl, k.lyColl)}</div></div>
      <div class="kpi"><div class="num">${anPct(k.collectionRate)}</div><div class="lbl">نسبة التحصيل (التحصيل ÷ صافي المبيعات)</div>
        <div class="bar"><i style="width:${Math.min(100, k.collectionRate || 0)}%"></i></div></div>
      <div class="kpi"><div class="num">${k.activeCustomers}</div><div class="lbl">عملاء اشتروا في آخر 90 يوم — من ${k.totalCustomers}</div></div>
    </div>
    <div class="card" style="background:var(--blue-soft)">
      <b>💡 ملاحظات من الأرقام</b>
      <ul style="margin:8px 0 0;padding-right:18px;line-height:1.9">
        ${topRegion && topRegion.overdue > 0 ? `<li>أكبر منطقة في المتأخرات: <b>${esc(topRegion.region)}</b> — ${money(topRegion.overdue)} (${anPct(k.overdue ? topRegion.overdue / k.overdue * 100 : null)} من المتأخر)</li>` : ''}
        <li>المتأخر أكتر من 90 يوم = <b>${anPct(k.overdue ? k.a90p / k.overdue * 100 : null)}</b> من المتأخرات — دي أصعب ديون في التحصيل</li>
        ${top10.length ? `<li>أكبر ${top10.length} عملاء عليهم <b>${anPct(k.overdue ? top10Sum / k.overdue * 100 : null)}</b> من كل المتأخرات</li>` : ''}
        <li>صافي المبيعات ${anGrowth(k.ytdNet, k.lyNet)} والتحصيلات ${anGrowth(k.ytdColl, k.lyColl)} عن نفس الفترة من ${r.year - 1}</li>
      </ul>
    </div>
    <div class="card"><b>صافي المبيعات والتحصيلات — آخر 12 شهر</b>
      ${anBars(last12.map(m => m.month), [
        { name: 'صافي المبيعات', color: AN_COLORS[0], values: last12.map(m => m.net) },
        { name: 'التحصيلات', color: AN_COLORS[1], values: last12.map(m => m.coll) }])}</div>
    <div class="grid2">
      <div class="card"><b>المتأخرات حسب العمر</b>
        ${anHBars([['1-30 يوم', a.total.a30, 'var(--amber)'], ['31-60 يوم', a.total.a60, '#ea580c'], ['61-90 يوم', a.total.a90, '#dc2626'],
          ['أكتر من 90 يوم', a.total.a90p, '#991b1b']].map(x => ({ label: x[0], value: x[1], color: x[2] })))}</div>
      <div class="card"><b>المديونية والمتأخر حسب المنطقة</b>
        ${a.rows.filter(x => x.receivable || x.overdue).map((x, i) => `<div class="mt"><b style="font-size:13px">${esc(x.region)}</b>
          ${anHBars([{ label: 'المستحق', value: x.receivable, color: AN_COLORS[i % AN_COLORS.length] },
                     { label: 'المتأخر', value: x.overdue, color: 'var(--red)' }])}</div>`).join('')}</div>
    </div>
    <div class="card"><b>أكبر 10 عملاء في المتأخرات</b>
      ${anHBars(top10.map(c => ({ label: esc(c.name) + ' <span class="muted">— ' + esc(c.region) + '</span>', value: c.overdue, color: 'var(--red)' })))}</div>`;
}

function anAging(r) {
  const a = r.aging;
  if (!a.rows.length) return '<div class="empty"><div class="big">🗺️</div>مفيش مناطق متسجلة</div>';
  const cur = anAgingSel(a), reg = cur.name;
  const seg = x => {
    const t = x.a30 + x.a60 + x.a90 + x.a90p;
    if (!t) return '';
    return `<div style="display:flex;height:10px;border-radius:5px;overflow:hidden;margin-top:4px">${[['a30', 'var(--amber)'], ['a60', '#ea580c'], ['a90', '#dc2626'], ['a90p', '#991b1b']]
      .map(([kk, c]) => `<i title="${money(x[kk])}" style="width:${(x[kk] / t * 100).toFixed(1)}%;background:${c}"></i>`).join('')}</div>`;
  };
  const row = (x, tot) => `<tr${tot ? ' style="font-weight:800;background:var(--blue-soft)"' : ''}>
    <td>${tot ? 'الإجمالي' : esc(x.region)}${tot ? '' : seg(x)}</td><td>${x.customers}</td><td>${money(x.receivable)}</td>
    <td>${money(x.credit)}</td><td>${money(x.notDue)}</td><td>${money(x.a30)}</td><td>${money(x.a60)}</td><td>${money(x.a90)}</td>
    <td style="color:${x.a90p > 0 ? 'var(--red)' : 'inherit'}">${money(x.a90p)}</td><td><b>${money(x.overdue)}</b></td>
    <td>${anPct(x.receivable ? x.overdue / x.receivable * 100 : null)}</td></tr>`;
  const daysBadge = d => d === null || d === undefined ? '<span class="muted">—</span>'
    : '<span class="badge ' + (d > 120 ? 'hot' : d > 60 ? 'warm' : 'cool') + '">' + d + '</span>';
  return `
    <div class="card"><b>ملخص حسب المنطقة</b>
      <p class="muted" style="font-size:12px">المتأخر بيتحسب من تاريخ استحقاق كل فاتورة (تاريخها + مدة استحقاق العميل) · الشريط: 🟨 1-30 · 🟧 31-60 · 🟥 61-90 · ⬛ +90</p>
      <div class="table-wrap"><table>
        <tr><th>المنطقة</th><th>عملاء عليهم رصيد</th><th>المستحق</th><th>أرصدة دائنة</th><th>لسه مااستحقش</th><th>1-30</th><th>31-60</th><th>61-90</th><th>+90</th><th>إجمالي المتأخر</th><th>% المتأخر</th></tr>
        ${a.rows.map(x => row(x)).join('')}${row(a.total, true)}
      </table></div></div>
    <div class="pill-row">${a.rows.map((x, i) => `<button class="pill ${!cur.all && x.region === reg ? 'active' : ''}" onclick="A.anReg(${i})">${esc(x.region)} (${x.list.length})</button>`).join('')}
      <button class="pill ${cur.all ? 'active' : ''}" onclick="A.anReg(-1)">🌍 كل المناطق (${a.rows.reduce((s, x) => s + x.list.length, 0)})</button></div>
    <div class="card"><b>${esc(reg)} — ${cur.list.length} عميل رصيدهم مش صفر</b>
      <div class="table-wrap mt"><table>
        <tr><th>العميل</th>${cur.all ? '<th>المنطقة</th>' : ''}<th>الرصيد</th><th>لسه مااستحقش</th><th>1-30</th><th>31-60</th><th>61-90</th><th>+90</th><th>المتأخر</th><th>آخر سداد</th><th>أيام من آخر سداد</th><th>آخر فاتورة</th><th></th></tr>
        ${cur.list.map(c => `<tr>
          <td><b>${esc(c.name)}</b>${c.phone ? '<div class="muted" style="font-size:11.5px">' + esc(phoneOf(c.phone)) + '</div>' : ''}</td>
          ${cur.all ? '<td>' + esc(c.region) + '</td>' : ''}<td>${money(c.balance)}</td><td>${money(c.notDue)}</td><td>${money(c.a30)}</td><td>${money(c.a60)}</td><td>${money(c.a90)}</td>
          <td style="color:${c.a90p > 0 ? 'var(--red)' : 'inherit'};font-weight:${c.a90p > 0 ? 800 : 400}">${money(c.a90p)}</td>
          <td><b>${money(c.overdue)}</b></td><td>${esc(c.lastPay || '—')}</td><td>${daysBadge(c.sincePay)}</td><td>${esc(c.lastInv || '—')}</td>
          <td><button class="btn sm outline" onclick="A.statement('${esc(c.id)}')" title="كشف الحساب">📄</button></td></tr>`).join('')}
        <tr style="font-weight:800;background:var(--blue-soft)"><td>إجمالي ${esc(reg)}</td>${cur.all ? '<td></td>' : ''}
          ${['balance', 'notDue', 'a30', 'a60', 'a90', 'a90p', 'overdue'].map(kk => '<td>' + money(cur.list.reduce((s, c) => s + c[kk], 0)) + '</td>').join('')}
          <td colspan="4"></td></tr>
      </table></div></div>`;
}
A.anReg = i => {
  if (i === -1) { S.anReg = '*'; return render(); }
  const x = S.an && S.an.aging.rows[i];
  if (x) { S.anReg = x.region; render(); }
};
/** المنطقة المختارة في أعمار الذمم — أو كل المناطق مع بعض (مرتبين بالمتأخر) */
function anAgingSel(a) {
  if (S.anReg === '*') {
    const list = [].concat.apply([], a.rows.map(x => x.list.map(c => Object.assign({ region: x.region }, c))))
      .sort((x, y) => y.overdue - x.overdue || y.balance - x.balance);
    return { all: true, name: 'كل المناطق', list: list };
  }
  const x = a.rows.find(z => z.region === S.anReg) || a.rows[0];
  return { all: false, name: x.region, list: x.list };
}

function anYearTable(r, field, spanCur, spanPrev, withRate) {
  const years = r.yearly.map(y => y.year);
  const regs = r.regions;
  const cell = (yy, reg) => { const y = r.yearly.find(z => z.year === yy); return reg ? (y.byReg[reg] || {})[field] || 0 : y[field]; };
  const sp = (reg, k) => reg ? (r.regSpan[reg] || {})[k] || 0 : regs.reduce((s, g) => s + ((r.regSpan[g] || {})[k] || 0), 0);
  const line = (reg, tot) => `<tr${tot ? ' style="font-weight:800;background:var(--blue-soft)"' : ''}><td>${tot ? 'الإجمالي' : esc(reg)}</td>
    ${years.map(yy => '<td>' + money(cell(yy, tot ? null : reg)) + '</td>').join('')}
    <td><b>${money(sp(tot ? null : reg, spanCur))}</b></td><td>${money(sp(tot ? null : reg, spanPrev))}</td>
    <td>${anGrowth(sp(tot ? null : reg, spanCur), sp(tot ? null : reg, spanPrev))}</td></tr>`;
  const rate = withRate ? `<tr style="background:var(--blue-soft)"><td><b>نسبة التحصيل</b></td>
    ${years.map(yy => { const y = r.yearly.find(z => z.year === yy); return '<td>' + anPct(y.net > 0 ? y.coll / y.net * 100 : null) + '</td>'; }).join('')}
    <td><b>${anPct(r.kpis.collectionRate)}</b></td><td>${anPct(r.kpis.lyNet > 0 ? r.kpis.lyColl / r.kpis.lyNet * 100 : null)}</td><td></td></tr>` : '';
  return `<div class="table-wrap"><table>
    <tr><th>المنطقة</th>${years.map(yy => '<th>' + yy + (yy === years[0] ? ' <span class="muted">(من أول البيانات)</span>' : '') + '</th>').join('')}
      <th>${r.year} لحد ${anDM(r.date)}</th><th>نفس الفترة ${r.year - 1}</th><th>النمو</th></tr>
    ${regs.map(g => line(g)).join('')}${line(null, true)}${rate}</table></div>`;
}

function anSales(r) {
  const regs = r.regions;
  const tot = k => r.monthly.reduce((s, m) => s + m[k], 0);
  const grandNet = r.kpis.ytdNet;
  return `
    <div class="card"><b>صافي المبيعات شهريًا حسب المنطقة — آخر 24 شهر</b>
      ${anBars(r.monthly.map(m => m.month), regs.map((g, i) => ({ name: g, color: AN_COLORS[i % AN_COLORS.length], values: r.monthly.map(m => m.byReg[g] || 0) })), true)}</div>
    <div class="card"><b>مقارنة سنوية (صافي المبيعات)</b>${anYearTable(r, 'net', 'ytdNet', 'lyNet')}</div>
    <div class="card"><b>أكبر 15 عميل — صافي مبيعات ${r.year} لحد ${anDM(r.date)}</b>
      <div class="table-wrap mt"><table>
        <tr><th>#</th><th>العميل</th><th>المنطقة</th><th>صافي ${r.year}</th><th>نفس الفترة ${r.year - 1}</th><th>النمو</th><th>من الإجمالي</th></tr>
        ${r.topSales.map((c, i) => `<tr><td>${i + 1}</td><td><b>${esc(c.name)}</b></td><td>${esc(c.region)}</td><td><b>${money(c.ytd)}</b></td>
          <td>${money(c.ly)}</td><td>${anGrowth(c.ytd, c.ly)}</td><td>${anPct(grandNet ? c.ytd / grandNet * 100 : null)}</td></tr>`).join('')}
      </table></div></div>
    <div class="card"><b>التفاصيل الشهرية</b>
      <div class="table-wrap mt"><table>
        <tr><th>الشهر</th>${regs.map(g => '<th>' + esc(g) + '</th>').join('')}<th>إجمالي المبيعات</th><th>المرتجعات</th><th>صافي المبيعات</th><th>عدد الفواتير</th></tr>
        ${r.monthly.slice().reverse().map(m => `<tr><td>${esc(m.month)}</td>${regs.map(g => '<td>' + money(m.byReg[g] || 0) + '</td>').join('')}
          <td>${money(m.gross)}</td><td style="color:var(--red)">${money(m.returns)}</td><td><b>${money(m.net)}</b></td><td>${m.invoices}</td></tr>`).join('')}
        <tr style="font-weight:800;background:var(--blue-soft)"><td>الإجمالي</td>${regs.map(g => '<td>' + money(r.monthly.reduce((s, m) => s + (m.byReg[g] || 0), 0)) + '</td>').join('')}
          <td>${money(tot('gross'))}</td><td>${money(tot('returns'))}</td><td>${money(tot('net'))}</td><td>${tot('invoices')}</td></tr>
      </table></div></div>`;
}

function anColl(r) {
  const regs = r.regions;
  const tot = k => r.monthly.reduce((s, m) => s + m[k], 0);
  return `
    <div class="card"><b>التحصيلات مقابل صافي المبيعات — آخر 24 شهر</b>
      ${anBars(r.monthly.map(m => m.month), [
        { name: 'صافي المبيعات', color: AN_COLORS[0], values: r.monthly.map(m => m.net) },
        { name: 'التحصيلات', color: AN_COLORS[1], values: r.monthly.map(m => m.coll) }])}</div>
    <div class="card"><b>مقارنة سنوية (التحصيلات)</b>${anYearTable(r, 'coll', 'ytdColl', 'lyColl', true)}</div>
    <div class="card"><b>أكبر 15 عميل في التحصيل — ${r.year} لحد ${anDM(r.date)}</b>
      <div class="table-wrap mt"><table>
        <tr><th>#</th><th>العميل</th><th>المنطقة</th><th>تحصيل ${r.year}</th><th>نفس الفترة ${r.year - 1}</th><th>النمو</th><th>رصيده الحالي</th></tr>
        ${r.topColl.map((c, i) => `<tr><td>${i + 1}</td><td><b>${esc(c.name)}</b></td><td>${esc(c.region)}</td><td><b>${money(c.collYtd)}</b></td>
          <td>${money(c.collLy)}</td><td>${anGrowth(c.collYtd, c.collLy)}</td><td>${money(c.balance)}</td></tr>`).join('')}
      </table></div></div>
    <div class="card"><b>التفاصيل الشهرية</b>
      <div class="table-wrap mt"><table>
        <tr><th>الشهر</th>${regs.map(g => '<th>' + esc(g) + '</th>').join('')}<th>إجمالي التحصيلات</th><th>عدد السندات</th><th>صافي المبيعات</th><th>نسبة التحصيل</th></tr>
        ${r.monthly.slice().reverse().map(m => `<tr><td>${esc(m.month)}</td>${regs.map(g => '<td>' + money(m.collByReg[g] || 0) + '</td>').join('')}
          <td><b>${money(m.coll)}</b></td><td>${m.receipts}</td><td>${money(m.net)}</td><td>${anPct(m.net > 0 ? m.coll / m.net * 100 : null)}</td></tr>`).join('')}
        <tr style="font-weight:800;background:var(--blue-soft)"><td>الإجمالي</td>${regs.map(g => '<td>' + money(r.monthly.reduce((s, m) => s + (m.collByReg[g] || 0), 0)) + '</td>').join('')}
          <td>${money(tot('coll'))}</td><td>${tot('receipts')}</td><td>${money(tot('net'))}</td><td>${anPct(tot('net') > 0 ? tot('coll') / tot('net') * 100 : null)}</td></tr>
      </table></div></div>`;
}

// ----- تنزيل التحليل: PDF (طباعة) و Excel (ملف xlsx حقيقي من غير مكتبات) -----
const AN_NOTE = 'كل المبالغ بالريال شاملة الضريبة · المسودات مش محسوبة · التحصيلات = سندات القبض من العملاء بس (سندات الموردين مش داخلة)';
function anTabHtml(r, tab) {
  return tab === 'aging' ? anAging(r) : tab === 'sales' ? anSales(r) : tab === 'coll' ? anColl(r) : anOverview(r);
}
function anTitle(r, tab) {
  return AN_TABS[tab] + (tab === 'aging' && r.aging.rows.length ? ' — ' + anAgingSel(r.aging).name : '');
}
A.anPdf = () => {
  const r = S.an;
  if (!r) return;
  const tab = S.anTab || 'overview', logo = logoSrc();
  document.getElementById('print-area').innerHTML = `<style>@page { size: A4 landscape; margin: 9mm; }</style>
    <div class="an-print">
      <div class="stmt-head">
        ${logo ? '<img class="stmt-logo" src="' + logo + '" alt="">' : ''}
        <div class="stmt-company">${esc(companyName())}</div>
        <div class="stmt-title">التحليل المالي — ${esc(anTitle(r, tab))}</div>
        <div class="stmt-period">حتى تاريخ ${esc(r.date)} · تاريخ الإصدار ${todayISO()}</div>
        <div class="stmt-period">${AN_NOTE}</div>
      </div>
      ${anTabHtml(r, tab)}
      <div class="stmt-footer">صادر من نظام ${esc(companyName())}</div>
    </div>`;
  window.print();
};
A.anExcel = () => {
  const r = S.an;
  if (!r) return;
  const tab = S.anTab || 'overview';
  const title = anTitle(r, tab);
  const sheets = anSheets(r, tab).map(sh => Object.assign({
    title: companyName() + ' — التحليل المالي — ' + title,
    note: 'حتى تاريخ ' + r.date + ' · ' + AN_NOTE
  }, sh));
  downloadBlob(('التحليل_المالي_' + title + '_' + r.date).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_') + '.xlsx',
    xlsxBlob(sheets));
  toast('✅ الملف اتنزّل');
};

/**
 * جداول التبويب المفتوح كبيانات (للإكسل): نفس الأرقام اللي على الشاشة.
 * الخلية: نص · رقم (فلوس) · {v, t:'i'} عدد صحيح · {v, t:'p'} نسبة ككسر (0.25 = 25%)
 */
function anSheets(r, tab) {
  const k = r.kpis, a = r.aging, regs = r.regions;
  const I = v => ({ v: v === null || v === undefined ? '' : v, t: 'i' });
  const P = v => ({ v: v, t: 'p' });
  const frac = (x, y) => y ? x / y : '';
  const gr = (c, p) => p ? c / p - 1 : '';
  const sum = (list, f) => list.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const span = r.year + ' لحد ' + anDM(r.date), lySpan = 'نفس الفترة ' + (r.year - 1);

  if (tab === 'aging') {
    const agRow = (x, name) => [name || x.region, I(x.customers), x.receivable, x.credit, x.notDue, x.a30, x.a60, x.a90, x.a90p,
      x.overdue, P(frac(x.overdue, x.receivable))];
    const out = [{ name: 'ملخص المناطق', blocks: [{ title: 'أعمار الذمم — ملخص حسب المنطقة',
      head: ['المنطقة', 'عملاء عليهم رصيد', 'المستحق', 'أرصدة دائنة', 'لسه مااستحقش', '1-30', '31-60', '61-90', '+90', 'إجمالي المتأخر', '% المتأخر'],
      rows: a.rows.map(x => agRow(x)), total: agRow(a.total, 'الإجمالي') }] }];
    if (!a.rows.length) return out;
    const sel = anAgingSel(a), L = sel.list, R = sel.all ? [''] : [];
    out.push({ name: sel.name, blocks: [{ title: sel.name + ' — العملاء اللي رصيدهم مش صفر (' + L.length + ')',
      head: ['العميل'].concat(sel.all ? ['المنطقة'] : [], ['الجوال', 'الرصيد', 'لسه مااستحقش', '1-30', '31-60', '61-90', '+90', 'المتأخر',
        'آخر سداد', 'أيام من آخر سداد', 'آخر فاتورة']),
      rows: L.map(c => [c.name].concat(sel.all ? [c.region] : [], [phoneOf(c.phone), c.balance, c.notDue, c.a30, c.a60, c.a90, c.a90p,
        c.overdue, c.lastPay || '', I(c.sincePay), c.lastInv || ''])),
      total: ['الإجمالي'].concat(R, [''], ['balance', 'notDue', 'a30', 'a60', 'a90', 'a90p', 'overdue'].map(f => sum(L, c => c[f])), ['', '', '']) }] });
    return out;
  }

  if (tab === 'sales' || tab === 'coll') {
    const coll = tab === 'coll', M = r.monthly;
    const monthly = coll
      ? { title: 'التحصيلات الشهرية حسب المنطقة',
          head: ['الشهر'].concat(regs, ['إجمالي التحصيلات', 'عدد السندات', 'صافي المبيعات', 'نسبة التحصيل']),
          rows: M.map(m => [m.month].concat(regs.map(g => m.collByReg[g] || 0), [m.coll, I(m.receipts), m.net, P(m.net > 0 ? m.coll / m.net : '')])),
          total: ['الإجمالي'].concat(regs.map(g => sum(M, m => m.collByReg[g])),
            [sum(M, m => m.coll), I(sum(M, m => m.receipts)), sum(M, m => m.net), P(frac(sum(M, m => m.coll), sum(M, m => m.net)))]) }
      : { title: 'صافي المبيعات الشهري حسب المنطقة',
          head: ['الشهر'].concat(regs, ['إجمالي المبيعات', 'المرتجعات', 'صافي المبيعات', 'عدد الفواتير']),
          rows: M.map(m => [m.month].concat(regs.map(g => m.byReg[g] || 0), [m.gross, m.returns, m.net, I(m.invoices)])),
          total: ['الإجمالي'].concat(regs.map(g => sum(M, m => m.byReg[g])),
            [sum(M, m => m.gross), sum(M, m => m.returns), sum(M, m => m.net), I(sum(M, m => m.invoices))]) };
    const field = coll ? 'coll' : 'net', cK = coll ? 'ytdColl' : 'ytdNet', pK = coll ? 'lyColl' : 'lyNet';
    const sp = (g, kk) => g ? (r.regSpan[g] || {})[kk] || 0 : sum(regs, x => (r.regSpan[x] || {})[kk]);
    const yv = (y, g) => g ? (y.byReg[g] || {})[field] || 0 : y[field];
    const yRow = g => [g || 'الإجمالي'].concat(r.yearly.map(y => yv(y, g)), [sp(g, cK), sp(g, pK), P(gr(sp(g, cK), sp(g, pK)))]);
    const yearly = { title: 'مقارنة سنوية (' + (coll ? 'التحصيلات' : 'صافي المبيعات') + ') — أول سنة من أول البيانات',
      head: ['المنطقة'].concat(r.yearly.map(y => String(y.year)), [span, lySpan, 'النمو']),
      rows: regs.map(g => yRow(g)).concat(coll ? [['نسبة التحصيل'].concat(r.yearly.map(y => P(y.net > 0 ? y.coll / y.net : '')),
        [P(k.collectionRate === null ? '' : k.collectionRate / 100), P(frac(k.lyColl, k.lyNet)), ''])] : []),
      total: yRow(null) };
    const T = coll ? r.topColl : r.topSales;
    const top = coll
      ? { title: 'أكبر 15 عميل في التحصيل — ' + span, head: ['#', 'العميل', 'المنطقة', 'تحصيل ' + span, lySpan, 'النمو', 'رصيده الحالي'],
          rows: T.map((c, i) => [I(i + 1), c.name, c.region, c.collYtd, c.collLy, P(gr(c.collYtd, c.collLy)), c.balance]) }
      : { title: 'أكبر 15 عميل — صافي مبيعات ' + span, head: ['#', 'العميل', 'المنطقة', 'صافي ' + span, lySpan, 'النمو', 'من الإجمالي'],
          rows: T.map((c, i) => [I(i + 1), c.name, c.region, c.ytd, c.ly, P(gr(c.ytd, c.ly)), P(frac(c.ytd, k.ytdNet))]) };
    return [{ name: 'شهري', blocks: [monthly] }, { name: 'سنوي', blocks: [yearly] }, { name: 'أكبر العملاء', blocks: [top] }];
  }

  // نظرة عامة
  const allCust = [].concat.apply([], a.rows.map(x => x.list.map(c => Object.assign({ region: x.region }, c))));
  const top10 = allCust.sort((x, y) => y.overdue - x.overdue).slice(0, 10).filter(c => c.overdue > 0);
  const last12 = r.monthly.slice(-12);
  const ages = [['1-30 يوم', a.total.a30], ['31-60 يوم', a.total.a60], ['61-90 يوم', a.total.a90], ['أكتر من 90 يوم', a.total.a90p]];
  return [{ name: 'نظرة عامة', blocks: [
    { title: 'الأرقام الأساسية', head: ['البند', 'القيمة'], rows: [
      ['المديونية المستحقة', k.receivable], ['عدد العملاء اللي عليهم رصيد', I(k.receivableCustomers)],
      ['المتأخر', k.overdue], ['% المتأخر من المديونية', P(frac(k.overdue, k.receivable))],
      ['متأخر أكتر من 90 يوم', k.a90p], ['% أكتر من 90 يوم من المتأخر', P(frac(k.a90p, k.overdue))],
      ['متوسط أيام التحصيل', I(k.dso)],
      ['صافي المبيعات ' + span, k.ytdNet], ['صافي المبيعات ' + lySpan, k.lyNet], ['نمو المبيعات', P(gr(k.ytdNet, k.lyNet))],
      ['التحصيلات ' + span, k.ytdColl], ['التحصيلات ' + lySpan, k.lyColl], ['نمو التحصيلات', P(gr(k.ytdColl, k.lyColl))],
      ['نسبة التحصيل (التحصيل ÷ صافي المبيعات)', P(k.collectionRate === null ? '' : k.collectionRate / 100)],
      ['عملاء اشتروا في آخر 90 يوم', I(k.activeCustomers)], ['إجمالي العملاء', I(k.totalCustomers)]] },
    { title: 'صافي المبيعات والتحصيلات — آخر 12 شهر', head: ['الشهر', 'صافي المبيعات', 'التحصيلات', 'نسبة التحصيل'],
      rows: last12.map(m => [m.month, m.net, m.coll, P(m.net > 0 ? m.coll / m.net : '')]),
      total: ['الإجمالي', sum(last12, m => m.net), sum(last12, m => m.coll), P(frac(sum(last12, m => m.coll), sum(last12, m => m.net)))] },
    { title: 'المتأخرات حسب العمر', head: ['الفئة', 'المبلغ', '% من المتأخر'],
      rows: ages.map(x => [x[0], x[1], P(frac(x[1], a.total.overdue))]), total: ['الإجمالي', a.total.overdue, P(a.total.overdue ? 1 : '')] },
    { title: 'المديونية والمتأخر حسب المنطقة', head: ['المنطقة', 'المستحق', 'المتأخر', '% المتأخر'],
      rows: a.rows.map(x => [x.region, x.receivable, x.overdue, P(frac(x.overdue, x.receivable))]),
      total: ['الإجمالي', a.total.receivable, a.total.overdue, P(frac(a.total.overdue, a.total.receivable))] },
    { title: 'أكبر 10 عملاء في المتأخرات', head: ['#', 'العميل', 'المنطقة', 'المتأخر', '% من كل المتأخر'],
      rows: top10.map((c, i) => [I(i + 1), c.name, c.region, c.overdue, P(frac(c.overdue, k.overdue))]) }] }];
}

function downloadBlob(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** ملف zip من غير ضغط (STORE) — كفاية لملف xlsx، ومن غير أي مكتبة */
function zipStore(files) {
  const enc = new TextEncoder(), T = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = d => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const d = new Date();
  const tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const parts = [], dir = [];
  let off = 0;
  files.forEach(f => {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, c = crc(data);
    const h = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20], [6, 0x0800], [8, 0], [10, tm], [12, dt], [14, c, 4], [18, data.length, 4], [22, data.length, 4],
     [26, name.length], [28, 0]].forEach(([o, v, n]) => n === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    parts.push(new Uint8Array(h.buffer), name, data);
    const e = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20], [6, 20], [8, 0x0800], [10, 0], [12, tm], [14, dt], [16, c, 4], [20, data.length, 4],
     [24, data.length, 4], [28, name.length], [42, off, 4]].forEach(([o, v, n]) => n === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
    dir.push(new Uint8Array(e.buffer), name);
    off += 30 + name.length + data.length;
  });
  const size = dir.reduce((s, x) => s + x.length, 0), z = new DataView(new ArrayBuffer(22));
  z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true);
  z.setUint32(12, size, true); z.setUint32(16, off, true);
  return parts.concat(dir, [new Uint8Array(z.buffer)]);
}

/**
 * ملف Excel حقيقي: كل شيت = عنوان + ملاحظة + جداول (عنوان، رأس، صفوف، إجمالي).
 * الأرقام بتتكتب أرقام (مش نص) فالجمع والفلترة شغالين في Excel، والشيت من اليمين للشمال.
 */
function xlsxFiles(sheets) {
  const X = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const ST = { t: 1, m: 2, i: 3, p: 4 };       // الإجمالي = نفس النوع + 6
  const txt = (ref, s, st) => `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${X(s)}</t></is></c>`;
  const cell = (ref, c, tot) => {
    let v = c, t = typeof c === 'number' ? 'm' : 't';
    if (c && typeof c === 'object') { v = c.v; t = c.t; }
    if (t !== 't' && typeof v === 'number' && isFinite(v)) return `<c r="${ref}" s="${ST[t] + (tot ? 6 : 0)}"><v>${Math.round(v * 1e6) / 1e6}</v></c>`;
    return txt(ref, v === null || v === undefined || (typeof v === 'number' && !isFinite(v)) ? '' : v, tot ? 7 : 1);
  };
  const shown = c => { const v = c && typeof c === 'object' ? c.v : c; return typeof v === 'number' ? money(v) : String(v == null ? '' : v); };
  const used = {};
  const names = sheets.map((sh, i) => {
    let n = String(sh.name || 'شيت ' + (i + 1)).replace(/[\[\]:*?\/\\]/g, '-').slice(0, 28) || 'شيت';
    while (used[n]) n = n.slice(0, 26) + ' ' + (i + 1);
    used[n] = 1;
    return n;
  });
  const sheetXml = sh => {
    const rows = [], w = [];
    let rn = 0;
    const line = cells => { rn++; rows.push(`<row r="${rn}">${cells.map((f, i) => f(col(i) + rn)).join('')}</row>`); };
    const fit = (i, s) => { w[i] = Math.max(w[i] || 9, Math.min(50, String(s).length * 1.15 + 3)); };
    if (sh.title) line([ref => txt(ref, sh.title, 6)]);
    if (sh.note) line([ref => txt(ref, sh.note, 11)]);
    (sh.blocks || []).forEach(b => {
      rn++;
      line([ref => txt(ref, b.title, 12)]);
      line(b.head.map((h, i) => { fit(i, h); return ref => txt(ref, h, 5); }));
      b.rows.forEach(r => line(r.map((c, i) => { fit(i, shown(c)); return ref => cell(ref, c, false); })));
      if (b.total) line(b.total.map((c, i) => { fit(i, shown(c)); return ref => cell(ref, c, true); }));
    });
    const cols = w.length ? '<cols>' + w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${(x || 9).toFixed(1)}" customWidth="1"/>`).join('') + '</cols>' : '';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>' + cols + '<sheetData>' + rows.join('') + '</sheetData></worksheet>';
  };
  const NS = 'http://schemas.openxmlformats.org', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const border = '<border><left style="thin"><color rgb="FFC8D0DC"/></left><right style="thin"><color rgb="FFC8D0DC"/></right>' +
    '<top style="thin"><color rgb="FFC8D0DC"/></top><bottom style="thin"><color rgb="FFC8D0DC"/></bottom><diagonal/></border>';
  const xf = (fmt, font, fill, bd, extra) => `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${bd}" xfId="0"` +
    ` applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${extra ? ' applyAlignment="1">' + extra + '</xf>' : '/>'}`;
  const styles = HEAD + `<styleSheet xmlns="${NS}/spreadsheetml/2006/main">` +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts>' +
    '<fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF1E3A5F"/><name val="Calibri"/></font>' +
    '<font><i/><sz val="10"/><color rgb="FF6B7A90"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE8F0FE"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + border + '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    xf(0, 0, 0, 1) + xf(164, 0, 0, 1) + xf(3, 0, 0, 1) + xf(165, 0, 0, 1) +                        // 1-4 نص، فلوس، عدد، نسبة
    xf(0, 2, 2, 1, '<alignment horizontal="center" vertical="center" wrapText="1"/>') +             // 5 رأس الجدول
    xf(0, 3, 0, 0) +                                                                                 // 6 عنوان الشيت
    xf(0, 1, 3, 1) + xf(164, 1, 3, 1) + xf(3, 1, 3, 1) + xf(165, 1, 3, 1) +                         // 7-10 الإجمالي
    xf(0, 4, 0, 0) + xf(0, 1, 0, 0) +                                                                // 11 ملاحظة · 12 عنوان جدول
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const files = [
    { name: '[Content_Types].xml', data: HEAD + `<Types xmlns="${NS}/package/2006/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
      '</Types>' },
    { name: '_rels/.rels', data: HEAD + `<Relationships xmlns="${NS}/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: HEAD + `<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>` +
      names.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: HEAD + `<Relationships xmlns="${NS}/package/2006/relationships">` +
      sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: styles }
  ];
  sheets.forEach((sh, i) => files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(sh) }));
  return files;
}
function xlsxBlob(sheets) {
  return new Blob(zipStore(xlsxFiles(sheets)), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function adExportFiles() {
  return `
    <div class="card">
      <h3>💰 تصدير البيانات (من قيود)</h3>
      <div class="flex">
        <button class="btn ghost" onclick="A.exportCsv('receipts')">⬇️ التحصيلات</button>
        <button class="btn ghost" onclick="A.exportCsv('invoices')">⬇️ الفواتير</button>
        <button class="btn ghost" onclick="A.exportCsv('returns')">⬇️ المرتجعات</button>
        <button class="btn ghost" onclick="A.exportCsv('customers')">⬇️ العملاء وأرصدتهم</button>
      </div>
      <p class="muted mt">الملفات بتنزل CSV وبتتفتح على Excel — وكل البيانات الكاملة موجودة برضه في شيت جوجل نفسه.</p>
    </div>`;
}

// ================== تقرير أداء المناطق ==================
function adRegions() {
  const r = S.rreg;
  const today = todayISO();
  const monthStart = today.slice(0, 8) + '01';
  const cur$ = (r && r.currency) || cur();
  const pct = v => v === null || v === undefined ? '—' : v + '%';
  // الأخضر للكويس — والاتجاه بيختلف: التحصيل والتغطية كل ما زادوا أحسن،
  // والمرتجعات والخصم والمتأخرات كل ما قلّوا أحسن
  const good = (v, hi, mid) => v === null ? '<span class="muted">—</span>'
    : '<span class="badge ' + (v >= hi ? 'cool' : v >= mid ? 'warm' : 'hot') + '">' + v + '%</span>';
  const low = (v, lo, mid) => v === null ? '<span class="muted">—</span>'
    : '<span class="badge ' + (v <= lo ? 'cool' : v <= mid ? 'warm' : 'hot') + '">' + v + '%</span>';
  const scoreBadge = x => x.score === null
    ? '<span class="badge gray">' + esc(x.rating) + '</span>'
    : '<span class="badge ' + (x.score >= 80 ? 'cool' : x.score >= 60 ? 'info' : x.score >= 40 ? 'warm' : 'hot') +
      '">' + x.score + ' — ' + esc(x.rating) + '</span>';
  return `
    <div class="card">
      <h3>🗺️ أداء المناطق</h3>
      <div class="grid2">
        <div><label>من تاريخ</label><input type="date" id="rg-from" value="${esc((r && r.from) || monthStart)}"></div>
        <div><label>إلى تاريخ</label><input type="date" id="rg-to" value="${esc((r && r.to) || today)}"></div>
      </div>
      <label><input type="checkbox" id="rg-cmp" ${S.rregCmp ? 'checked' : ''} style="width:auto">
        قارن بالفترة السابقة ونفس الفترة من سنة ومن سنتين</label>
      <div class="flex mt">
        <button class="btn" onclick="A.loadRegions()">عرض التقرير</button>
        <button class="btn ghost" onclick="A.quickReg('month')">الشهر ده</button>
        <button class="btn ghost" onclick="A.quickReg('quarter')">آخر 3 شهور</button>
        <button class="btn ghost" onclick="A.quickReg('year')">من أول السنة</button>
      </div>
    </div>

    ${!r ? '<div class="empty"><div class="big">🗺️</div>حدد الفترة واضغط "عرض التقرير"</div>' : `
      <div class="card" style="background:var(--blue-soft)">
        <b>💡 كل الأرقام شاملة ضريبة القيمة المضافة (${r.vatPercent}%)</b>
        <p class="muted">عشان المبيعات تبقى قابلة للمقارنة بالتحصيل — العميل بيدفع المبلغ شامل الضريبة.
        الضريبة والخصم معروضين لوحدهم تحت.</p>
      </div>

      ${(r.periods && r.periods.length) ? `<div class="card" style="border-right:4px solid var(--blue)">
        <b>📊 مقارنة الفترات — كل المناطق</b>
        <p class="muted">الفترة الحالية: ${esc(r.from)} ← ${esc(r.to)}</p>
        ${cmpTable(r.totals, r.periods, (() => {
          const d = {}; r.periods.forEach(p => d[p.key] = { snapshot: p.totals, change: p.change }); return d;
        })())}
        <p class="muted mt">السهم الأخضر = اتجاه كويس. المرتجعات والخصومات والمتأخرات لما بيزيدوا بيطلعوا أحمر
        لأن زيادتهم مش في صالحك.</p>
      </div>` : ''}

      <div class="kpi-grid">
        <div class="kpi"><div class="num">${money(r.totals.grossSales)}</div><div class="lbl">إجمالي المبيعات شامل الضريبة (${esc(cur$)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--red)">${money(r.totals.returns)}</div>
          <div class="lbl">المرتجعات (${pct(r.totals.returnRate)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--amber)">${money(r.totals.discount)}</div>
          <div class="lbl">الخصومات (${pct(r.totals.discountRate)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--green)">${money(r.totals.collected)}</div><div class="lbl">التحصيلات</div></div>
        <div class="kpi"><div class="num" style="color:${(r.totals.collectionRate || 0) >= 90 ? 'var(--green)' : (r.totals.collectionRate || 0) >= 60 ? 'var(--amber)' : 'var(--red)'}">${pct(r.totals.collectionRate)}</div>
          <div class="lbl">نسبة التحصيل من صافي المبيعات</div></div>
        <div class="kpi"><div class="num">${money(r.totals.tax)}</div><div class="lbl">الضريبة داخل المبيعات</div></div>
        <div class="kpi"><div class="num">${money(r.totals.salesBeforeVat)}</div><div class="lbl">المبيعات قبل الضريبة</div></div>
        <div class="kpi"><div class="num" style="color:${r.totals.overdue ? 'var(--red)' : 'var(--green)'}">${money(r.totals.overdue)}</div>
          <div class="lbl">المتأخرات (${pct(r.totals.overdueRate)} من الرصيد)</div></div>
      </div>

      ${r.totals.noDetail ? `<div class="card" style="border-right:4px solid var(--amber)">
        <b>⚠️ ${r.totals.noDetail} فاتورة تفاصيلها مش مكتملة</b>
        <p class="muted">قيود مرجّعش بنودها أو الأرقام مش مطابقة، فالضريبة والخصم بتاعها مش داخلة في الأرقام فوق.
        الإجمالي والتحصيل مظبوطين برضه.</p>
        <button class="btn sm ghost mt" onclick="A.probeInvoices()">🔬 اعرفلي ليه</button></div>` : ''}
      ${r.totals.pendingCollections ? `<div class="card" style="border-right:4px solid var(--amber)">
        <b>ℹ️ ${money(r.totals.pendingCollections)} ${esc(cur$)} تحصيلات مسجلة عندنا ولسه مترحّلتش لقيود</b>
        <p class="muted">الأرقام فوق من قيود — فالمبلغ ده لسه مش داخل فيها.</p></div>` : ''}

      <div class="section-title"><span>ترتيب المناطق (${r.rows.length})</span>
        <button class="btn sm ghost" onclick="A.exportRegions()">⬇️ تنزيل Excel</button></div>
      <div class="table-wrap"><table>
        <tr><th>المنطقة</th><th>العملاء</th>
            <th>المبيعات<br><span style="font-weight:400;font-size:10px">شامل الضريبة</span></th>
            <th>% من الإجمالي</th>
            <th>المرتجعات</th><th>% مرتجع</th>
            <th>الخصم</th><th>% خصم</th>
            <th>صافي المبيعات</th><th>التحصيلات</th><th>% تحصيل</th>
            <th>المتأخرات</th><th>التغطية</th><th>% اشتروا</th><th>التقييم</th>${(r.periods && r.periods.length) ? r.periods.map(p => '<th>مقابل ' + esc(p.label) + '</th>').join('') : ''}</tr>
        ${r.rows.map(x => `<tr>
          <td><b>${esc(x.name)}</b>${x.reps.length ? '<div class="muted" style="font-size:11px">' + esc(x.reps.join('، ')) + '</div>' : ''}</td>
          <td>${x.activeCustomers}</td>
          <td><b>${money(x.grossSales)}</b><div class="muted" style="font-size:10px">ضريبة ${money(x.tax)}</div></td>
          <td>${x.salesShare}%<div class="bar"><i style="width:${Math.min(100, x.salesShare)}%"></i></div></td>
          <td class="neg">${x.returns ? money(x.returns) : '—'}</td>
          <td>${low(x.returnRate, r.targets.returns / 2, r.targets.returns)}</td>
          <td>${x.discount ? money(x.discount) : '—'}</td>
          <td>${low(x.discountRate, r.targets.discount / 2, r.targets.discount)}</td>
          <td><b>${money(x.netSales)}</b></td>
          <td class="pos"><b>${money(x.collected)}</b><div class="muted" style="font-size:10px">${x.collectedShare}% من الإجمالي</div></td>
          <td>${good(x.collectionRate, 90, 60)}</td>
          <td>${x.overdue ? '<span class="neg">' + money(x.overdue) + '</span><div class="muted" style="font-size:10px">' + pct(x.overdueRate) + '</div>' : '—'}</td>
          <td>${x.coverage === null ? '—' : x.coverage + '%<div class="muted" style="font-size:10px">' + x.covered + '/' + x.activeCustomers + '</div>'}</td>
          <td>${x.activation === null ? '—' : good(x.activation, 60, 30) + '<div class="muted" style="font-size:10px">' + x.buyers + '/' + x.activeCustomers + '</div>'}</td>
          <td>${scoreBadge(x)}${r.hasGrowth && x.growthPrev !== null && x.growthPrev !== undefined
            ? '<div style="margin-top:3px">' + chgBadge(x.growthPrev, false) + '</div>' : ''}</td>
          ${(r.periods && r.periods.length) ? r.periods.map(p => {
            const pv = (x.periods || {})[p.key];
            return '<td>' + (pv
              ? money(pv.snapshot.grossSales) + '<div>' + chgBadge(pv.change.grossSales, false) + '</div>'
              : '<span class="muted">مفيش</span>') + '</td>';
          }).join('') : ''}
        </tr>`).join('') || '<tr><td colspan="15" class="muted">مفيش بيانات في الفترة دي</td></tr>'}
        <tr style="background:var(--blue-soft)">
          <td><b>الإجمالي</b></td><td><b>${r.totals.customers}</b></td>
          <td><b>${money(r.totals.grossSales)}</b></td><td>100%</td>
          <td><b>${money(r.totals.returns)}</b></td><td><b>${pct(r.totals.returnRate)}</b></td>
          <td><b>${money(r.totals.discount)}</b></td><td><b>${pct(r.totals.discountRate)}</b></td>
          <td><b>${money(r.totals.netSales)}</b></td>
          <td><b>${money(r.totals.collected)}</b></td><td><b>${pct(r.totals.collectionRate)}</b></td>
          <td><b>${money(r.totals.overdue)}</b></td>
          <td><b>${r.totals.coverage === null ? '—' : r.totals.coverage + '%'}</b></td>
          <td><b>${r.totals.activation === null ? '—' : r.totals.activation + '%'}</b></td>
          <td>${scoreBadge(r.totals)}</td>
          ${(r.periods && r.periods.length) ? r.periods.map(p => '<td><b>' + money(p.totals.grossSales) + '</b></td>').join('') : ''}
        </tr>
      </table></div>

      ${(r.periods && r.periods.length) ? `
      <div class="section-title"><span>كل منطقة لوحدها (${r.rows.length})</span></div>
      <p class="muted">نفس بنود المقارنة اللي فوق، بس لكل منطقة على حدة — عشان تقيس أداءها هي،
      مش نصيبها من الإجمالي. اضغط على اسم المنطقة تفتح.</p>
      ${r.rows.map((x, i) => `<details class="card" ${i === 0 ? 'open' : ''}>
        <summary style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b style="font-size:15px">${esc(x.name)}</b>
          <span>${scoreBadge(x)}</span>
        </summary>
        <div class="mt">
          ${x.reps.length ? '<p class="muted">المندوبين: ' + esc(x.reps.join('، ')) + ' · العملاء النشطين: ' + x.activeCustomers + '</p>' : ''}
          ${cmpTable(x, r.periods, x.periods || {})}
          <div class="section-title mt"><span>التقييم جه منين؟</span></div>
          ${scoreBreakdown(x.scoreParts, x.score, x.rating)}
        </div>
      </details>`).join('')}` : ''}

      <div class="card mt">
        <b>📐 التقييم بيتحسب إزاي؟</b>
        <p class="muted">درجة من 100 — كل عنصر بوزنه:</p>
        <div class="stat-line"><span>نسبة التحصيل من صافي المبيعات</span><b>${r.weights.collection}</b></div>
        <div class="stat-line"><span>نسبة المرتجعات <span class="muted">(${r.targets.returns}% أو أكتر = صفر)</span></span><b>${r.weights.returns}</b></div>
        <div class="stat-line"><span>نسبة الخصم <span class="muted">(${r.targets.discount}% أو أكتر = صفر)</span></span><b>${r.weights.discount}</b></div>
        <div class="stat-line"><span>تغطية العملاء بالزيارات</span><b>${r.weights.coverage}</b></div>
        <div class="stat-line"><span>نسبة العملاء اللي اشتروا فعلًا <span class="muted">(الزيارة تحوّلت لبيع ولا لأ)</span></span><b>${r.weights.activation}</b></div>
        <div class="stat-line"><span>صحة المتأخرات <span class="muted">(${r.targets.overdue}% أو أكتر = صفر)</span></span><b>${r.weights.overdue}</b></div>
        ${r.hasGrowth ? `
        <div class="stat-line"><span>النمو عن الفترة السابقة <span class="muted">(الهدف +${r.targets.growthPrev}%)</span></span><b>${r.weights.growthPrev}</b></div>
        <div class="stat-line"><span>النمو عن نفس الفترة السنة اللي فاتت <span class="muted">(الهدف +${r.targets.growthYear}%)</span></span><b>${r.weights.growthY1}</b></div>
        <div class="stat-line"><span>النمو عن نفس الفترة من سنتين <span class="muted">(الهدف +${r.targets.growthY2}%)</span></span><b>${r.weights.growthY2}</b></div>
        <p class="muted mt">🌱 <b>النمو</b>: الثبات = نص الدرجة، الوصول للهدف = الدرجة كاملة،
        والنزول بنفس قدر الهدف = صفر. هدف السنتين مركّب من السنوي (مش الضعف).</p>`
        : '<p class="muted mt">🌱 عناصر النمو مش داخلة دلوقتي — علّم على <b>"قارن بالفترة السابقة ونفس الفترة من سنة ومن سنتين"</b> فوق عشان تدخل في التقييم.</p>'}
        <p class="muted mt">الأوزان والحدود دي كلها تتظبط من <b>الإعدادات</b> حسب طبيعة شغلك.
        ولو عنصر مش قابل للقياس في الفترة (منطقة مفيهاش مبيعات مثلًا) بيتشال ووزنه يتوزع على الباقي أوتوماتيك،
        فمنطقة لسه جديدة متتظلمش بصفر في حاجة مالهاش معنى عندها.</p>
        <p class="muted">80 فأكتر ممتاز · 60–79 جيد · 40–59 متوسط · أقل من 40 محتاج تدخل</p>
      </div>

      <div class="card">
        <b>🧮 تقييم الشركة ككل: ${r.totals.score === null ? '—' : r.totals.score + ' — ' + esc(r.totals.rating)}</b>
        <p class="muted">نفس القواعد بالظبط، بس على كل المناطق مع بعض.</p>
        ${scoreBreakdown(r.totals.scoreParts, r.totals.score, r.totals.rating)}
      </div>
      <p class="muted">المبيعات والمرتجعات والخصم والتحصيلات <b>خلال الفترة</b>.
      الأرصدة والمتأخرات <b>لحظية</b> (الوضع دلوقتي).</p>
    `}`;
}

/** بنود جدول المقارنة — نفس الترتيب للإجمالي ولكل منطقة */
function cmpLines() {
  return [
    { k: 'grossSales',     lbl: 'المبيعات شامل الضريبة', money: true },
    { k: 'returns',        lbl: 'المرتجعات',             money: true, lower: true },
    { k: 'discount',       lbl: 'الخصومات',              money: true, lower: true },
    { k: 'netSales',       lbl: 'صافي المبيعات',         money: true },
    { k: 'collected',      lbl: 'التحصيلات',             money: true },
    { k: 'visits',         lbl: 'الزيارات',              money: false },
    { k: 'buyers',         lbl: 'عملاء اشتروا',          money: false },
    { k: 'collectionRate', lbl: 'نسبة التحصيل',          rate: true },
    { k: 'returnRate',     lbl: 'نسبة المرتجع',          rate: true, lower: true },
    { k: 'discountRate',   lbl: 'نسبة الخصم',            rate: true, lower: true },
    { k: 'coverage',       lbl: 'تغطية الزيارات',        rate: true },
    { k: 'activation',     lbl: 'نسبة العملاء اللي اشتروا', rate: true },
    { k: 'overdueRate',    lbl: 'نسبة المتأخرات',        rate: true, lower: true }
  ];
}

/**
 * جدول "البند × الفترات". بيشتغل بنفس الشكل للإجمالي ولأي منطقة —
 * الفرق بس إن الإجمالي بياخد totals والمنطقة بتاخد صف المنطقة.
 * now: الصف الحالي، periods: [{key,label,from,to}], data: {key → {snapshot, change}}
 */
function cmpTable(now, periods, data) {
  const pctv = v => v === null || v === undefined ? '—' : v + '%';
  return `<div class="table-wrap"><table>
    <tr><th>البند</th><th>الفترة الحالية</th>
      ${periods.map(p => `<th>${esc(p.label)}<div class="muted" style="font-weight:400;font-size:10px">${esc(p.from)} ← ${esc(p.to)}</div></th>`).join('')}
    </tr>
    ${cmpLines().map(L => {
      const cur = now[L.k];
      return `<tr>
        <td><b>${L.lbl}</b></td>
        <td><b>${L.rate ? pctv(cur) : (L.money ? money(cur) : (cur === null || cur === undefined ? '—' : cur))}</b></td>
        ${periods.map(p => {
          const d = data[p.key];
          if (!d) return '<td><span class="muted">مفيش</span></td>';
          const was = d.snapshot[L.k], chg = d.change[L.k];
          return '<td>' + (L.rate ? pctv(was) : (L.money ? money(was) : (was === null || was === undefined ? '—' : was))) +
                 '<div>' + (L.rate ? ptsBadge(chg) : chgBadge(chg, !!L.lower)) + '</div></td>';
        }).join('')}
      </tr>`;
    }).join('')}
    <tr style="background:var(--blue-soft)">
      <td><b>التقييم التشغيلي</b><div class="muted" style="font-size:10px">من غير النمو — عشان المقارنة تبقى عادلة</div></td>
      <td><b>${now.baseScore === null || now.baseScore === undefined ? '—' : now.baseScore}</b></td>
      ${periods.map(p => {
        const d = data[p.key];
        if (!d) return '<td><span class="muted">مفيش</span></td>';
        return '<td>' + (d.snapshot.baseScore === null || d.snapshot.baseScore === undefined ? '—' : d.snapshot.baseScore) +
               '<div>' + ptsBadge(d.change.baseScore) + '</div></td>';
      }).join('')}
    </tr>
  </table></div>`;
}

/** تفصيل التقييم: كل عنصر بوزنه ودرجته والنقط اللي ضافها */
function scoreBreakdown(parts, score, rating) {
  if (!parts || !parts.length) return '<p class="muted">مفيش عناصر كفاية للتقييم في الفترة دي.</p>';
  return `<div class="table-wrap"><table>
    <tr><th>العنصر</th><th>الوضع</th><th>الدرجة</th><th>الوزن</th><th>ضاف للتقييم</th></tr>
    ${parts.map(p => `<tr>
      <td><b>${esc(p.label)}</b></td>
      <td class="muted" style="font-size:11px">${esc(p.detail)}</td>
      <td><span class="badge ${p.score >= 80 ? 'cool' : p.score >= 60 ? 'info' : p.score >= 40 ? 'warm' : 'hot'}">${p.score}</span></td>
      <td>${p.share}%</td>
      <td><b>${p.points}</b></td>
    </tr>`).join('')}
    <tr style="background:var(--blue-soft)">
      <td colspan="4"><b>التقييم النهائي</b></td>
      <td><b>${score === null || score === undefined ? '—' : score + ' — ' + esc(rating)}</b></td>
    </tr>
  </table></div>`;
}

/** شارة نسبة التغيير — lowerIsBetter للمرتجعات والخصم */
function chgBadge(v, lowerIsBetter) {
  if (v === null || v === undefined) return '<span class="muted">جديد</span>';
  if (v === 0) return '<span class="badge gray">ثابت</span>';
  const up = v > 0;
  const goodNews = lowerIsBetter ? !up : up;
  return '<span class="badge ' + (goodNews ? 'cool' : 'hot') + '">' +
         (up ? '▲ ' : '▼ ') + Math.abs(v) + '%</span>';
}
/** شارة فرق النقاط (للنِسب والتقييم) */
function ptsBadge(v) {
  if (v === null || v === undefined) return '<span class="muted">—</span>';
  if (v === 0) return '<span class="badge gray">ثابت</span>';
  return '<span class="badge ' + (v > 0 ? 'cool' : 'hot') + '">' +
         (v > 0 ? '▲ +' : '▼ ') + v + '</span>';
}

A.probeInvoices = async () => {
  toast('⏳ بفحص الفواتير الناقصة...');
  try {
    const r = await api('invoiceDetailProbe', {});
    if (!r.ok) return toast(r.error || 'خطأ', 'err');
    openModal(`
      <h2>🔬 ليه تفاصيل الفواتير ناقصة؟</h2>
      <div class="card" style="border-right:4px solid var(--blue)">
        <b>${esc(r.verdict || '')}</b>
        <div class="stat-line mt"><span>فواتير سليمة</span><b class="pos">${r.okStored}</b></div>
        <div class="stat-line"><span>فواتير ناقصة</span><b class="neg">${r.badStored}</b></div>
        <div class="stat-line"><span>منها: قيود مرجّعش بنودها</span><b>${r.noLines}</b></div>
        <div class="stat-line"><span>منها: بنودها مش مطابقة للإجمالي</span><b>${r.mismatch}</b></div>
        ${r.dateRange ? '<div class="stat-line"><span>تواريخها</span><b>' + esc(r.dateRange.from) + ' ← ' + esc(r.dateRange.to) + '</b></div>' : ''}
      </div>

      ${r.badStored ? `<div class="card" style="border-right:4px solid var(--green)">
        <b>⚡ الحل السريع: نحسبها من تاني</b>
        <p class="muted">الأرقام المخزنة عندنا كفاية عشان نصلّحها من غير ما نتصل بقيود.
        بيشتغل في ثواني${r.headerDiscountPattern ? ' — و' + r.headerDiscountPattern + ' فاتورة من دول أرقامها بتقفل بالظبط' : ''}.</p>
        <button class="btn green full" onclick="A.recomputeInvoices()">احسب التفاصيل من تاني</button>
      </div>

      <div class="card" style="border-right:4px solid var(--amber)">
        <b>🔧 لو فضل حاجة: نجيبها من قيود واحدة واحدة</b>
        <p class="muted">قيود ساعات مبيرجّعش بنود الفاتورة في القائمة، لكن بيرجّعها لما نطلب
        الفاتورة لوحدها. الزرار ده بيعمل كده على دفعات (40 فاتورة في المرة) وبياخد وقت.</p>
        <button class="btn amber full" onclick="A.backfillInvoices()">جيب تفاصيل الفواتير من قيود</button>
      </div>` : ''}

      ${(r.stored || []).length ? `<div class="section-title"><span>الفواتير الناقصة زي ما هي عندنا</span></div>
      <div class="table-wrap"><table>
        <tr><th>الفاتورة</th><th>التاريخ</th><th>إجمالي قيود</th><th>الصافي</th><th>الضريبة</th><th>الخصم</th><th>المجموع</th><th>الفرق</th></tr>
        ${r.stored.map(x => `<tr>
          <td>${esc(String(x.number))}</td><td>${esc(x.date)}</td>
          <td><b>${money(x.total)}</b></td>
          <td>${typeof x.subtotal === 'number' ? money(x.subtotal) : '<span class="muted">' + esc(String(x.subtotal)) + '</span>'}</td>
          <td>${typeof x.tax === 'number' ? money(x.tax) : '<span class="muted">' + esc(String(x.tax)) + '</span>'}</td>
          <td>${typeof x.discount === 'number' ? money(x.discount) : '<span class="muted">' + esc(String(x.discount)) + '</span>'}</td>
          <td>${typeof x.sum === 'number' ? money(x.sum) : '—'}</td>
          <td class="${typeof x.diff === 'number' && Math.abs(x.diff) > 1 ? 'neg' : ''}">${typeof x.diff === 'number' ? money(x.diff) : '—'}</td>
        </tr>`).join('')}
      </table></div>` : ''}

      ${(r.live || []).length ? `<div class="section-title"><span>نفس الفواتير دي لما نجيبها من قيود لوحدها</span></div>
      ${r.live.map(x => x.error
        ? `<div class="card" style="border-right:4px solid var(--red)"><b>فاتورة ${esc(x.number)}</b><p>${esc(x.error)}</p></div>`
        : `<div class="card" style="border-right:4px solid ${x.computed.ok === 'TRUE' ? 'var(--green)' : 'var(--red)'}">
        <b>${x.computed.ok === 'TRUE' ? '✅' : '❌'} فاتورة ${esc(String(x.number))}</b>
        <div class="stat-line"><span>فيها بنود لما نجيبها لوحدها؟</span><b>${x.hasLinesInSingle ? 'أيوه (' + x.lineCount + ' بند)' : 'لأ'}</b></div>
        <div class="stat-line"><span>إجمالي قيود</span><b>${money(x.total)}</b></div>
        <div class="stat-line"><span>حسابنا</span><b>${money(x.sum)}</b></div>
        <div class="stat-line"><span>الفرق</span><b class="${Math.abs(x.total - x.sum) > 1 ? 'neg' : 'pos'}">${money(x.total - x.sum)}</b></div>
        <div class="stat-line"><span>خصم على الفاتورة كلها</span><b>${esc(String(x.headerDiscount))}</b></div>
        ${x.lines.length ? `<div class="table-wrap mt"><table>
          <tr><th>كمية</th><th>سعر</th><th>خصم مبلغ</th><th>خصم %</th><th>ضريبة %</th><th>إجمالي البند</th></tr>
          ${x.lines.map(l => `<tr>
            <td>${esc(String(l.qty))}</td><td>${esc(String(l.price))}</td>
            <td>${esc(String(l.discount_amount))}</td><td>${esc(String(l.discount_percent))}</td>
            <td>${esc(String(l.tax_percent))}</td><td>${esc(String(l.line_total))}</td>
          </tr>`).join('')}
        </table></div>` : ''}
        <p class="muted" style="font-size:11px;direction:ltr;text-align:left">${esc(x.fields)}</p>
      </div>`).join('')}` : ''}

      <p class="muted">لو الحل مش واضح من الأرقام دي، ابعتلي صورة من الشاشة.</p>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, null, true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.recomputeInvoices = async () => {
  closeModal();
  toast('⏳ بحسب من تاني...');
  try {
    const r = await api('recomputeInvoiceDetails', {});
    toast(r.message, (r.remaining || r.pending) ? 'warn' : 'ok');
    if (r.pending > 0) return A.recomputeInvoices();
    if (r.remaining > 0 && confirm(r.message + '\n\nنجيب الباقي من قيود؟')) return A.backfillInvoices();
    if (S.rreg) A.loadRegions();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.backfillInvoices = async () => {
  closeModal();
  toast('⏳ بجيب التفاصيل من قيود — ممكن ياخد دقيقة...');
  try {
    const r = await api('backfillInvoiceDetails', { limit: 40 });
    toast(r.message, 'ok');
    if (r.remaining > 0) {
      if (confirm(r.message + '\n\nتكمل الدفعة اللي بعدها؟')) return A.backfillInvoices();
    }
    if (S.rreg) A.loadRegions();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ================== تقرير العملاء التفصيلي ==================
function adCustReport() {
  const r = S.crep;
  const today = todayISO();
  const monthStart = today.slice(0, 8) + '01';
  const regions = (r && r.regions) || (S.data.regions || []);
  const cur$ = (r && r.currency) || cur();
  const pct = v => v === null || v === undefined ? '—' : v + '%';
  const good = (v, hi, mid) => v === null ? '<span class="muted">—</span>'
    : '<span class="badge ' + (v >= hi ? 'cool' : v >= mid ? 'warm' : 'hot') + '">' + v + '%</span>';
  return `
    <div class="card">
      <h3>👥 تفصيلي العملاء</h3>
      <div class="grid2">
        <div><label>من تاريخ</label><input type="date" id="cr-from" value="${esc((r && r.from) || monthStart)}"></div>
        <div><label>إلى تاريخ</label><input type="date" id="cr-to" value="${esc((r && r.to) || today)}"></div>
      </div>
      <div class="grid2">
        <div><label>المنطقة</label>
          <select id="cr-region"><option value="">كل المناطق</option>
            ${regions.map(g => `<option value="${esc(g.id)}" ${S.crepRegion === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
          </select></div>
        <div><label>الترتيب حسب</label>
          <select id="cr-sort">
            ${[['grossSales', 'المبيعات'], ['collected', 'التحصيلات'], ['overdue', 'المتأخرات'],
               ['balance', 'الرصيد'], ['returns', 'المرتجعات'], ['visits', 'الزيارات']].map(o =>
              `<option value="${o[0]}" ${(S.crepSort || 'grossSales') === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}
          </select></div>
      </div>
      <label>بحث (اسم أو تليفون)</label>
      <input id="cr-q" value="${esc(S.crepQ || '')}" placeholder="اكتب اسم العميل">
      <div class="flex mt">
        <label><input type="checkbox" id="cr-overdue" ${S.crepOverdue ? 'checked' : ''} style="width:auto"> اللي عليهم متأخرات بس</label>
        <label><input type="checkbox" id="cr-inactive" ${S.crepInactive ? 'checked' : ''} style="width:auto"> اللي متزاروش في الفترة</label>
      </div>
      <button class="btn full mt" onclick="A.loadCustReport()">عرض التقرير</button>
    </div>

    ${!r ? '<div class="empty"><div class="big">👥</div>حدد الفترة واضغط "عرض التقرير"</div>' : `
      <div class="kpi-grid">
        <div class="kpi"><div class="num">${r.totals.customers}</div><div class="lbl">عميل</div></div>
        <div class="kpi"><div class="num">${money(r.totals.grossSales)}</div><div class="lbl">المبيعات شامل الضريبة</div></div>
        <div class="kpi"><div class="num" style="color:var(--green)">${money(r.totals.collected)}</div><div class="lbl">التحصيلات</div></div>
        <div class="kpi"><div class="num">${pct(r.totals.collectionRate)}</div><div class="lbl">نسبة التحصيل</div></div>
        <div class="kpi"><div class="num" style="color:var(--red)">${money(r.totals.returns)}</div><div class="lbl">المرتجعات (${pct(r.totals.returnRate)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--amber)">${money(r.totals.discount)}</div><div class="lbl">الخصومات (${pct(r.totals.discountRate)})</div></div>
        <div class="kpi"><div class="num" style="color:var(--red)">${money(r.totals.overdue)}</div><div class="lbl">المتأخرات</div></div>
        <div class="kpi"><div class="num">${r.totals.visits}</div><div class="lbl">الزيارات</div></div>
      </div>

      <div class="section-title"><span>العملاء (${r.rows.length}${r.truncated ? ' من ' + r.matched : ''})</span>
        <button class="btn sm ghost" onclick="A.exportCustReport()">⬇️ تنزيل Excel</button></div>
      <div class="table-wrap"><table>
        <tr><th>العميل</th><th>المنطقة</th><th>فواتير</th>
            <th>المبيعات<br><span style="font-weight:400;font-size:10px">شامل الضريبة</span></th>
            <th>الخصم</th><th>المرتجعات</th><th>صافي</th>
            <th>التحصيلات</th><th>% تحصيل</th>
            <th>الرصيد</th><th>المتأخر</th><th>أعمار الدين</th>
            <th>زيارات</th><th>آخر زيارة</th><th>آخر دفعة</th></tr>
        ${r.rows.map(x => `<tr>
          <td><b>${esc(x.name)}</b>${x.phone ? '<div class="muted" style="font-size:11px">' + esc(phoneOf(x.phone)) + '</div>' : ''}</td>
          <td>${esc(x.region)}</td>
          <td>${x.invoices || '—'}</td>
          <td><b>${money(x.grossSales)}</b>${x.tax ? '<div class="muted" style="font-size:10px">ضريبة ' + money(x.tax) + '</div>' : ''}</td>
          <td>${x.discount ? money(x.discount) + '<div class="muted" style="font-size:10px">' + pct(x.discountRate) + '</div>' : '—'}</td>
          <td class="neg">${x.returns ? money(x.returns) + '<div class="muted" style="font-size:10px">' + pct(x.returnRate) + '</div>' : '—'}</td>
          <td>${money(x.netSales)}</td>
          <td class="pos"><b>${money(x.collected)}</b></td>
          <td>${good(x.collectionRate, 90, 60)}</td>
          <td>${money(x.balance)}</td>
          <td>${x.overdue ? '<span class="neg"><b>' + money(x.overdue) + '</b></span><div class="muted" style="font-size:10px">' + pct(x.overdueRate) + '</div>' : '—'}</td>
          <td style="font-size:10px;white-space:nowrap">
            ${x.aging30 ? '<div>1-30: ' + money(x.aging30) + '</div>' : ''}
            ${x.aging60 ? '<div>31-60: ' + money(x.aging60) + '</div>' : ''}
            ${x.aging90 ? '<div>61-90: ' + money(x.aging90) + '</div>' : ''}
            ${x.aging90p ? '<div class="neg">+90: ' + money(x.aging90p) + '</div>' : ''}
            ${!(x.aging30 || x.aging60 || x.aging90 || x.aging90p) ? '—' : ''}</td>
          <td>${x.visits || '<span class="badge hot">0</span>'}</td>
          <td style="font-size:11px">${x.lastVisitEver ? esc(x.lastVisitEver) + '<div class="muted">' + (x.daysSinceVisit !== null ? 'من ' + x.daysSinceVisit + ' يوم' : '') + '</div>' : '<span class="muted">عمره ما اتزار</span>'}</td>
          <td style="font-size:11px">${x.lastPayment ? esc(x.lastPayment) + '<div class="muted">' + (x.daysSincePayment !== null ? 'من ' + x.daysSincePayment + ' يوم' : '') + '</div>' : '<span class="muted">—</span>'}</td>
        </tr>`).join('') || '<tr><td colspan="15" class="muted">مفيش عملاء بالمواصفات دي</td></tr>'}
        <tr style="background:var(--blue-soft)">
          <td><b>الإجمالي</b></td><td>—</td><td>—</td>
          <td><b>${money(r.totals.grossSales)}</b></td>
          <td><b>${money(r.totals.discount)}</b></td>
          <td><b>${money(r.totals.returns)}</b></td>
          <td><b>${money(r.totals.netSales)}</b></td>
          <td><b>${money(r.totals.collected)}</b></td>
          <td><b>${pct(r.totals.collectionRate)}</b></td>
          <td><b>${money(r.totals.balance)}</b></td>
          <td><b>${money(r.totals.overdue)}</b></td>
          <td>—</td><td><b>${r.totals.visits}</b></td><td>—</td><td>—</td>
        </tr>
      </table></div>
      ${r.truncated ? '<p class="muted">معروض أول 500 عميل — ضيّق البحث أو نزّل الملف.</p>' : ''}
      <p class="muted">المبيعات والتحصيلات <b>خلال الفترة</b> · الرصيد والمتأخرات وأعمار الدين <b>لحظية</b>.</p>
    `}`;
}

A.loadCustReport = async () => {
  const payload = {
    from: ($('#cr-from') || {}).value || '', to: ($('#cr-to') || {}).value || '',
    region_id: ($('#cr-region') || {}).value || '', sort: ($('#cr-sort') || {}).value || 'grossSales',
    q: ($('#cr-q') || {}).value || '',
    onlyOverdue: ($('#cr-overdue') || {}).checked || false,
    onlyInactive: ($('#cr-inactive') || {}).checked || false
  };
  S.crepRegion = payload.region_id; S.crepSort = payload.sort; S.crepQ = payload.q;
  S.crepOverdue = payload.onlyOverdue; S.crepInactive = payload.onlyInactive;
  toast('⏳ بجهز التقرير...');
  try { S.crep = await api('customersReport', payload); render(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.exportCustReport = () => {
  const r = S.crep;
  if (!r) return;
  downloadCsv('تفصيلي_العملاء_' + (r.from || 'من_البداية') + '_' + (r.to || 'للنهارده'),
    (r.rows || []).map(x => ({
      'العميل': x.name, 'التليفون': phoneOf(x.phone), 'المنطقة': x.region, 'المندوب': x.reps,
      'عدد الفواتير': x.invoices,
      'المبيعات شامل الضريبة': x.grossSales, 'الضريبة': x.tax,
      'الخصم': x.discount, 'نسبة الخصم %': x.discountRate === null ? '' : x.discountRate,
      'المرتجعات': x.returns, 'نسبة المرتجعات %': x.returnRate === null ? '' : x.returnRate,
      'صافي المبيعات': x.netSales, 'التحصيلات': x.collected,
      'نسبة التحصيل %': x.collectionRate === null ? '' : x.collectionRate,
      'الرصيد': x.balance, 'المتأخر': x.overdue,
      'نسبة المتأخر %': x.overdueRate === null ? '' : x.overdueRate,
      '1-30 يوم': x.aging30, '31-60': x.aging60, '61-90': x.aging90, 'أكتر من 90': x.aging90p,
      'حد الائتمان': x.creditLimit,
      'زيارات الفترة': x.visits, 'آخر زيارة': x.lastVisitEver, 'من كام يوم': x.daysSinceVisit,
      'آخر دفعة': x.lastPayment, 'من كام يوم (دفعة)': x.daysSincePayment
    })));
};

A.loadRegions = async () => {
  const payload = { from: ($('#rg-from') || {}).value || '', to: ($('#rg-to') || {}).value || '',
                    compare: ($('#rg-cmp') || {}).checked || false };
  S.rregCmp = payload.compare;
  toast('⏳ بجهز التقرير...');
  try { S.rreg = await api('regionsReport', payload); render(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.quickReg = (kind) => {
  const t = todayISO();
  const d = new Date();
  let from;
  if (kind === 'quarter') { d.setMonth(d.getMonth() - 2); from = todayISO(d).slice(0, 8) + '01'; }
  else if (kind === 'year') from = t.slice(0, 4) + '-01-01';
  else from = t.slice(0, 8) + '01';
  $('#rg-from').value = from;
  $('#rg-to').value = t;
  A.loadRegions();
};
A.exportRegions = () => {
  const r = S.rreg;
  if (!r) return;
  downloadCsv('أداء_المناطق_' + (r.from || 'من_البداية') + '_' + (r.to || 'للنهارده'),
    (r.rows || []).map(x => ({
      'المنطقة': x.name, 'المناديب': x.reps.join('، '), 'عدد العملاء': x.activeCustomers,
      'المبيعات شامل الضريبة': x.grossSales,
      'الضريبة': x.tax, 'المبيعات قبل الضريبة': x.salesBeforeVat,
      'الخصم': x.discount, 'نسبة الخصم %': x.discountRate === null ? '' : x.discountRate,
      'المرتجعات': x.returns, 'نسبة المرتجعات %': x.returnRate === null ? '' : x.returnRate,
      'صافي المبيعات': x.netSales, '% من إجمالي المبيعات': x.salesShare,
      'التحصيلات': x.collected, '% من إجمالي التحصيلات': x.collectedShare,
      'نسبة التحصيل %': x.collectionRate === null ? '' : x.collectionRate,
      'تحصيلات لسه مترحّلتش': x.pendingCollections,
      'الرصيد': x.balance, 'المتأخرات': x.overdue,
      'نسبة المتأخرات %': x.overdueRate === null ? '' : x.overdueRate,
      'الزيارات': x.visits, 'عملاء اتزاروا': x.covered,
      'التغطية %': x.coverage === null ? '' : x.coverage,
      'عملاء اشتروا': x.buyers,
      'نسبة اللي اشتروا %': x.activation === null ? '' : x.activation,
      'نمو عن الفترة السابقة %': x.growthPrev === null || x.growthPrev === undefined ? '' : x.growthPrev,
      'نمو عن سنة %': x.growthY1 === null || x.growthY1 === undefined ? '' : x.growthY1,
      'نمو عن سنتين %': x.growthY2 === null || x.growthY2 === undefined ? '' : x.growthY2,
      'فواتير تفاصيلها ناقصة': x.noDetail,
      'الدرجة التشغيلية': x.baseScore === null ? '' : x.baseScore,
      'الدرجة': x.score === null ? '' : x.score, 'التقييم': x.rating
    })));
};

// ================== تقرير الزيارات ==================
function adVisitsReport() {
  const reps = (S.data.users || []).filter(u => u.role === 'rep');
  const regions = S.data.regions || [];
  const r = S.vrep;
  const today = todayISO();
  const monthStart = today.slice(0, 8) + '01';
  const pct = (n, t) => t ? Math.round(n / t * 100) : 0;
  return `
    <div class="card">
      <h3>📄 تقرير الزيارات</h3>
      <div class="grid2">
        <div><label>من تاريخ</label><input type="date" id="rp-from" value="${esc((r && r.from) || monthStart)}"></div>
        <div><label>إلى تاريخ</label><input type="date" id="rp-to" value="${esc((r && r.to) || today)}"></div>
      </div>
      <div class="grid2">
        <div><label>المندوب</label>
          <select id="rp-rep"><option value="">كل المناديب</option>
            ${reps.map(u => `<option value="${esc(u.id)}" ${S.vrepRep === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}
          </select></div>
        <div><label>المنطقة</label>
          <select id="rp-region"><option value="">كل المناطق</option>
            ${regions.map(g => `<option value="${esc(g.id)}" ${S.vrepRegion === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
          </select></div>
      </div>
      <div class="grid2">
        <div><label>الحالة</label>
          <select id="rp-status"><option value="">كل الحالات</option>
            ${((r && r.statuses) || ['تمت', 'العميل مقفول', 'مؤجلة', 'جارية']).map(x =>
              `<option ${S.vrepStatus === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}
          </select></div>
        <div><label>النتيجة</label>
          <select id="rp-outcome"><option value="">كل النتائج</option>
            ${((r && r.outcomes) || []).filter(x => x !== '(مش محدد)').map(x =>
              `<option ${S.vrepOutcome === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}
          </select></div>
      </div>
      <label>بحث في التقارير (اسم عميل، مندوب، كلمة في التقرير)</label>
      <input id="rp-q" value="${esc(S.vrepQ || '')}" placeholder="مثال: شكوى">
      <label><input type="checkbox" id="rp-arch" ${S.vrepArch ? 'checked' : ''} style="width:auto"> ضم الزيارات المؤرشفة (أقدم من سنة)</label>
      <div class="flex mt">
        <button class="btn" onclick="A.loadVisitsReport()">عرض التقرير</button>
        <button class="btn ghost" onclick="A.quickVrep('today')">النهارده</button>
        <button class="btn ghost" onclick="A.quickVrep('week')">آخر 7 أيام</button>
        <button class="btn ghost" onclick="A.quickVrep('month')">الشهر ده</button>
      </div>
      <button class="btn ghost full mt" onclick="A.visitIssues()">🧹 فحص الزيارات المكررة والمعلقة</button>
    </div>

    ${!r ? '<div class="empty"><div class="big">📄</div>حدد الفترة واضغط "عرض التقرير"</div>' : `
      <div class="kpi-grid">
        <div class="kpi"><div class="num">${r.summary.visits}</div><div class="lbl">زيارة</div></div>
        <div class="kpi"><div class="num">${r.summary.customers}</div><div class="lbl">عميل اتزار</div></div>
        <div class="kpi"><div class="num" style="color:var(--green)">${pct(r.summary.done, r.summary.visits)}%</div>
          <div class="lbl">زيارات تمت (${r.summary.done})</div></div>
        <div class="kpi"><div class="num">${r.summary.avgDuration} د</div><div class="lbl">متوسط مدة الزيارة</div></div>
        <div class="kpi"><div class="num" style="color:${r.summary.locationsAdded ? 'var(--green)' : 'var(--muted)'}">${r.summary.locationsAdded}</div>
          <div class="lbl">لوكيشن اتحدد في زيارة</div></div>
        <div class="kpi"><div class="num" style="color:${r.summary.outOfRange ? 'var(--red)' : 'var(--green)'}">${r.summary.outOfRange}</div>
          <div class="lbl">زيارة بره النطاق (${r.geofence}م)</div></div>
        <div class="kpi"><div class="num" style="color:${r.summary.noReport ? 'var(--amber)' : 'var(--green)'}">${r.summary.noReport}</div>
          <div class="lbl">زيارة من غير تقرير</div></div>
        <div class="kpi"><div class="num" style="color:${r.summary.customersWithoutLocation ? 'var(--amber)' : 'var(--green)'}">${r.summary.customersWithoutLocation}</div>
          <div class="lbl">عميل لسه من غير لوكيشن</div></div>
      </div>

      ${r.byRep.length ? `<div class="section-title"><span>أداء كل مندوب</span></div>
        <div class="table-wrap"><table>
          <tr><th>المندوب</th><th>زيارات</th><th>عملاء</th><th>تمت</th><th>متوسط المدة</th>
              <th>لوكيشن حدده</th><th>بره النطاق</th><th>من غير تقرير</th></tr>
          ${r.byRep.map(x => `<tr>
            <td><b>${esc(x.name)}</b></td>
            <td>${x.visits}</td><td>${x.customers}</td>
            <td>${x.done} <span class="muted">(${x.doneRate}%)</span></td>
            <td>${x.avgDuration} د</td>
            <td>${x.locAdded ? '<span class="badge cool">' + x.locAdded + '</span>' : '—'}</td>
            <td>${x.outOfRange ? '<span class="badge hot">' + x.outOfRange + '</span>' : '—'}</td>
            <td>${x.noReport ? '<span class="badge warm">' + x.noReport + '</span>' : '—'}</td>
          </tr>`).join('')}
        </table></div>` : ''}

      ${r.byOutcome.length ? `<div class="section-title"><span>نتائج الزيارات</span></div>
        <div class="table-wrap"><table>
          <tr><th>النتيجة</th><th>العدد</th><th>النسبة</th></tr>
          ${r.byOutcome.map(x => `<tr><td><span class="badge info">${esc(x.name)}</span></td>
            <td><b>${x.count}</b></td><td>${pct(x.count, r.summary.visits)}%</td></tr>`).join('')}
        </table></div>` : ''}

      ${r.summary.customersWithoutLocation ? `<div class="card" style="border-right:4px solid var(--amber)">
        <b>⚠️ ${r.summary.customersWithoutLocation} عميل لسه من غير لوكيشن</b>
        <p class="muted">المناديب مش هيعرفوا يتأكدوا من وصولهم عندهم. خلي المندوب يحدد اللوكيشن أول زيارة جاية.</p>
        <div class="muted" style="font-size:12px">${r.customersWithoutLocation.map(c =>
          esc(c.name) + ' <span style="opacity:.6">(' + esc(c.region) + ')</span>').join(' · ')}
          ${r.summary.customersWithoutLocation > 30 ? ' … وغيرهم' : ''}</div>
      </div>` : ''}

      <div class="section-title"><span>تفاصيل الزيارات (${r.rows.length}${r.truncated ? ' من ' + r.summary.visits : ''})</span>
        <button class="btn sm ghost" onclick="A.exportVisitsReport()">⬇️ تنزيل Excel</button></div>
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>الوقت</th><th>المدة</th><th>المندوب</th><th>العميل</th><th>المنطقة</th>
            <th>الحالة</th><th>النتيجة</th><th>التقرير</th><th>المسافة</th><th>اللوكيشن</th><th>المتابعة الجاية</th><th></th></tr>
        ${r.rows.map(v => `<tr>
          <td>${esc(v.date)}</td>
          <td style="white-space:nowrap">${esc(v.checkin || '—')}${v.checkout ? ' ← ' + esc(v.checkout) : ''}</td>
          <td>${v.duration !== '' ? v.duration + ' د' : '—'}</td>
          <td>${esc(v.rep_name)}</td>
          <td><b>${esc(v.customer_name)}</b></td>
          <td>${esc(v.region)}</td>
          <td>${v.status === 'تمت' ? '<span class="badge cool">تمت</span>'
              : v.status === 'جارية' ? '<span class="badge warm">جارية</span>'
              : '<span class="badge gray">' + esc(v.status || '—') + '</span>'}</td>
          <td>${v.outcome ? '<span class="badge info">' + esc(v.outcome) + '</span>' : '—'}</td>
          <td style="max-width:280px">${esc(v.report || '') || '<span class="muted">مفيش تقرير</span>'}</td>
          <td>${v.distance_m === null ? '<span class="muted">—</span>'
              : v.outOfRange ? '<span class="badge hot">' + v.distance_m + ' م</span>'
              : '<span class="badge cool">' + v.distance_m + ' م</span>'}</td>
          <td>${v.locationAdded ? '<span class="badge cool">📍 حدده هنا</span>'
              : v.custHasLocation ? '<span class="muted" style="font-size:11px">موجود' + (v.custLocationSetBy ? '<br>' + esc(v.custLocationSetBy) : '') + '</span>'
              : '<span class="badge hot">مفيش لوكيشن</span>'}</td>
          <td>${v.next_action ? esc(v.next_action) + (v.next_action_date ? '<div class="muted" style="font-size:11px">' + esc(v.next_action_date) + '</div>' : '') : '—'}</td>
          <td style="white-space:nowrap">
            ${v.lat ? '<a class="btn sm outline" target="_blank" href="https://www.google.com/maps?q=' + esc(v.lat) + ',' + esc(v.lng) + '">🧭</a>' : ''}
            ${v.photos ? attachLinks({ photos: v.photoUrls.join(',') }) : ''}
          </td>
        </tr>`).join('') || '<tr><td colspan="13" class="muted">مفيش زيارات في الفترة دي</td></tr>'}
      </table></div>
      ${r.truncated ? '<p class="muted">معروض أول 800 زيارة — ضيّق الفترة أو نزّل الملف للتفاصيل الكاملة.</p>' : ''}
    `}
    `;
}
// ----- تنضيف الزيارات المكررة والمعلقة -----
A.visitIssues = async () => {
  toast('⏳ بفحص الزيارات...');
  try {
    S.vissues = await api('visitIssues', { days: 60 });
    renderVisitIssues();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

function renderVisitIssues() {
  const r = S.vissues;
  openModal(`
    <h2>🧹 فحص الزيارات</h2>
    <p class="modal-sub">آخر ${r.days} يوم</p>

    ${!r.staleCount && !r.duplicateGroups
      ? '<div class="card" style="border-right:4px solid var(--green)"><b>✅ مفيش أي مشاكل</b><p class="muted">مفيش زيارات مكررة ولا معلقة.</p></div>'
      : ''}

    ${r.staleCount ? `<div class="card" style="border-right:4px solid var(--amber)">
      <b>⏳ ${r.staleCount} زيارة معلقة على "جارية"</b>
      <p class="muted">دي زيارات اتفتحت ومااتقفلتش — بتتحسب في التقارير غلط.
      المفروض تتقفل بحالة "مقفولة تلقائيًا" عشان تبان إنها مش زيارة مكتملة.</p>
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>المندوب</th><th>العميل</th><th>بدأت</th><th>مفتوحة من</th></tr>
        ${r.stale.slice(0, 30).map(v => `<tr>
          <td>${esc(v.date)}</td><td>${esc(v.rep_name)}</td><td>${esc(v.customer_name)}</td>
          <td>${esc(v.checkin || '—')}</td><td>${v.hoursOpen} ساعة</td>
        </tr>`).join('')}
      </table></div>
      ${r.staleCount > 30 ? '<p class="muted">معروض أول 30</p>' : ''}
      <button class="btn amber full mt" onclick="A.closeStale()">اقفل الـ ${r.staleCount} زيارة دي</button>
    </div>` : ''}

    ${r.duplicateGroups ? `<div class="card" style="border-right:4px solid var(--red)">
      <b>🔴 ${r.duplicateGroups} حالة تكرار (${r.duplicateExtra} زيارة زيادة)</b>
      <p class="muted">نفس المندوب زار نفس العميل في نفس اليوم أكتر من مرة.
      علّمت على اللي أنصح تسيبه (الأكمل) — راجع بنفسك وحدد اللي عايز تشيله.</p>
    </div>
    ${r.duplicates.map((d, gi) => `
      <div class="card">
        <b>${esc(d.customer_name)}</b> — ${esc(d.rep_name)} — ${esc(d.date)} (${d.count} زيارات)
        <div class="table-wrap mt"><table>
          <tr><th>شيل</th><th>الحالة</th><th>الوقت</th><th>المدة</th><th>النتيجة</th><th>التقرير</th><th>الاقتراح</th></tr>
          ${d.rows.map(x => `<tr>
            <td><input type="checkbox" class="vdup" data-id="${esc(x.id)}" ${x.suggestion === 'يتشال' ? 'checked' : ''}></td>
            <td>${x.status === 'تمت' ? '<span class="badge cool">تمت</span>'
                 : x.status === 'جارية' ? '<span class="badge warm">جارية</span>'
                 : '<span class="badge gray">' + esc(x.status || '—') + '</span>'}</td>
            <td style="white-space:nowrap">${esc(x.checkin || '—')}${x.checkout ? ' ← ' + esc(x.checkout) : ''}</td>
            <td>${x.duration !== '' ? x.duration + ' د' : '—'}</td>
            <td>${esc(x.outcome || '—')}</td>
            <td style="max-width:220px">${esc(x.report || '') || '<span class="muted">مفيش</span>'}${x.hasPhotos ? ' 📷' : ''}</td>
            <td>${x.suggestion === 'يفضل' ? '<span class="badge cool">سيبه</span>' : '<span class="badge hot">شيله</span>'}</td>
          </tr>`).join('')}
        </table></div>
      </div>`).join('')}
    <div class="card" style="border-right:4px solid var(--red)">
      <b>حذف المحدد</b>
      <p class="muted">هياخد نسخة احتياطية إجباري الأول. الحذف نهائي.</p>
      <label>اكتب كلمة "مسح" للتأكيد</label>
      <input id="vdel-confirm" placeholder="مسح">
      <button class="btn red full mt" onclick="A.deleteDupVisits()">🗑️ امسح الزيارات المحددة</button>
    </div>` : ''}

    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, null, true);
}

A.closeStale = async () => {
  closeModal();
  toast('⏳ بيقفل الزيارات المعلقة...');
  try {
    const r = await api('fixVisitIssues', { closeStale: true });
    toast(r.message, 'ok');
    A.visitIssues();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.deleteDupVisits = async () => {
  const ids = Array.from(document.querySelectorAll('.vdup')).filter(c => c.checked).map(c => c.dataset.id);
  if (!ids.length) return toast('محددتش أي زيارة', 'err');
  const confirmWord = ($('#vdel-confirm') || {}).value || '';
  if (confirmWord.trim() !== 'مسح') return toast('اكتب كلمة "مسح" للتأكيد', 'err');
  if (!confirm('هيتمسح ' + ids.length + ' زيارة نهائيًا. متأكد؟')) return;
  closeModal();
  toast('⏳ بياخد نسخة احتياطية وبيمسح...');
  try {
    const r = await api('fixVisitIssues', { deleteIds: ids, confirm: 'مسح' });
    toast(r.message, 'ok');
    if (S.vrep) A.loadVisitsReport();
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.loadVisitsReport = async () => {
  const payload = {
    from: ($('#rp-from') || {}).value || '', to: ($('#rp-to') || {}).value || '',
    rep_id: ($('#rp-rep') || {}).value || '', region_id: ($('#rp-region') || {}).value || '',
    status: ($('#rp-status') || {}).value || '', outcome: ($('#rp-outcome') || {}).value || '',
    q: ($('#rp-q') || {}).value || '', includeArchive: ($('#rp-arch') || {}).checked || false
  };
  S.vrepRep = payload.rep_id; S.vrepRegion = payload.region_id;
  S.vrepStatus = payload.status; S.vrepOutcome = payload.outcome;
  S.vrepQ = payload.q; S.vrepArch = payload.includeArchive;
  toast('⏳ بجهز التقرير...');
  try { S.vrep = await api('visitsReport', payload); render(); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.quickVrep = (kind) => {
  const t = todayISO();
  const d = new Date();
  if (kind === 'week') d.setDate(d.getDate() - 6);
  const from = kind === 'today' ? t : kind === 'week' ? todayISO(d) : t.slice(0, 8) + '01';
  $('#rp-from').value = from;
  $('#rp-to').value = t;
  A.loadVisitsReport();
};
A.exportVisitsReport = () => {
  const r = S.vrep;
  if (!r) return;
  const rows = (r.rows || []).map(v => ({
    'التاريخ': v.date, 'وصول': v.checkin, 'انصراف': v.checkout, 'المدة (دقيقة)': v.duration,
    'المندوب': v.rep_name, 'العميل': v.customer_name, 'المنطقة': v.region,
    'الحالة': v.status, 'نوع الزيارة': v.visit_type, 'النتيجة': v.outcome,
    'التقرير': v.report, 'الخطوة الجاية': v.next_action, 'تاريخ الخطوة الجاية': v.next_action_date,
    'المسافة من العميل (م)': v.distance_m === null ? '' : v.distance_m,
    'بره النطاق': v.outOfRange ? 'نعم' : 'لأ',
    'إحداثيات الزيارة': v.lat ? v.lat + ',' + v.lng : '',
    'حدد لوكيشن العميل في الزيارة دي': v.locationAdded ? 'نعم' : 'لأ',
    'العميل عنده لوكيشن': v.custHasLocation ? 'نعم' : 'لأ',
    'مصدر لوكيشن العميل': v.custLocationSource,
    'اتحدد بواسطة': v.custLocationSetBy, 'اتحدد في': v.custLocationSetAt,
    'عدد الصور': v.photos
  }));
  downloadCsv('تقرير_الزيارات_' + (r.from || 'من_البداية') + '_' + (r.to || 'للنهارده'), rows);
};

function downloadCsv(filename, rows) {
  if (!rows.length) return toast('مفيش بيانات للتصدير', 'err');
  const heads = Object.keys(rows[0]).filter(k => k !== '_row');
  // منع تنفيذ المعادلات لما الملف يتفتح في Excel
  const safe = v => {
    const s = String(v == null ? '' : v).replace(/"/g, '""').replace(/\n/g, ' ');
    return /^[=+@\t\r]/.test(s) ? "'" + s : s;
  };
  const csv = '﻿' + heads.join(',') + '\n' + rows.map(r =>
    heads.map(h => '"' + safe(r[h]) + '"').join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename + '.csv';
  a.click();
}
A.exportCsv = (key) => downloadCsv('تقرير_' + key, (S.data[key] || []).slice());

// ----- الإعدادات -----
function adSettings() {
  const s = S.data.allSettings || {};
  return `
    <div class="card">
      <h3>🔑 الربط مع قيود</h3>
      <label>API Key</label>
      <input id="s-qoyod" value="" style="direction:ltr" autocomplete="off"
        placeholder="${s.QOYOD_API_KEY ? 'متسجل حاليًا: ' + esc(s.QOYOD_API_KEY) : 'الصق مفتاح قيود هنا'}">
      <p class="muted">سيبه فاضي عشان المفتاح المتسجل ميتغيرش. اكتب فيه بس لو عايز تغيّره.</p>
      <button class="btn sm ghost" onclick="A.testQoyod()">🔌 اختبر الاتصال بقيود</button>
      <div class="flex mt">
        <button class="btn green" onclick="A.saveSettings()">حفظ الإعدادات ✔</button>
        <button class="btn ghost" onclick="A.syncNow()">🔄 مزامنة دلوقتي</button>
      </div>
      <div class="stat-line mt"><span>حالة آخر مزامنة</span><b id="sync-status">${esc(s.SYNC_STATUS || 'لسه متعملتش')}</b></div>
      <button class="btn amber full mt" onclick="A.diagnose()">🔍 فحص البيانات — ليه الأرقام مش ظاهرة؟</button>
      <button class="btn full mt" onclick="A.auditStatements()">🧪 فحص سلامة كشوف الحساب</button>
      <label class="mt"><input type="checkbox" id="s-sync-del" ${String(s.SYNC_DELETE_MISSING || 'TRUE').toUpperCase() !== 'FALSE' ? 'checked' : ''} style="width:auto"> المستند اللي يتمسح من قيود يتمسح من عندنا كمان</label>
      <p class="muted mt">المزامنة بتشتغل لوحدها كل ساعة: فواتير + مرتجعات + تحصيلات، وبتحدث أرصدة العملاء وأولوياتهم.</p>
    </div>
    <div class="card">
      <h3>🛒 الطلبات والتحصيلات</h3>
      <div class="grid2">
        <label><input type="checkbox" id="s-order-on" ${String(s.ORDER_ENABLED || 'TRUE').toUpperCase() !== 'FALSE' ? 'checked' : ''} style="width:auto"> السماح للمناديب بأخذ طلبات</label>
        <label><input type="checkbox" id="s-collect-on" ${String(s.COLLECT_ENABLED || 'TRUE').toUpperCase() !== 'FALSE' ? 'checked' : ''} style="width:auto"> السماح بتسجيل تحصيلات</label>
      </div>
      <label><input type="checkbox" id="s-autopush" ${String(s.AUTO_PUSH || 'FALSE').toUpperCase() === 'TRUE' ? 'checked' : ''} style="width:auto"> إرسال تلقائي لقيود من غير مراجعتك</label>
      <div class="grid2">
        <div><label>مسار عروض الأسعار</label><input id="s-quote-path" value="${esc(s.QOYOD_QUOTE_PATH || '/estimates')}" style="direction:ltr"></div>
        <div><label>مسار سندات القبض</label><input id="s-receipt-path" value="${esc(s.QOYOD_RECEIPT_PATH || '/receipts')}" style="direction:ltr"></div>
      </div>
      <div><label>مسار الأصناف</label><input id="s-products-path" value="${esc(s.QOYOD_PRODUCTS_PATH || '/products')}" style="direction:ltr"></div>
      <div class="card" style="background:var(--blue-soft)">
        <b>الربط مع حسابات قيود</b>
        <p class="muted">قيود بيطلب المخزن في عرض السعر، وحساب لكل طريقة تحصيل في سند القبض.</p>
        <button class="btn sm" onclick="A.qoyodLists()">🔄 جيب المخازن والحسابات من قيود</button>
        <div class="mt"><label>المخزن (لعروض الأسعار)</label>
          <select id="s-inventory"><option value="${esc(s.QOYOD_INVENTORY_ID || '')}">${esc(s.QOYOD_INVENTORY_ID || '— اضغط الزرار فوق —')}</option></select></div>
        <label class="mt">طرق التحصيل (افصل بينهم بفاصلة)</label>
        <input id="s-pay-methods" value="${esc(s.PAY_METHODS || 'كاش,مدى,شيك,تحويل')}">
        <div class="section-title" style="margin-bottom:4px"><span>حساب كل طريقة</span></div>
        <div id="method-accounts">${methodAccountsHtml(s)}</div>
        <p class="muted mt">✅ علّم على الطرق اللي بتدخل <b>عهدة المندوب</b> (الكاش عادةً). ومدى الأفضل يروح لحساب وسيط
        "مدى تحت التحصيل" وتسوّي منه للبنك آخر الشهر — عشان مطابقة البنك تبقى سهلة.</p>
      </div>
      <div class="card" style="background:var(--amber-soft)">
        <b>🏦 البنوك والحوالات</b>
        <p class="muted">الطرق دي مبترفعش لقيود غير بعد ما تطابقها بكشف البنك.</p>
        <label>طرق تحتاج تأكيد البنك</label>
        <input id="s-bank-methods" value="${esc(s.BANK_METHODS || 'تحويل')}">
        <div class="grid2">
          <div><label>فرق الأيام المسموح</label><input id="s-bank-days" type="number" min="0" value="${esc(s.BANK_MATCH_DAYS || 3)}"></div>
          <div><label>فرق المبلغ المسموح</label><input id="s-bank-tol" type="number" min="0" value="${esc(s.BANK_MATCH_TOLERANCE || 0)}"></div>
        </div>
        <div class="section-title" style="margin-bottom:4px"><span>بنوكك</span>
          <button class="btn sm ghost" onclick="A.addBank()">➕ ضيف بنك</button></div>
        <div id="banks-box">${banksHtml(s)}</div>
        <button class="btn green mt" onclick="A.saveBanks()">حفظ البنوك ✔</button>
      </div>
      <div><label>صلاحية عرض السعر (يوم)</label><input id="s-quote-days" type="number" min="1" value="${esc(s.QUOTE_VALID_DAYS || 15)}"></div>
      <div><label>نسبة الضريبة %</label><input id="s-vat" type="number" value="${esc(s.VAT_PERCENT || 15)}"></div>
      <div class="grid2">
        <div><label>حد ائتمان افتراضي (0 = مفيش)</label><input id="s-credit-default" type="number" value="${esc(s.CREDIT_LIMIT_DEFAULT || 0)}"></div>
        <div><label>أقصى عدد صور للزيارة</label><input id="s-max-photos" type="number" value="${esc(s.MAX_VISIT_PHOTOS || 3)}"></div>
      </div>
      <label><input type="checkbox" id="s-credit-block" ${String(s.CREDIT_BLOCK || 'FALSE').toUpperCase() === 'TRUE' ? 'checked' : ''} style="width:auto"> امنع الطلب لو تعدى حد الائتمان (بدل التحذير بس)</label>
      <label><input type="checkbox" id="s-credit-overdue" ${String(s.CREDIT_BLOCK_OVERDUE || 'FALSE').toUpperCase() === 'TRUE' ? 'checked' : ''} style="width:auto"> امنع الطلب لو العميل عليه متأخرات</label>
      <div class="flex mt">
        <button class="btn ghost" onclick="A.qoyodProbe()">🔬 افحص مسارات قيود</button>
        <button class="btn ghost" onclick="A.syncProductsNow()">⬇️ اسحب الأصناف من قيود</button>
      </div>
      <p class="muted mt">الطلبات بتترسل كـ <b>عروض أسعار</b> مش فواتير. لو الإرسال فشل، افحص المسارات وظبطها من هنا.</p>
    </div>
    <div class="card">
      <h3>📲 بوت تليجرام</h3>
      <label>Bot Token (من BotFather)</label><input id="s-tg" value="${esc(s.TELEGRAM_BOT_TOKEN || '')}" style="direction:ltr">
      <div class="flex mt">
        <button class="btn ghost" onclick="A.testTg()">🔔 رسالة تجريبية للمتصلين</button>
      </div>
      <p class="muted mt">كل مندوب يبعت للبوت: <b style="direction:ltr">/start اسم_الدخول_بتاعه</b> — وهيوصله خطة يومه كل صبح 7:00.</p>
    </div>
    <div class="card">
      <h3>⏱️ ربط نظام الحضور والإجازات</h3>
      <label>رابط بوابة الحضور</label><input id="s-hr-url" value="${esc(s.HR_PORTAL_URL || '')}" style="direction:ltr"
        placeholder="https://script.google.com/macros/s/.../exec">
      <label>مفتاح الربط (من شيت الحضور: قايمة "ربط الـ CRM")</label><input id="s-hr-key" value="${esc(s.HR_LINK_SECRET || '')}" style="direction:ltr">
      <p class="muted mt">بعد الحفظ بيظهر زرار "الحضور والإجازات" لكل المستخدمين، ويفتح البوابة وهو داخل على طول.
        الموارد البشرية بتكتب رقم كل مستخدم في ملف الموظف (خانة "رقم المستخدم في الـ CRM"). رقمك إنت: <b style="direction:ltr">${esc(S.user.id || '')}</b></p>
      ${s.HR_PORTAL_URL && s.HR_LINK_SECRET ? '<div class="flex mt"><button class="btn ghost" onclick="A.adOpenHr()">افتح بوابة الحضور ↗</button></div>' : ''}
    </div>
    <div class="card">
      <h3>👤 حسابي</h3>
      <div class="stat-line"><span>الاسم</span><b>${esc(S.user.name)}</b></div>
      <div class="stat-line"><span>اسم الدخول</span><b style="direction:ltr">${esc(S.user.username || '')}</b></div>
      <div class="flex mt">
        <button class="btn ghost" onclick="A.userForm('${S.user.id}')">🔑 تغيير الرقم السري</button>
        <button class="btn red" onclick="A.logout()">🚪 تسجيل خروج</button>
      </div>
    </div>
    ${viewDiag()}
    <div class="card">
      <h3>🏢 هوية الشركة</h3>
      <div class="grid2">
        <div><label>اسم الشركة</label><input id="s-company" value="${esc(s.COMPANY_NAME || '')}"></div>
        <div><label>العملة</label>
          <select id="s-currency">
            ${['ر.س', 'ريال', 'ج.م', 'د.إ', 'د.ك', 'ر.ع', 'د.ب', 'ر.ق', 'USD'].map(x =>
              `<option ${String(s.CURRENCY || 'ر.س') === x ? 'selected' : ''}>${x}</option>`).join('')}
          </select></div>
      </div>
      <label>لوجو الشركة</label>
      <div class="logo-box">
        <div id="logo-preview">${logoSrc() ? '<img src="' + logoSrc() + '" alt="">' : '<span class="muted">مفيش لوجو مرفوع</span>'}</div>
        <div>
          <input type="file" id="s-logo-file" accept="image/*" onchange="A.logoPick(this)" style="display:none">
          <button class="btn sm ghost" onclick="document.getElementById('s-logo-file').click()">📤 اختار صورة اللوجو</button>
          ${logoSrc() ? '<button class="btn sm red" onclick="A.logoRemove()">حذف اللوجو</button>' : ''}
          <p class="muted" style="margin-top:6px">الصورة بتتصغّر تلقائيًا. هتظهر في شاشة الدخول وفوق في التطبيق وفي كشوف الحساب وعلى سندات القبض.</p>
        </div>
      </div>
      <div class="flex mt">
        <button class="btn ghost sm" onclick="A.previewReceipt()">👁 شوف شكل سند القبض</button>
      </div>
      <div class="card mt">
        <b>📲 رسايل تليجرام للمديرين</b>
        <p class="muted">اللي بيوصل للأدمن المتصلين بالبوت.</p>
        <label><input type="checkbox" id="s-tg-report" ${String(s.TG_NOTIFY_ON_REPORT || 'TRUE').toUpperCase() !== 'FALSE' ? 'checked' : ''} style="width:auto">
          إشعار فوري أول ما المندوب يكتب تقرير زيارة</label>
        <p class="muted">الرسايل اليومية بتتبعت لوحدها: تقارير المناديب 7 مساءً،
        تقرير اليوم وملخص الشهر 8 مساءً.</p>
      </div>

      <div class="card mt" style="background:var(--amber-soft)">
        <b>📐 أوزان تقييم المناطق</b>
        <p class="muted">بتتحكم في التقييم اللي بيطلع في تقرير أداء المناطق. المجموع بيتظبط تلقائي.</p>
        <div class="grid2">
          <div><label>وزن نسبة التحصيل</label><input id="s-w-coll" type="text" inputmode="numeric" value="${esc(s.SCORE_W_COLLECTION || '35')}"></div>
          <div><label>وزن المرتجعات</label><input id="s-w-ret" type="text" inputmode="numeric" value="${esc(s.SCORE_W_RETURNS || '20')}"></div>
        </div>
        <div class="grid2">
          <div><label>وزن الخصم</label><input id="s-w-disc" type="text" inputmode="numeric" value="${esc(s.SCORE_W_DISCOUNT || '15')}"></div>
          <div><label>وزن التغطية</label><input id="s-w-cov" type="text" inputmode="numeric" value="${esc(s.SCORE_W_COVERAGE || '15')}"></div>
        </div>
        <div class="grid2">
          <div><label>وزن صحة المتأخرات</label><input id="s-w-over" type="text" inputmode="numeric" value="${esc(s.SCORE_W_OVERDUE || '15')}"></div>
          <div><label>وزن نسبة العملاء اللي اشتروا</label><input id="s-w-act" type="text" inputmode="numeric" value="${esc(s.SCORE_W_ACTIVATION || '10')}"></div>
        </div>
        <div class="section-title" style="margin-bottom:4px"><span>أوزان النمو (بتشتغل لما تعلّم على المقارنة في التقرير)</span></div>
        <div class="grid2">
          <div><label>وزن النمو عن الفترة السابقة</label><input id="s-w-gp" type="text" inputmode="numeric" value="${esc(s.SCORE_W_GROWTH_PREV || '12')}"></div>
          <div><label>وزن النمو عن سنة</label><input id="s-w-g1" type="text" inputmode="numeric" value="${esc(s.SCORE_W_GROWTH_Y1 || '8')}"></div>
        </div>
        <div><label>وزن النمو عن سنتين</label><input id="s-w-g2" type="text" inputmode="numeric" value="${esc(s.SCORE_W_GROWTH_Y2 || '5')}"></div>
        <div class="section-title" style="margin-bottom:4px"><span>الحدود الحمرا (النسبة اللي عندها العنصر ياخد صفر)</span></div>
        <div class="grid2">
          <div><label>نسبة المرتجعات %</label><input id="s-t-ret" type="text" inputmode="numeric" value="${esc(s.TARGET_RETURN_RATE || '5')}"></div>
          <div><label>نسبة الخصم %</label><input id="s-t-disc" type="text" inputmode="numeric" value="${esc(s.TARGET_DISCOUNT_RATE || '10')}"></div>
        </div>
        <div><label>نسبة المتأخرات %</label><input id="s-t-over" type="text" inputmode="numeric" value="${esc(s.TARGET_OVERDUE_RATE || '20')}"></div>
        <div class="section-title" style="margin-bottom:4px"><span>النمو المستهدف (الوصول ليه = الدرجة كاملة)</span></div>
        <div class="grid2">
          <div><label>نمو عن الفترة السابقة %</label><input id="s-t-gp" type="text" inputmode="numeric" value="${esc(s.TARGET_GROWTH_PREV || '5')}"></div>
          <div><label>نمو سنوي %</label><input id="s-t-gy" type="text" inputmode="numeric" value="${esc(s.TARGET_GROWTH_YEAR || '15')}"></div>
        </div>
        <p class="muted">الثبات بياخد نص الدرجة، والنزول بنفس قدر الهدف بياخد صفر.
        هدف السنتين بيتحسب لوحده من السنوي (مركّب، مش الضعف).</p>
      </div>
      <div class="card mt" style="background:var(--blue-soft)">
        <b>🔢 ترقيم المستندات المرسلة لقيود</b>
        <p class="muted">كل مستند بيتبعت لقيود بياخد رقم متسلسل بيوضح إنه اتعمل من الـ CRM —
        عشان تفرقه عن اللي اتعمل من قيود نفسه. مثال: <b style="direction:ltr">CRM-PYT1005</b></p>
        <div class="grid2">
          <div><label>البادئة</label><input id="s-seq-prefix" value="${esc(s.SEQ_PREFIX === undefined ? 'CRM-' : s.SEQ_PREFIX)}" style="direction:ltr"></div>
          <div><label>عدد خانات الرقم</label><input id="s-seq-pad" type="text" inputmode="numeric" value="${esc(s.SEQ_PAD || '4')}"></div>
        </div>
        <div class="grid2">
          <div><label>كود عروض الأسعار</label><input id="s-seq-qte" value="${esc(s.SEQ_CODE_QUOTE || 'QTE')}" style="direction:ltr"></div>
          <div><label>كود سندات القبض</label><input id="s-seq-pyt" value="${esc(s.SEQ_CODE_RECEIPT || 'PYT')}" style="direction:ltr"></div>
        </div>
        <div class="grid2">
          <div><label>كود قيود المصروفات</label><input id="s-seq-exp" value="${esc(s.SEQ_CODE_EXPENSE || 'EXP')}" style="direction:ltr"></div>
          <div><label>أول رقم في التسلسل</label><input id="s-seq-start" type="text" inputmode="numeric" value="${esc(s.SEQ_START || '1001')}"></div>
        </div>
        <div class="section-title" style="margin-bottom:4px"><span>الرقم الجاي في كل تسلسل</span></div>
        <div class="grid2">
          <div><label>عروض الأسعار</label><input id="s-seq-next-qte" type="text" inputmode="numeric" value="${esc(s.SEQ_NEXT_QTE || s.SEQ_START || '1001')}"></div>
          <div><label>سندات القبض</label><input id="s-seq-next-pyt" type="text" inputmode="numeric" value="${esc(s.SEQ_NEXT_PYT || s.SEQ_START || '1001')}"></div>
        </div>
        <div><label>قيود المصروفات</label><input id="s-seq-next-exp" type="text" inputmode="numeric" value="${esc(s.SEQ_NEXT_EXP || s.SEQ_START || '1001')}"></div>
        <p class="muted mt">⚠️ متغيّرش الأرقام الجاية دي غير لو انت عارف بتعمل إيه — لو رجّعتها لورا هيتكرر رقم على مستندين.</p>
      </div>
      <p class="muted">السند ده اللي العميل هيوقّع عليه وهيتحفظ بالصورة — شوفه قبل ما تسلّم النظام للمناديب.</p>
    </div>
    <div class="card">
      <h3>📍 تتبع خطوط السير</h3>
      <label><input type="checkbox" id="s-track" ${String(s.TRACK_ENABLED || 'TRUE').toUpperCase() !== 'FALSE' ? 'checked' : ''} style="width:auto"> تفعيل تتبع خط سير المناديب</label>
      <p class="muted">التتبع إلزامي للمناديب — مفيش عندهم أي زرار لإيقافه، وبيتقفل من هنا بس.</p>
      <div class="grid2">
        <div><label>أقل فاصل بين نقطتين (دقيقة)</label><input id="s-track-min" type="number" value="${esc(s.TRACK_MIN_MINUTES || 3)}"></div>
        <div><label>أقل مسافة تحرك (متر)</label><input id="s-track-m" type="number" value="${esc(s.TRACK_MIN_METERS || 120)}"></div>
      </div>
      <div><label>مدة الاحتفاظ بنقاط التتبع (يوم)</label><input id="s-track-keep" type="number" value="${esc(s.TRACK_KEEP_DAYS || 45)}"></div>
      <p class="muted mt">التتبع بيشتغل على موبايل المندوب والتطبيق مفتوح. النقاط الأقدم من المدة دي بتتمسح تلقائيًا عشان الشيت ميكبرش.</p>
    </div>
    <div class="card">
      <h3>⚙️ قواعد الشغل</h3>
      <div class="grid2">
        <div><label>نطاق تأكيد الوصول (متر)</label><input id="s-geo" type="number" value="${esc(s.GEOFENCE_METERS || 150)}"></div>
        <div><label>العميل يحتاج زيارة بعد (يوم)</label><input id="s-gap" type="number" value="${esc(s.VISIT_GAP_DAYS || 14)}"></div>
      </div>
      <div class="grid2">
        <div><label>أقل متأخر يطلع له تنبيه (${esc(cur())})</label><input id="s-overdue" type="number" value="${esc(s.OVERDUE_ALERT_MIN || 500)}"></div>
        <div class="grid2">
          <div><label>متأخر "كبير" يستاهل زيارة فورية (${esc(cur())})</label><input id="s-prio-big" type="number" value="${esc(s.PRIO_BIG_OVERDUE || 5000)}"></div>
          <div><label>العميل يعتبر "وقف شرا" بعد كام يوم</label><input id="s-prio-churn" type="number" value="${esc(s.PRIO_CHURN_DAYS || 45)}"></div>
        </div>
        <p class="muted">الرقمين دول بيتحكموا في أولوية زيارة العملاء عند المندوب.</p>
        <div><label>مدة الاستحقاق الافتراضية (يوم)</label><input id="s-terms" type="number" value="${esc(s.PAYMENT_TERMS_DAYS || 30)}"></div>
      </div>
      <p class="muted">الفاتورة بتعتبر متأخرة بعد المدة دي من تاريخ إصدارها. دي المدة الافتراضية — تقدر تحدد مدة مختلفة لكل عميل من صفحة العملاء.</p>
    </div>
    <div class="card">
      <h3>💾 النسخ الاحتياطي</h3>
      <div class="stat-line"><span>آخر نسخة</span><b>${esc(s.LAST_BACKUP || 'لسه متعملتش')}</b></div>
      <div><label>عدد النسخ المحتفظ بيها</label><input id="s-backup-keep" type="number" min="3" value="${esc(s.BACKUP_KEEP || 30)}"></div>
      <div class="flex mt">
        <button class="btn green" onclick="A.backupNow()">💾 خد نسخة دلوقتي</button>
        <button class="btn ghost" onclick="A.backupList()">📂 النسخ المحفوظة</button>
      </div>
      <p class="muted mt">بتتاخد نسخة كاملة كل يوم 2 فجرًا في فولدر على درايف بتاعك اسمه "CRM Rawafed — نسخ احتياطية".</p>
    </div>
    <div class="card">
      <h3>🩺 صحة النظام</h3>
      <div id="health-box" class="muted">اضغط للفحص — بيراجع المزامنة والنسخ الاحتياطي ونشاط المناديب والبيانات الناقصة.</div>
      <button class="btn amber mt" onclick="A.runHealth()">🩺 افحص النظام دلوقتي</button>
      <p class="muted mt">الفحص بيتعمل تلقائي كل يوم 9 مساءً، وأي مشكلة بتوصلك على تليجرام.</p>
    </div>
    <div class="card">
      <h3>🗄️ الأرشفة وأحجام البيانات</h3>
      <div class="stat-line"><span>آخر أرشفة</span><b>${esc(s.LAST_ARCHIVE || 'لسه متعملتش')}</b></div>
      <div><label>أرشفة البيانات الأقدم من (يوم)</label><input id="s-archive-days" type="number" min="60" value="${esc(s.ARCHIVE_AFTER_DAYS || 365)}"></div>
      <div class="flex mt">
        <button class="btn amber" onclick="A.archiveNow()">🗄️ أرشف دلوقتي</button>
        <button class="btn ghost" onclick="A.dataSizes()">📊 أحجام الجداول</button>
      </div>
      <p class="muted mt">البيانات القديمة بتتنقل لجداول أرشيف في نفس الملف (مش بتتمسح) عشان النظام يفضل سريع. بتشتغل تلقائي أول كل شهر.</p>
    </div>
    <div class="card" style="border-right:4px solid var(--red)">
      <h3>🧹 تنضيف بيانات التجربة</h3>
      <p class="muted">قبل التشغيل الميداني: بيمسح الزيارات والطلبات والتحصيلات والتتبع،
      وبيسيب المستخدمين والمناطق والعملاء والأصناف والإعدادات زي ما هي. بياخد نسخة احتياطية إجباري الأول.</p>
      <button class="btn red mt" onclick="A.resetForm()">🧹 تنضيف بيانات التجربة</button>
    </div>
    <div class="card">
      <h3>📋 سجل النظام</h3>
      ${(S.data.log || []).slice().reverse().slice(0, 10).map(l =>
        `<div class="stat-line"><span class="muted">${esc(l.time)}</span><span>${esc(l.message)}</span></div>`).join('') || '<p class="muted">فاضي</p>'}
    </div>`;
}
A.saveSettings = async () => {
  const data = {
    QOYOD_API_KEY: $('#s-qoyod').value.trim(), TELEGRAM_BOT_TOKEN: $('#s-tg').value.trim(),
    HR_PORTAL_URL: $('#s-hr-url').value.trim(), HR_LINK_SECRET: $('#s-hr-key').value.trim(),
    GEOFENCE_METERS: $('#s-geo').value, VISIT_GAP_DAYS: $('#s-gap').value,
    OVERDUE_ALERT_MIN: $('#s-overdue').value, COMPANY_NAME: $('#s-company').value.trim(),
    PRIO_BIG_OVERDUE: normDigits($('#s-prio-big').value) || '5000',
    PRIO_CHURN_DAYS: normDigits($('#s-prio-churn').value) || '45',
    CURRENCY: $('#s-currency').value, PAYMENT_TERMS_DAYS: $('#s-terms').value,
    TRACK_ENABLED: $('#s-track').checked ? 'TRUE' : 'FALSE',
    TRACK_MIN_MINUTES: $('#s-track-min').value, TRACK_MIN_METERS: $('#s-track-m').value,
    TRACK_KEEP_DAYS: $('#s-track-keep').value, BACKUP_KEEP: $('#s-backup-keep').value,
    ARCHIVE_AFTER_DAYS: $('#s-archive-days').value,
    ORDER_ENABLED: $('#s-order-on').checked ? 'TRUE' : 'FALSE',
    COLLECT_ENABLED: $('#s-collect-on').checked ? 'TRUE' : 'FALSE',
    AUTO_PUSH: $('#s-autopush').checked ? 'TRUE' : 'FALSE',
    QOYOD_QUOTE_PATH: $('#s-quote-path').value.trim(),
    QOYOD_RECEIPT_PATH: $('#s-receipt-path').value.trim(),
    QOYOD_PRODUCTS_PATH: $('#s-products-path').value.trim(),
    QOYOD_INVENTORY_ID: $('#s-inventory').value.trim(),
    PAY_METHODS: $('#s-pay-methods').value.trim(),
    METHOD_ACCOUNTS: JSON.stringify((() => {
      const map = {};
      document.querySelectorAll('.method-acc').forEach(el => {
        if (el.value) map[el.dataset.method] = el.value;
      });
      return map;
    })()),
    CUSTODY_METHODS: Array.from(document.querySelectorAll('.method-custody'))
      .filter(el => el.checked).map(el => el.dataset.method).join(','),
    QUOTE_VALID_DAYS: $('#s-quote-days').value,
    VAT_PERCENT: $('#s-vat').value,
    BANK_METHODS: $('#s-bank-methods').value.trim(),
    BANK_MATCH_DAYS: $('#s-bank-days').value,
    BANK_MATCH_TOLERANCE: $('#s-bank-tol').value,
    CREDIT_LIMIT_DEFAULT: $('#s-credit-default').value,
    CREDIT_BLOCK: $('#s-credit-block').checked ? 'TRUE' : 'FALSE',
    CREDIT_BLOCK_OVERDUE: $('#s-credit-overdue').checked ? 'TRUE' : 'FALSE',
    MAX_VISIT_PHOTOS: $('#s-max-photos').value,
    SYNC_DELETE_MISSING: $('#s-sync-del').checked ? 'TRUE' : 'FALSE',
    TG_NOTIFY_ON_REPORT: $('#s-tg-report').checked ? 'TRUE' : 'FALSE',
    SEQ_PREFIX: $('#s-seq-prefix').value,
    SEQ_PAD: normDigits($('#s-seq-pad').value) || '4',
    SEQ_CODE_QUOTE: $('#s-seq-qte').value.trim() || 'QTE',
    SEQ_CODE_RECEIPT: $('#s-seq-pyt').value.trim() || 'PYT',
    SEQ_CODE_EXPENSE: $('#s-seq-exp').value.trim() || 'EXP',
    SEQ_START: normDigits($('#s-seq-start').value) || '1001',
    SEQ_NEXT_QTE: normDigits($('#s-seq-next-qte').value) || '1001',
    SEQ_NEXT_PYT: normDigits($('#s-seq-next-pyt').value) || '1001',
    SEQ_NEXT_EXP: normDigits($('#s-seq-next-exp').value) || '1001',
    SCORE_W_COLLECTION: normDigits($('#s-w-coll').value) || '35',
    SCORE_W_RETURNS: normDigits($('#s-w-ret').value) || '20',
    SCORE_W_DISCOUNT: normDigits($('#s-w-disc').value) || '15',
    SCORE_W_COVERAGE: normDigits($('#s-w-cov').value) || '15',
    SCORE_W_OVERDUE: normDigits($('#s-w-over').value) || '15',
    TARGET_RETURN_RATE: normDigits($('#s-t-ret').value) || '5',
    TARGET_DISCOUNT_RATE: normDigits($('#s-t-disc').value) || '10',
    TARGET_OVERDUE_RATE: normDigits($('#s-t-over').value) || '20',
    SCORE_W_ACTIVATION: normDigits($('#s-w-act').value) || '10',
    SCORE_W_GROWTH_PREV: normDigits($('#s-w-gp').value) || '12',
    SCORE_W_GROWTH_Y1: normDigits($('#s-w-g1').value) || '8',
    SCORE_W_GROWTH_Y2: normDigits($('#s-w-g2').value) || '5',
    TARGET_GROWTH_PREV: normDigits($('#s-t-gp').value) || '5',
    TARGET_GROWTH_YEAR: normDigits($('#s-t-gy').value) || '15'
  };
  if (A._newLogo !== undefined) data.COMPANY_LOGO = A._newLogo;
  try {
    await api('saveSettings', { data });
    // اللوجو الجديد يتخزن محليًا على طول من غير ما نجيبه تاني من السيرفر
    if (A._newLogo !== undefined) {
      if (A._newLogo) localStorage.setItem('crm_logo', A._newLogo);
      else localStorage.removeItem('crm_logo');
      localStorage.removeItem('crm_logo_hash');   // يتظبط لوحده مع أول تحديث
      A._newLogo = undefined;
    }
    toast('✅ الإعدادات اتحفظت', 'ok');
    refresh(true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

/** بيصغّر صورة اللوجو في المتصفح قبل الحفظ عشان تفضل خفيفة */
A.logoPick = (input) => {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const MAX = 220;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      let out = canvas.toDataURL('image/png');
      if (out.length > 44000) { // كبيرة؟ نحولها JPEG على خلفية بيضا
        const c2 = document.createElement('canvas');
        c2.width = w; c2.height = h;
        const ctx = c2.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        out = c2.toDataURL('image/jpeg', 0.85);
      }
      if (out.length > 46000) return toast('الصورة كبيرة أوي — جرب صورة أبسط', 'err');
      A._newLogo = out;
      document.getElementById('logo-preview').innerHTML = '<img src="' + out + '" alt="">';
      toast('✅ اللوجو جاهز — اضغط "حفظ الإعدادات" عشان يتسجل', 'ok');
    };
    img.onerror = () => toast('مقدرتش أقرا الصورة دي', 'err');
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};
A.logoRemove = () => {
  A._newLogo = '';
  document.getElementById('logo-preview').innerHTML = '<span class="muted">اتحذف — اضغط حفظ الإعدادات</span>';
};
A.syncNow = async () => {
  toast('⏳ ببدأ المزامنة...');
  try {
    const r = await api('runQoyodSync', {});
    toast(r.message, 'ok');
    pollSyncStatus(0);
  } catch (e) { toast(e.msg || 'خطأ في المزامنة', 'err'); }
};
async function pollSyncStatus(n) {
  if (n > 60) return; // نبطل متابعة بعد ~4 دقايق
  try {
    const r = await api('getSyncStatus', {}, { quiet: true });
    const status = r.status || '';
    const el = document.getElementById('sync-status');
    if (el) el.textContent = status;
    if (S.data && S.data.allSettings) S.data.allSettings.SYNC_STATUS = status;
    if (status.includes('✅')) { toast('✅ المزامنة خلصت بنجاح', 'ok'); refresh(true); return; }
    if (status.includes('❌') || status.includes('⚠️')) { toast(status, 'err'); refresh(true); return; }
  } catch (e) { /* نكمل محاولة */ }
  setTimeout(() => pollSyncStatus(n + 1), 4000);
}
// ----- فحص مسارات قيود وسحب الأصناف -----
A.qoyodProbe = async () => {
  toast('⏳ بفحص حسابك في قيود...');
  try {
    const r = await api('qoyodProbe', {});
    openModal(`
      <h2>🔬 فحص مسارات قيود</h2>
      <p class="modal-sub">دي المسارات اللي ردّت من حسابك، وأسامي الحقول الحقيقية اللي بيرجعها.</p>
      ${r.results.map(x => `
        <div class="card" style="border-right:4px solid ${x.ok ? 'var(--green)' : 'var(--red)'}">
          <b>${esc(x.label)}</b> — <span style="direction:ltr;display:inline-block">${esc(x.path)}</span>
          ${x.ok ? `<div class="stat-line"><span>عدد السجلات في العينة</span><b>${x.count}</b></div>
            <div class="muted mt"><b>الحقول:</b> ${esc(x.fields)}</div>
            ${x.sample ? '<div class="muted mt" style="direction:ltr;font-size:11px;word-break:break-all">' + esc(x.sample) + '</div>' : ''}`
          : `<div style="color:var(--red)">${esc(x.error)}</div>`}
        </div>`).join('')}
      <div class="card"><b>ازاي أستفيد؟</b>
        <p class="muted">لو مسار ظهر بعلامة حمرا، غيّره من خانة الإعدادات للمسار الصح. ولو الإرسال فشل بسبب اسم حقل،
        انسخ سطر "الحقول" وابعتهولي وأنا أظبط الإرسال عليه.</p></div>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
  } catch (e) { toast(e.msg || 'خطأ في الفحص', 'err'); }
};

/** صفوف البنوك: اسم + حساب قيود */
function banksHtml(s) {
  let banks = [];
  try { banks = JSON.parse(s.BANKS || '[]'); } catch (e) { banks = []; }
  if (!banks.length) banks = [{ id: 'b1', name: '', account: '' }];
  A._banks = banks;
  A._accounts = A._accounts || [];
  return banks.map((b, i) => `
    <div class="method-row">
      <input class="bank-name" data-i="${i}" value="${esc(b.name)}" placeholder="اسم البنك" style="flex:1">
      <select class="bank-acc" data-i="${i}" style="flex:1">
        ${A._accounts.length
          ? '<option value="">— حساب قيود —</option>' + A._accounts.map(a =>
              `<option value="${esc(String(a.id))}" ${String(a.id) === String(b.account) ? 'selected' : ''}>${esc(a.name)}</option>`).join('')
          : `<option value="${esc(String(b.account || ''))}">${esc(b.account ? 'كود ' + b.account : '— اضغط جيب الحسابات —')}</option>`}
      </select>
      <button class="btn sm red" onclick="A.delBank(${i})">✕</button>
    </div>`).join('');
}
A.addBank = () => {
  A._banks = collectBanks();
  A._banks.push({ id: 'b' + (A._banks.length + 1), name: '', account: '' });
  document.getElementById('banks-box').innerHTML =
    banksHtml({ BANKS: JSON.stringify(A._banks) });
};
A.delBank = (i) => {
  A._banks = collectBanks();
  A._banks.splice(i, 1);
  document.getElementById('banks-box').innerHTML =
    banksHtml({ BANKS: JSON.stringify(A._banks.length ? A._banks : [{ id: 'b1', name: '', account: '' }]) });
};
function collectBanks() {
  const names = Array.from(document.querySelectorAll('.bank-name'));
  const accs = Array.from(document.querySelectorAll('.bank-acc'));
  return names.map((el, i) => ({
    id: (A._banks[i] && A._banks[i].id) || ('b' + (i + 1)),
    name: el.value.trim(),
    account: accs[i] ? accs[i].value : ''
  }));
}
A.saveBanks = async () => {
  const banks = collectBanks().filter(b => b.name);
  if (!banks.length) return toast('ضيف بنك واحد على الأقل', 'err');
  const missing = banks.find(b => !b.account);
  if (missing) return toast('حدد حساب قيود لبنك "' + missing.name + '"', 'err');
  try {
    const r = await api('saveBanks', { banks: banks });
    toast(r.message, 'ok');
    S.bank = null;
    refresh(true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

/** صف لكل طريقة دفع: الحساب في قيود + هل تدخل العهدة */
function methodAccountsHtml(s) {
  let map = {};
  try { map = JSON.parse(s.METHOD_ACCOUNTS || '{}'); } catch (e) { map = {}; }
  if (!map['كاش'] && s.QOYOD_CASH_ACCOUNT_ID) map['كاش'] = s.QOYOD_CASH_ACCOUNT_ID;
  const custody = String(s.CUSTODY_METHODS || 'كاش').split(',').map(x => x.trim());
  const methods = String(s.PAY_METHODS || 'كاش').split(',').map(x => x.trim()).filter(Boolean);
  A._accounts = A._accounts || [];
  return methods.map(m => `
    <div class="method-row">
      <span class="method-name">${esc(m)}</span>
      <select class="method-acc" data-method="${esc(m)}">
        ${A._accounts.length
          ? '<option value="">— اختار الحساب —</option>' + A._accounts.map(a =>
              `<option value="${esc(String(a.id))}" ${String(a.id) === String(map[m] || '') ? 'selected' : ''}>${esc(a.name)}</option>`).join('')
          : `<option value="${esc(String(map[m] || ''))}">${esc(map[m] ? 'كود ' + map[m] : '— اضغط جيب الحسابات —')}</option>`}
      </select>
      <label class="method-cust"><input type="checkbox" class="method-custody" data-method="${esc(m)}"
        ${custody.indexOf(m) > -1 ? 'checked' : ''}> عهدة</label>
    </div>`).join('');
}

A.testQoyod = async (useTyped) => {
  const typed = useTyped ? (($('#qy-try') || {}).value || '').trim() : '';
  if (useTyped && !typed) return toast('اكتب المفتاح في الخانة الأول', 'err');
  toast('⏳ بجرب الاتصال بقيود بكذا طريقة...');
  try {
    const r = await api('testQoyod', typed ? { key: typed } : {});
    const c = r.check || {};
    const flag = (cond, bad, good) => cond ? '<span class="badge hot">' + bad + '</span>'
                                           : '<span class="badge cool">' + good + '</span>';
    openModal(`
      <h2>🔌 تشخيص الاتصال بقيود</h2>
      ${r.ok
        ? `<div class="card" style="border-right:4px solid var(--green)"><b>✅ ${esc(r.message)}</b></div>`
        : `<div class="card" style="border-right:4px solid var(--red)">
             <b>❌ الاتصال مش شغال</b><p>${esc(r.error || '')}</p></div>`}

      <div class="section-title"><span>المفتاح المتسجل عندنا</span></div>
      <div class="card">
        <div class="stat-line"><span>عدد الخانات</span><b>${c.trimmedLength}</b></div>
        <div class="stat-line"><span>آخر 4 خانات</span><b style="direction:ltr">${esc(c.tail || '')}</b></div>
        <div class="stat-line"><span>فيه مسافات؟</span>${flag(c.hasSpace, 'أيوه — دي مشكلة', 'لأ')}</div>
        <div class="stat-line"><span>فيه سطر جديد؟</span>${flag(c.hasNewline, 'أيوه — دي مشكلة', 'لأ')}</div>
        <div class="stat-line"><span>فيه علامة اقتباس في الأول؟</span>${flag(c.hasQuote, 'أيوه — دي مشكلة', 'لأ')}</div>
        <div class="stat-line"><span>فيه حروف غريبة؟</span>${flag(c.nonAscii, 'أيوه — دي مشكلة', 'لأ')}</div>
        <div class="stat-line"><span>اتحفظ كرقم؟</span>${flag(c.looksNumeric, 'أيوه — ممكن يكون اتغير', 'لأ')}</div>
      </div>
      <p class="muted">قارن <b>عدد الخانات وآخر 4 خانات</b> باللي شغال عندك في الإكسيل — لو مختلفين، المفتاح المتسجل عندنا مش هو.</p>

      <div class="section-title"><span>رد قيود على كل محاولة</span></div>
      <div class="table-wrap"><table>
        <tr><th>الطريقة</th><th>الكود</th><th>رد قيود</th></tr>
        ${(r.tried || []).map(t => `<tr>
          <td>${esc(t.name)}</td>
          <td>${t.code >= 200 && t.code < 300 ? '<span class="badge cool">' + t.code + '</span>'
               : '<span class="badge hot">' + esc(String(t.code)) + '</span>'}</td>
          <td style="direction:ltr;text-align:left;font-size:11px;max-width:340px">${esc(t.body || '')}</td>
        </tr>`).join('')}
      </table></div>
      ${r.verdict ? '<div class="card" style="border-right:4px solid var(--amber)"><b>الخلاصة</b><p>' + esc(r.verdict) + '</p></div>' : ''}
      ${(c.duplicateSettings && c.duplicateSettings.length)
        ? '<div class="card" style="border-right:4px solid var(--red)"><b>🔴 إعدادات متكررة في الشيت</b><p>' +
          esc(c.duplicateSettings.join('، ')) + ' — امسح الصف الزيادة من تبويب Settings في الشيت.</p></div>' : ''}

      <div class="section-title"><span>جرّب مفتاح من غير ما تحفظه</span></div>
      <div class="card">
        <p class="muted">الصق المفتاح اللي شغال عندك في الإكسيل — هيتجرب دلوقتي بس ومش هيتحفظ في أي مكان.</p>
        <input id="qy-try" style="direction:ltr" autocomplete="off" placeholder="الصق المفتاح هنا للتجربة">
        <button class="btn mt" onclick="A.testQoyod(true)">جرّب المفتاح ده</button>
      </div>
      ${r.usingTyped ? '<p class="muted">النتيجة اللي فوق دي للمفتاح اللي كتبته انت، مش المتسجل.</p>' : ''}
      <p class="muted mt">لو أي سطر رجّع كود أخضر، قولّي أنهي واحد وأنا أعدّل النظام يستخدمه.</p>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, null, true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.qoyodLists = async () => {
  toast('⏳ بجيب المخازن والحسابات...');
  try {
    const r = await api('qoyodLists', {});
    const fill = (id, list, current) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = '<option value="">— اختار —</option>' + list.map(x =>
        `<option value="${esc(String(x.id))}" ${String(x.id) === String(current) ? 'selected' : ''}>${esc(x.name)} (${esc(String(x.id))})</option>`).join('');
    };
    const s = S.data.allSettings || {};
    fill('s-inventory', r.inventories, s.QOYOD_INVENTORY_ID);
    // حسابات طرق الدفع
    A._accounts = r.accounts || [];
    const box = document.getElementById('method-accounts');
    if (box) {
      const live = Object.assign({}, s, { PAY_METHODS: ($('#s-pay-methods') || {}).value || s.PAY_METHODS });
      box.innerHTML = methodAccountsHtml(live);
    }
    const msg = [];
    if (r.inventoriesError) msg.push('المخازن: ' + r.inventoriesError);
    if (r.accountsError) msg.push('الحسابات: ' + r.accountsError);
    toast(msg.length ? msg.join(' | ') : '✅ اختار المخزن وحساب الصندوق واضغط حفظ', msg.length ? 'err' : 'ok');
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.syncProductsNow = async () => {
  toast('⏳ بسحب الأصناف من قيود...');
  try {
    const r = await api('syncProducts', {});
    toast(r.message, 'ok');
    localStorage.removeItem('crm_products_v');   // يتحمّل من جديد على الأجهزة
    refresh(true);
  } catch (e) { toast(e.msg || 'فشل السحب', 'err'); }
};

// ----- تنضيف بيانات التجربة -----
A.resetForm = async () => {
  toast('⏳ بحسب اللي هيتمسح...');
  try {
    const r = await api('resetPreview', {});
    const list = arr => arr.length
      ? arr.map(x => `<div class="stat-line"><span>${esc(x.name)}</span><b>${money(x.rows)} صف</b></div>`).join('')
      : '<div class="muted">مفيش بيانات</div>';
    openModal(`
      <h2>🧹 تنضيف بيانات التجربة</h2>
      <div class="card" style="border-right:4px solid var(--red)">
        <b>⚠️ هيتمسح (الحركات):</b>${list(r.transactional)}
      </div>
      <div class="card" style="border-right:4px solid var(--green)">
        <b>✅ هيفضل زي ما هو:</b>${list(r.master)}
      </div>
      <label>مستوى التنضيف</label>
      <select id="rs-scope">
        <option value="transactions">الحركات بس (زيارات، طلبات، تحصيلات، تتبع، متابعات)</option>
        <option value="synced">+ بيانات قيود المتزامنة (بترجع بأول مزامنة)</option>
        <option value="customers_too">+ تصفير أرصدة العملاء وأعمار الديون</option>
      </select>
      <p class="muted mt">هتتاخد <b>نسخة احتياطية كاملة</b> قبل المسح تلقائيًا. لو النسخة فشلت، المسح بيتلغي.</p>
      <label>اكتب كلمة <b>مسح</b> للتأكيد</label>
      <input id="rs-confirm" placeholder="مسح">
      <div class="modal-actions">
        <button class="btn red" onclick="A.resetRun()">تنفيذ التنضيف</button>
        <button class="btn outline" onclick="A.closeModal()">إلغاء</button>
      </div>`);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.resetRun = async () => {
  const payload = { scope: $('#rs-scope').value, confirm: $('#rs-confirm').value.trim() };
  if (payload.confirm !== 'مسح') return toast('اكتب كلمة "مسح" للتأكيد', 'err');
  closeModal();
  toast('⏳ بياخد نسخة احتياطية وبينضف...');
  try {
    const r = await api('resetTestData', payload);
    alert(r.message + '\n\n' + (r.backup || ''));
    toast('✅ النظام جاهز للتشغيل', 'ok');
    refresh(true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- الأرشفة وأحجام البيانات -----
A.archiveNow = async () => {
  if (!confirm('هينقل البيانات القديمة لجداول أرشيف في نفس الملف. نكمل؟')) return;
  toast('⏳ بيأرشف... ممكن ياخد دقيقة');
  try { const r = await api('archiveNow', {}); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.dataSizes = async () => {
  toast('⏳ بحسب الأحجام...');
  try {
    const r = await api('dataSizes', {});
    const big = r.sizes.filter(x => x.rows > 15000).length;
    openModal(`
      <h2>📊 أحجام الجداول</h2>
      <p class="modal-sub">آخر أرشفة: ${esc(r.lastArchive)}</p>
      ${big ? '<div class="card" style="border-right:4px solid var(--amber)">⚠️ فيه جداول كبيرة — شغّل الأرشفة عشان الأداء يفضل كويس.</div>' : ''}
      <div class="table-wrap"><table>
        <tr><th>الجدول</th><th>صفوف نشطة</th><th>في الأرشيف</th></tr>
        ${r.sizes.map(x => `<tr>
          <td>${esc(x.name)}</td>
          <td><b style="color:${x.rows > 15000 ? 'var(--amber)' : 'inherit'}">${money(x.rows)}</b></td>
          <td class="muted">${x.archived ? money(x.archived) : '—'}</td>
        </tr>`).join('')}
      </table></div>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- النسخ الاحتياطي وصحة النظام -----
A.backupNow = async () => {
  toast('⏳ بياخد نسخة... ممكن ياخد دقيقة');
  try { const r = await api('backupNow', {}); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'فشل النسخ', 'err'); }
};

A.backupList = async () => {
  toast('⏳ بجيب قايمة النسخ...');
  try {
    const r = await api('backupList', {});
    openModal(`
      <h2>📂 النسخ الاحتياطية (${r.backups.length})</h2>
      <p class="modal-sub">لو احتجت ترجع لنسخة: افتحها، وبعدين File ← Make a copy، واربط السكريبت بالنسخة الجديدة.</p>
      <a class="btn ghost full" target="_blank" href="${esc(r.folderUrl)}">📁 افتح فولدر النسخ على درايف</a>
      <div class="table-wrap mt"><table>
        <tr><th>التاريخ</th><th>الحجم</th><th></th></tr>
        ${r.backups.map(b => `<tr><td>${esc(b.date)}</td><td>${esc(b.size)}</td>
          <td><a class="btn sm outline" target="_blank" href="${esc(b.url)}">فتح</a></td></tr>`).join('')
          || '<tr><td colspan="3" class="muted">مفيش نسخ لسه — اضغط "خد نسخة دلوقتي"</td></tr>'}
      </table></div>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.runHealth = async () => {
  const box = document.getElementById('health-box');
  box.innerHTML = '⏳ بيفحص...';
  try {
    const r = await api('healthCheck', {});
    box.innerHTML = r.issues.length
      ? '<div style="border-right:4px solid var(--amber);padding-right:10px">' +
        r.issues.map(x => '• ' + esc(x)).join('<br>') + '</div>'
      : '<b style="color:var(--green)">✅ النظام سليم — مفيش أي مشاكل</b>';
  } catch (e) { box.innerHTML = '<span style="color:var(--red)">' + esc(e.msg || 'خطأ في الفحص') + '</span>'; }
};

A.testTg = async () => {
  try { const r = await api('testTelegram', {}); toast(r.message, 'ok'); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- تفاصيل حساب المتأخرات لعميل -----
A.overdueDetails = async (custId) => {
  toast('⏳ بحسب التفاصيل...');
  try {
    const r = await api('overdueBreakdown', { customer_id: custId });
    const c$ = r.currency;
    const t = r.totals;
    const M = n => money(n) + ' ' + c$;
    openModal(`
      <h2>🔬 تفاصيل المتأخرات: ${esc(r.customer.name)}</h2>
      <p class="modal-sub">مدة الاستحقاق ${r.customer.terms} يوم — الفاتورة بتعتبر متأخرة بعدها من تاريخ إصدارها</p>
      <div class="card">
        <h3>الملخص</h3>
        <div class="stat-line"><span>إجمالي الفواتير (${t.invoiceCount})</span><b>${M(t.invoices)}</b></div>
        ${t.negativeInvoices ? `<div class="stat-line"><span>منها فواتير بقيمة سالبة (تسويات)</span><b class="pos">${M(t.negativeInvoices)}</b></div>` : ''}
        ${t.manualDebit ? `<div class="stat-line"><span>قيود يومية مدينة</span><b>${M(t.manualDebit)}</b></div>` : ''}
        <div class="stat-line"><span>سندات القبض</span><b class="pos">${M(t.receipts)}</b></div>
        <div class="stat-line"><span>المرتجعات</span><b class="pos">${M(t.returns)}</b></div>
        ${t.manualCredit ? `<div class="stat-line"><span>قيود يومية دائنة</span><b class="pos">${M(t.manualCredit)}</b></div>` : ''}
        <div class="stat-line"><span><b>إجمالي المدفوع/الدائن</b></span><b class="pos">${M(t.creditPool)}</b></div>
        <div class="stat-line"><span><b>الرصيد المستحق</b></span><b class="${r.customer.balance > 0 ? 'neg' : 'pos'}">${M(r.customer.balance)}</b></div>
        <div class="stat-line"><span><b>المتأخر منه</b></span><b class="neg">${M(r.computedOverdue)}</b></div>
        ${t.unapplied > 0 ? `<div class="stat-line"><span>مدفوع زيادة عن الفواتير</span><b class="pos">${M(t.unapplied)}</b></div>` : ''}
      </div>
      <div class="section-title"><span>توزيع المدفوع على المديونيات (الأقدم الأول)</span></div>
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>البيان</th><th>القيمة</th><th>اتسدد منها</th><th>الباقي</th><th>الحالة</th></tr>
        ${r.rows.map(x => `<tr>
          <td>${esc(x.date)}</td><td>${esc(x.label)}</td>
          <td>${money(x.total)}</td><td>${money(x.applied)}</td>
          <td>${money(x.remaining)}</td>
          <td>${x.overdue > 0 ? '<span class="badge hot">' + esc(x.why) + '</span>' : '<span class="badge cool">' + esc(x.why) + '</span>'}</td>
        </tr>`).join('') || '<tr><td colspan="6" class="muted">مفيش مديونيات مسجلة</td></tr>'}
      </table></div>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

// ----- فحص البيانات -----
// ----- فحص سلامة كشوف الحساب -----
A.auditStatements = async () => {
  toast('⏳ بيقارن بيانتنا بقيود — استنى شوية...');
  try {
    const r = await api('statementAudit', { checkQoyod: true });
    A._audit = r;
    renderAudit(r);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

function renderAudit(r) {
  const bad = (r.issues || []).filter(i => i.severity === 'خطير');
  const mid = (r.issues || []).filter(i => i.severity !== 'خطير');
  const card = i => `<div class="card" style="border-right:4px solid ${i.severity === 'خطير' ? 'var(--red)' : 'var(--amber)'}">
      <b>${i.severity === 'خطير' ? '🔴' : '🟡'} ${esc(i.kind)}</b>
      <p style="margin:6px 0">${esc(i.detail)}</p>
      ${i.sample && i.sample.length ? '<div class="muted" style="font-size:12px">' +
        i.sample.map(x => esc(String(x))).join('<br>') + '</div>' : ''}
      ${i.fix ? '<p class="muted" style="margin-top:6px">✅ الحل: ' + esc(i.fix) + '</p>' : ''}
    </div>`;
  const ph = (r.phantoms || []);
  openModal(`
    <h2>🧪 فحص سلامة كشوف الحساب</h2>
    <p class="modal-sub">${r.customersCount} عميل · ${Object.keys(r.stats || {}).map(k => k + ': ' + r.stats[k]).join(' · ')}</p>
    ${r.qoyodError ? '<div class="card" style="border-right:4px solid var(--amber)"><b>⚠️ المقارنة بقيود ماتمتش</b><p class="muted">' + esc(r.qoyodError) + '</p></div>' : ''}
    ${!r.issues.length ? '<div class="card" style="border-right:4px solid var(--green)"><b>✅ كل حاجة سليمة</b><p class="muted">مفيش أي مشاكل في مصادر كشوف الحساب.</p></div>' : ''}
    ${bad.map(card).join('')}
    ${mid.map(card).join('')}
    ${ph.length ? `<div class="section-title"><span>المستندات الشبح (موجودة عندنا ومش في قيود)</span></div>
      ${ph.map(p => `<div class="table-wrap"><table>
        <tr><th colspan="5">${esc(p.label)} — ${p.count}</th></tr>
        <tr><th>الرقم</th><th>كود قيود</th><th>التاريخ</th><th>العميل</th><th>المبلغ</th></tr>
        ${p.rows.map(x => `<tr><td>${esc(x.number || '—')}</td><td>${esc(String(x.qoyod_id))}</td>
          <td>${esc(x.date)}</td><td>${esc(x.customer)}</td><td><b>${money(x.amount)}</b></td></tr>`).join('')}
      </table></div>`).join('')}
      <button class="btn red full mt" onclick="A.purgePhantoms()">🗑️ امسح المستندات الشبح دي</button>` : ''}
    ${(r.issues || []).some(i => /مكرر/.test(i.kind)) ?
      '<button class="btn amber full mt" onclick="A.dedupeDocs()">🧹 شيل المستندات المكررة</button>' : ''}
    <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, null, true);
}

A.purgePhantoms = async () => {
  if (!confirm('هيتمسح من عندنا كل مستند مش موجود في قيود. النسخة الاحتياطية اليومية موجودة. تمام؟')) return;
  closeModal();
  toast('⏳ بيمسح...');
  try { const r = await api('purgePhantoms', { confirm: 'مسح' }); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};
A.dedupeDocs = async () => {
  closeModal();
  toast('⏳ بيشيل المكرر...');
  try { const r = await api('dedupeDocs', { confirm: 'مسح' }); toast(r.message, 'ok'); refresh(true); }
  catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

/** تتبع حركات عميل واحد — كل حركة ومصدرها */
A.traceCustomer = async (custId) => {
  toast('⏳ بيتتبع حركات العميل...');
  try {
    const r = await api('statementAudit', { customer_id: custId });
    const c = r.customer;
    if (!c) return toast('العميل مش موجود', 'err');
    openModal(`
      <h2>🔎 مصدر حركات: ${esc(c.name)}</h2>
      <p class="modal-sub">كود قيود: <b>${esc(c.qoyod_id || 'مفيش')}</b></p>
      ${!c.qoyod_id ? '<div class="card" style="border-right:4px solid var(--amber)"><b>العميل ده مش مربوط بقيود</b><p class="muted">كشف حسابه مش هيعرض غير القيود اليدوية.</p></div>' : ''}
      ${c.sharesQoyodIdWith.length ? `<div class="card" style="border-right:4px solid var(--red)">
        <b>🔴 نفس كود قيود متسجل على عملاء تانيين</b>
        <p>${c.sharesQoyodIdWith.map(esc).join('، ')}</p>
        <p class="muted">عشان كده بيظهروا في كشف بعض. صحّح الأكواد من شاشة العملاء.</p></div>` : ''}
      <div class="table-wrap"><table>
        <tr><th>التاريخ</th><th>النوع</th><th>الرقم</th><th>كود قيود</th><th>المبلغ</th><th>الاسم على المستند</th></tr>
        ${c.trace.map(t => `<tr>
          <td>${esc(t.date)}</td><td>${esc(t.label)}</td>
          <td>${esc(t.number || '—')}</td><td>${esc(String(t.qoyod_id || '—'))}</td>
          <td><b>${money(t.amount)}</b></td>
          <td>${esc(t.customer_name_on_doc || '—')}</td>
        </tr>`).join('') || '<tr><td colspan="6" class="muted">مفيش حركات</td></tr>'}
      </table></div>
      <p class="muted mt">لو فيه حركة مش عارفها: خد كود قيود بتاعها ودوّر عليه في قيود.
      لو ملقتهاش هناك يبقى مستند شبح — شغّل فحص سلامة كشوف الحساب من الإعدادات.</p>
      <div class="modal-actions"><button class="btn outline" onclick="A.closeModal()">إغلاق</button></div>`, null, true);
  } catch (e) { toast(e.msg || 'خطأ', 'err'); }
};

A.diagnose = async () => {
  toast('⏳ بفحص البيانات...');
  try {
    const res = await api('diagnose', {});
    const d = res.report;
    const issues = [];
    if (!d.invoices) issues.push('مفيش أي فواتير متسحبة من قيود خالص — راجع الـ API Key واعمل مزامنة.');
    if (d.invoices && !d.customersLinked) issues.push('مفيش أي عميل مربوط بكود قيود — اضغط "استيراد عملاء قيود" من صفحة العملاء.');
    if (d.invoicesNotLinkedToCustomer) issues.push(d.invoicesNotLinkedToCustomer + ' فاتورة تخص عملاء مش موجودين عندك — استورد عملاء قيود عشان تتحسب.');
    if (d.invoicesNoIssueDate) issues.push(d.invoicesNoIssueDate + ' فاتورة من غير تاريخ إصدار — مش هينفع نحسب استحقاقها.');
    if (d.invoices && !d.invoicesPastDue) issues.push('مفيش فواتير عدّى استحقاقها لحد النهارده (المدة الافتراضية ' + d.paymentTerms + ' يوم) — يبقى فعلًا مفيش متأخرات 👍 لو متوقع غير كده، قلّل مدة الاستحقاق.');
    if (d.invoices && !d.receipts) issues.push('مفيش سندات قبض متسحبة — لو عندك تحصيلات في قيود، ممكن يكون فيه مشكلة في مسار التحصيلات.');
    if (d.customersNoRegion) issues.push(d.customersNoRegion + ' عميل من غير منطقة — مش هيظهروا لأي مندوب.');

    const statusRows = Object.keys(d.statuses || {}).map(k =>
      `<div class="stat-line"><span>${esc(k)}</span><b>${d.statuses[k]}</b></div>`).join('');

    openModal(`
      <h2>🔍 فحص البيانات</h2>
      <p class="modal-sub">آخر مزامنة: ${esc(d.lastSync)}</p>
      ${issues.length ? '<div class="card" style="border-right:4px solid var(--amber)"><b>الخلاصة:</b><br>' +
        issues.map(x => '• ' + esc(x)).join('<br>') + '</div>' :
        '<div class="card" style="border-right:4px solid var(--green)">✅ كل البيانات سليمة والأرقام المفروض ظاهرة صح.</div>'}
      <div class="card">
        <h3>العملاء</h3>
        <div class="stat-line"><span>إجمالي العملاء</span><b>${d.customers}</b></div>
        <div class="stat-line"><span>مربوطين بقيود</span><b>${d.customersLinked}</b></div>
        <div class="stat-line"><span>من غير منطقة</span><b>${d.customersNoRegion}</b></div>
        <div class="stat-line"><span>ليهم مدة استحقاق خاصة</span><b>${d.customersCustomTerms} <span class="muted">(الباقي ${d.paymentTerms} يوم)</span></b></div>
        <div class="stat-line"><span>عليهم رصيد</span><b>${d.customersWithBalance}</b></div>
        <div class="stat-line"><span>عليهم متأخرات</span><b>${d.customersWithOverdue}</b></div>
      </div>
      <div class="card">
        <h3>الفواتير</h3>
        <div class="stat-line"><span>إجمالي الفواتير</span><b>${d.invoices}</b></div>
        <div class="stat-line"><span>من غير تاريخ إصدار</span><b>${d.invoicesNoIssueDate}</b></div>
        <div class="stat-line"><span>عدّى استحقاقها</span><b>${d.invoicesPastDue}</b></div>
        <div class="stat-line"><span>ليها رقم فاتورة</span><b>${d.invoicesWithNumber}</b></div>
        <div class="stat-line"><span>فيها مبلغ مدفوع</span><b>${d.invoicesWithPaidField}</b></div>
        <div class="stat-line"><span>مش مربوطة بعميل عندك</span><b>${d.invoicesNotLinkedToCustomer}</b></div>
        <div class="stat-line"><span>سندات القبض</span><b>${d.receipts}</b></div>
        <div class="stat-line"><span>المرتجعات</span><b>${d.returns}</b></div>
      </div>
      ${statusRows ? '<div class="card"><h3>حالات الفواتير في قيود</h3>' + statusRows + '</div>' : ''}
      <div class="card">
        <h3>عينة خام من قيود</h3>
        ${d.qoyodError ? '<p style="color:var(--red)">⚠️ ' + esc(d.qoyodError) + '</p>' :
          `<div class="stat-line"><span>رقم الفاتورة</span><b>${esc(d.qoyodSample ? d.qoyodSample.reference : '—')}</b></div>
           <div class="stat-line"><span>تاريخ الإصدار</span><b>${esc(d.qoyodSample ? d.qoyodSample.issue_date : '—')}</b></div>
           <div class="stat-line"><span>تاريخ الاستحقاق</span><b>${esc(d.qoyodSample ? d.qoyodSample.due_date : '—')}</b></div>
           <div class="stat-line"><span>الحالة</span><b>${esc(d.qoyodSample ? d.qoyodSample.status : '—')}</b></div>
           <div class="stat-line"><span>الإجمالي</span><b>${esc(d.qoyodSample ? d.qoyodSample.total : '—')}</b></div>
           <div class="stat-line"><span>المدفوع</span><b>${esc(d.qoyodSample ? d.qoyodSample.paid : '—')}</b></div>
           <p class="muted mt">الحقول المتاحة: ${esc(d.qoyodFields || '—')}</p>`}
      </div>
      <div class="modal-actions">
        <button class="btn ghost" onclick="A.copyDiag(${JSON.stringify(JSON.stringify(d)).replace(/"/g, '&quot;')})">📋 نسخ التقرير</button>
        <button class="btn outline" onclick="A.closeModal()">إغلاق</button>
      </div>`);
  } catch (e) { toast(e.msg || 'خطأ في الفحص', 'err'); }
};
A.copyDiag = (json) => {
  const txt = typeof json === 'string' ? json : JSON.stringify(json);
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('✅ اتنسخ — تقدر تبعته', 'ok'));
  else toast('انسخه يدوي من الشاشة', 'err');
};

