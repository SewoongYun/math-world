/* 체험 창 — 하늘 섬 위에 열리는 도트 실험실. 어느 체험이나 1 예상 → 2 실험 → 3 확인 차례로 나아갑니다.
   체험 하나하나의 그림과 규칙은 labs.js 에 있고, 여기에는 창·단추·차례·글자 붙이기만 있습니다.
   체험을 끝까지(확인까지) 해야 그 장소를 「체험했다」고 적고(ui.js 의 places), 그때 도장 문제가 열립니다. */
(() => {
  const $ = id => document.getElementById(id), UI = window.UI, SFX = window.SFX, PX = window.PX;
  const W = 288, H = 162;
  const LAB = window.LAB = { W, H, defs: {}, body: () => null };      // body(kind): 온몸 그림. world.js 가 채움
  LAB.def = (kind, d) => { LAB.defs[kind] = d; };
  LAB.of = p => p && LAB.defs[p.kind] || null;

  const el = $('lab'), card = $('labCard'), cv = $('labCv'), tx = $('labTx'), cx = PX.ctx(cv), P = PX.pen(cx);
  cv.width = W; cv.height = H;
  let S = null, d = null, place = null, step = 0, top = 0, guess = -1, raf = 0, last = 0, k = 2, live = [], uiT = 0, ready = false, back = null, held = false;

  /* 그림 위의 글자: 도트로 찍으면 뭉개져서, 또렷한 글씨를 그림 자리에 맞춰 얹음 */
  const pool = []; let used = 0;
  const T = (x, y, text, cls = '') => word(x * k, y * k, text, cls), word = (x, y, text, cls = '') => {      // T 는 그림 칸 자리, word 는 화면 점 자리(3D)
    let e = pool[used++];
    if (!e) { e = { el: document.createElement('span') }; tx.append(e.el); pool.push(e); }
    text = String(text);
    if (e.t !== text) { e.t = text; e.el.innerHTML = UI.math(text); }
    if (e.c !== cls) { e.c = cls; e.el.className = cls; }
    if (!e.on) { e.on = true; e.el.style.display = ''; }
    const left = /\bl\b/.test(cls);
    if (!big) {                                             // 그림 밖으로 나가지 않게 안쪽으로 당김 (가장자리에 가까울 때만 너비를 잼)
      const VW = W * k, VH = H * k, far = text.length * 10 + 14;
      if ((left ? x < 0 : x < far) || x > VW - far || y < 16 || y > VH - 16) { const id = text + '|' + cls + '|' + k; if (e.id !== id) { e.id = id; e.w = e.el.offsetWidth / 2; e.h = e.el.offsetHeight / 2; } const a = left ? 0 : e.w, b = left ? e.w * 2 : e.w; x = Math.max(a + 1, Math.min(VW - b - 1, x)); y = Math.max(e.h, Math.min(VH - e.h, y)); }
    }
    const tr = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(${left ? '0' : '-50%'},-50%)`;
    if (e.p !== tr) { e.p = tr; e.el.style.transform = tr; }
  };
  const flushT = () => { for (let i = used; i < pool.length; i++) if (pool[i].on) { pool[i].on = false; pool[i].el.style.display = 'none'; } };

  function fit() {                                          // 도트 한 칸이 화면 점의 정수배가 되게
    const dpr = window.devicePixelRatio || 1, wide = innerWidth > 920;
    if (wide) k = Math.max(1, Math.floor(Math.min((innerWidth - 78 - 380) / W, (innerHeight - 118) / H) * dpr)) / dpr; else k = Math.min(innerWidth / W, innerHeight * .46 / H);
    cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; card.classList.toggle('big', big); tx.style.width = big ? '100%' : W * k + 'px'; tx.style.height = big ? '100%' : H * k + 'px';
    tx.classList.toggle('small', !big && k < 1.5); tx.classList.toggle('big', big || k >= 2.6);
    cv.hidden = big; $('lab3Cv').hidden = !big; if (big) LAB.three.size(wide);
  }

  /* 3D 로 크게 보기: 같은 실험(S)을 js/lab3d.js 가 입체로 그림. 그림과 3D 를 오가도 실험은 이어짐 */
  let big = false;
  const can3 = () => !!(LAB.three && place && LAB.three.has(place.kind));
  function set3(on) {
    on = !!on && can3(); if (on && !LAB.three.open(place.kind, S, $('lab3Cv'))) { on = false; UI.toast('이 기기에서는 3D 그림을 열 수 없어요'); }
    if (!on && big) LAB.three.close(); big = on; $('lab3').hidden = !can3(); $('lab3').textContent = on ? '그림으로 보기' : '3D로 크게 보기'; fit(); LAB.advance(0);
  }

  /* ── 조작 단추 ── */
  function build(list) {
    const box = $('labCtl'); box.replaceChildren(); live = [];
    let row = null;
    for (const c of list) {
      if (c.range) {
        const w = document.createElement('label'), b = document.createElement('b'), o = document.createElement('output'), i = document.createElement('input');
        w.className = 'lab-range'; b.innerHTML = UI.math(c.range); i.type = 'range'; i.min = c.min; i.max = c.max; i.step = c.step; i.value = c.get();
        i.addEventListener('input', () => { c.set(+i.value); refresh(true); });
        w.append(b, o, i); box.append(w); row = null;
        live.push(() => { const v = c.get(), t = c.fmt ? c.fmt(v) : String(v); if (o.textContent !== t) o.textContent = t; if (document.activeElement !== i || Math.abs(+i.value - v) > c.step) i.value = v; i.disabled = !!(c.off && c.off()); });
      } else {
        if (!row) { row = document.createElement('div'); row.className = 'lab-btns'; box.append(row); }
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (c.main ? ' primary' : '');
        b.addEventListener('click', () => { c.run(); refresh(true); });
        row.append(b);
        live.push(() => { const t = typeof c.btn === 'function' ? c.btn() : c.btn; if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = UI.math(t); } b.disabled = !!(c.off && c.off()); if (c.on) b.setAttribute('aria-pressed', String(!!c.on())); });
      }
    }
  }
  const goals = () => d.goals(S);                           // [[할 일, 지금, 채울 만큼], …]
  function refresh(now) {
    if (!S || step !== 1) return;
    for (const f of live) f();
    const g = goals(), done = g.every(q => q[1] >= q[2]), html = g.map(q => { const ok = q[1] >= q[2]; return `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '★' : ''}</i><span>${UI.math(q[0])}</span>${q[2] > 1 ? `<b>${Math.min(q[1], q[2])}/${q[2]}</b>` : ''}</li>`; }).join('');
    if ($('labGoals').dataset.h !== html) { $('labGoals').dataset.h = html; $('labGoals').innerHTML = html; }
    const r = d.read(S); if ($('labRead').dataset.h !== r) { $('labRead').dataset.h = r; $('labRead').innerHTML = r; }
    if (done && !ready) { ready = true; SFX.play('mission'); }
    const n = $('labNext'); n.disabled = !ready; n.hidden = !ready; n.textContent = '결과 확인하기';
  }

  /* ── 차례 ── */
  const face = () => { const c = LAB.body(d.host || UI.char()); if (!c) return ''; try { return `<img src="${c.toDataURL()}" alt="">`; } catch (e) { return ''; } };
  const say = html => { $('labSay').innerHTML = html; UI.blob($('labSay')); };
  function go(n) {
    step = n; top = Math.max(top, n);
    card.dataset.step = n;
    [...$('labSteps').children].forEach((li, i) => { const b = li.firstElementChild; b.classList.toggle('now', i === n); b.classList.toggle('past', i < n); b.disabled = i > top || (i === 2 && top < 2); if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('labChoices').hidden = n !== 0; $('labPlay').hidden = n !== 1; $('labEnd').hidden = n !== 2;
    const next = $('labNext'), again = $('labAgain'); again.hidden = n !== 2; next.hidden = n === 0;
    if (n === 0) {
      say(UI.math(d.ask.q));
      $('labChoices').innerHTML = d.ask.c.map((c, i) => `<li><button type="button" data-g="${i}" class="${guess === i ? 'mine' : ''}"><kbd>${i + 1}</kbd><span>${UI.math(c)}</span></button></li>`).join('');
      $('labTip').textContent = '틀려도 괜찮아요. 먼저 예상해 보고 실험으로 확인해요';
    } else if (n === 1) {
      say(UI.math(d.todo)); build(d.ctl(S)); refresh(true);
      $('labTip').innerHTML = guess < 0 ? '' : '내 예상: ' + UI.math(d.ask.c[guess]);
    } else {
      const r = d.end(S), ok = guess === r.ok;
      say(guess < 0 ? '실험으로 알아낸 것을 정리해 볼까요?' : ok ? '예상이 맞았어요! 왜 그런지도 살펴볼까요?' : '예상과 다르게 나왔네요. 그래서 실험이 재미있지요!');
      $('labEnd').className = 'lab-end lab-box frame ' + (ok || guess < 0 ? 'good' : 'diff');
      $('labEnd').innerHTML = `<dl>${guess < 0 ? '' : `<dt>내 예상</dt><dd>${UI.math(d.ask.c[guess])}</dd>`}<dt>실험 결과</dt><dd><b>${UI.math(r.fact)}</b></dd></dl><p>${UI.math(r.why)}</p>` + (r.key ? `<p class="key">${UI.math(r.key)}</p>` : '');
      const first = UI.labDone(place.id);
      SFX.play(first ? 'feat' : ok ? 'right' : 'open');
      const quiz = UI.hasQuiz(place);
      next.disabled = false; next.textContent = quiz ? (UI.stamped(place.id) ? '문제 다시 풀기' : '도장 문제 풀기') : '섬으로 돌아가기';
      $('labTip').textContent = first ? '체험 완료! 도장 문제가 열렸어요' : '';
      if (d.cheer) d.cheer(S);
    }
    card.scrollTop = 0; el.scrollTop = 0;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return;
    LAB.advance(dt);
  }
  LAB.advance = dt => {                                     // 점검할 때 손으로 넘길 수 있게 따로 둠
    if (!S) return;
    S.t += dt; S.step = step; d.tick(S, dt);
    used = 0; if (big) LAB.three.frame(S, dt, word, step > 0, refresh); else { cx.clearRect(0, 0, W, H); cx.drawImage(back, 0, 0); d.draw(P, S, T); } flushT();
    if ((uiT -= dt) <= 0) { uiT = .12; refresh(); }
  };

  LAB.isOpen = () => !!S; LAB.isBig = () => big;
  LAB.state = () => S;
  LAB.open = id => {
    const p = UI.place(id); if (S || !LAB.of(p) || UI.viewerOpen() || UI.quizOpen()) return;
    place = p; d = LAB.of(p); S = { t: 0, step: 0 }; d.init(S);
    guess = -1; top = UI.seen('places', id) ? 1 : 0; ready = false; uiT = 0;
    UI.panel(false); $('toast').classList.remove('on');
    el.style.setProperty('--c', p.color || '#b8432f'); $('labName').textContent = p.name; $('labWho').innerHTML = face();
    back = PX.cv(W, H); { const g = PX.ctx(back), B = PX.pen(g); LAB.scene(B, d.ground || {}); if (d.back) d.back(B, S); }
    el.hidden = false; el.setAttribute('aria-hidden', 'false'); document.body.classList.add('labbing');
    big = false; set3(false); go(0); if (UI.onPause) UI.onPause(true);
    SFX.play('open'); last = performance.now(); LAB.advance(0); raf = requestAnimationFrame(tick); card.focus();
  };
  LAB.close = () => {
    if (!S) return; cancelAnimationFrame(raf); if (big) LAB.three.close(); big = false; card.classList.remove('big'); S = null; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.classList.remove('labbing');
    if (UI.onPause) UI.onPause(false); if (UI.onLab) UI.onLab(place.id); SFX.play('exit');
    const c = $('sky'); if (c) c.focus();
  };
  const pick = i => { if (step !== 0 || !d.ask.c[i]) return; guess = i; SFX.play('click'); go(1); };

  el.addEventListener('click', e => {
    if (e.target === el) return LAB.close();
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'labX') LAB.close();
    else if (b.id === 'lab3') { SFX.play('open'); set3(!big); }
    else if (b.dataset.g != null) pick(+b.dataset.g);
    else if (b.dataset.s != null) { const n = +b.dataset.s; if (n !== step && !b.disabled) { SFX.play('click'); go(n); } }
    else if (b.id === 'labNext') { if (step === 1) go(2); else { const id = place.id, q = UI.hasQuiz(place); LAB.close(); if (q) UI.quiz(id); } }
    else if (b.id === 'labAgain') { SFX.play('click'); go(1); }
  });
  /* 그림을 직접 끌기 (줄·점·공) */
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener('pointerdown', e => { if (!S || step === 0 || !d.drag) return; const [x, y] = at(e); if (d.drag(S, x, y, true) === false) return; held = true; try { cv.setPointerCapture(e.pointerId); } catch (err) {} cv.classList.add('drag'); refresh(true); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!S) return; const [x, y] = at(e); if (held) { d.drag(S, x, y, false); refresh(true); } else cv.classList.toggle('hot', !!(d.hot && step > 0 && d.hot(S, x, y))); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { if (held && S && d.drop) d.drop(S); held = false; cv.classList.remove('drag'); });
  addEventListener('resize', () => { if (S) { fit(); LAB.advance(0); } });
  document.addEventListener('keydown', e => {
    if (!S) return; e.stopPropagation();
    if (e.key === 'Escape') { e.stopImmediatePropagation(); LAB.close(); } else if (step === 0 && /^[1-9]$/.test(e.key)) pick(+e.key - 1);
  }, true);
})();
