// FluxPay - scripts da landing page
{
  // Endereços reais de cadastro e login
  const LINKS = { cadastro: 'https://usepayflux.com.br/cadastro', entrar: 'https://usepayflux.com.br/entrar' };
  // No painel, {{link_cadastro}} e {{link_entrar}} viram os links reais. Só fora do painel (prévia) usa os endereços acima.
  document.querySelectorAll('[data-link]').forEach(a => { if (a.getAttribute('href').includes('{{')) a.href = LINKS[a.dataset.link]; });

  document.querySelectorAll('[data-taxas]').forEach(el => {
    if (!el.innerHTML.includes('{' + '{')) return;
    const p = [['Vendedor', 'até R$ 100,00: 4% + R$ 3,35 · acima: 6,49% + R$ 3,35'], ['Ghost V1', '12% + R$ 4,50 · até R$ 5000,00 por Pix'], ['Ghost V2', '23% + R$ 3,50']];
    el.innerHTML = '<ul class="taxas">' + p.map(x => '<li><span>' + x[0] + '</span> <b>' + x[1] + '</b></li>').join('') + '</ul>';
  });

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Tema: funciona sem JavaScript (caixinha #temaCk + CSS); o script só lembra a escolha.
  const ck = $('temaCk');
  try { const t = localStorage.getItem('fluxpay-tema'); if (t) { root.dataset.theme = t; ck.checked = t === 'light'; } } catch {}
  ck.addEventListener('change', () => {
    const t = ck.checked ? 'light' : 'dark';
    root.dataset.theme = t;
    try { localStorage.setItem('fluxpay-tema', t); } catch {}
  });
  $('tema').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ck.click(); } });

  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const ic = (id, s = 16) => `<svg class="i" style="width:${s}px;height:${s}px"><use href="#${id}"/></svg>`;

  // Taxas da FluxPay: [mín, máx, percentual, fixo]
  const REC = [[5, 99.99, 0, 1.85], [100, 1000, 0.0249, 1.85]];
  const SAQ = [[1, 1000, 0, 1.85], [1000.01, 2000, 0, 5], [2000.01, 3500, 0, 8], [3500.01, 5000, 0, 12]];
  const QR  = [[1, 1000, 0, 5], [1000.01, 2000, 0, 10], [2000.01, 3500, 0, 13], [3500.01, 5000, 0, 17]];
  const faixa = (t, v) => t.find(f => v >= f[0] - 1e-9 && v <= f[1] + 1e-9);
  const taxa = (t, v) => { const f = faixa(t, v); return f ? Math.round((v * f[2] + f[3]) * 100) / 100 : null; };
  const desc = f => (f[2] ? (f[2] * 100).toLocaleString('pt-BR') + '% + ' : '') + brl(f[3]);

  // Link ativo no menu
  const nl = [...document.querySelectorAll('#links a')];
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) nl.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['receber', 'solucoes', 'taxas', 'seguranca', 'duvidas'].forEach(id => secObs.observe($(id)));

  // ===== Painel ao vivo =====
  const S = { saldo: 4218.40, ent: 1792.70, vend: 23, qr: 16, cc: 7, ped: 4821, meta: 3000 };
  const pts = [8, 10, 9, 14, 13, 18, 17, 22, 21, 26, 25, 30];
  const draw = () => {
    const W = 600, H = 150, mx = Math.max(...pts) * 1.15, xs = i => i * W / (pts.length - 1), ys = v => H - 8 - v / mx * (H - 20);
    let d = `M0 ${ys(pts[0]).toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) { const x0 = xs(i - 1), x1 = xs(i), c = (x0 + x1) / 2; d += ` C${c} ${ys(pts[i - 1]).toFixed(1)} ${c} ${ys(pts[i]).toFixed(1)} ${x1} ${ys(pts[i]).toFixed(1)}`; }
    $('spark').innerHTML = `<defs><linearGradient id="sgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs><path d="${d} L${W} ${H} L0 ${H}Z" fill="url(#sgr)"/><path d="${d}" fill="none" stroke="#22d3ee" stroke-width="3" vector-effect="non-scaling-stroke"/><circle cx="${W - 4}" cy="${ys(pts[pts.length - 1])}" r="5" fill="#22d3ee"/>`;
  };
  const countTo = (el, from, to, ms = 900) => {
    if (calm) { el.textContent = brl(to); return; }
    const t0 = performance.now();
    const tick = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = brl(from + (to - from) * e); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const movs = [];
  const addMov = (txt, val, out) => {
    movs.unshift({ txt, val, out, t: Date.now() });
    if (movs.length > 4) movs.pop();
    renderMov();
  };
  const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 5 ? 'agora' : s < 60 ? `há ${s} s` : `há ${Math.round(s / 60)} min`; };
  const renderMov = () => { $('mov').innerHTML = movs.map(m => `<div class="mv"><span class="ic ${m.out ? 'o' : ''}">${ic(m.out ? 'up' : 'dn')}</span><div>${m.txt}<small>${ago(m.t)}</small></div><b class="${m.out ? 'o' : ''}">${m.out ? '− ' : '+ '}${brl(m.val)}</b></div>`).join(''); };
  movs.push({ txt: 'Pix recebido · Pedido #4821', val: 97, t: Date.now() - 4 * 60e3 }, { txt: 'Pix recebido · Pedido #4820', val: 149.9, t: Date.now() - 11 * 60e3 }, { txt: 'Saque para chave Pix', val: 2000, out: 1, t: Date.now() - 52 * 60e3 });
  const prods = ['Curso completo', 'Kit presente', 'Mentoria', 'E-book', 'Assinatura', 'Consultoria', 'Pack de templates'];
  const vals = [47, 97, 101, 147, 179.1, 197, 297, 49.9, 67, 127];
  const tw = $('toasts'); tw.innerHTML = ''; const live = [];
  const lay = () => live.forEach((el, i) => { el.style.opacity = i > 2 ? 0 : [1, .75, .45][i]; el.style.transform = `translateY(${i * 14}px) scale(${1 - i * .06})`; el.style.zIndex = 9 - i; });
  const toast = (title, sub, val) => {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="ck">${ic('ck')}</span><div><b>${title}</b><small>${sub}</small></div><b class="v">${val}</b>`;
    el.style.opacity = 0; el.style.transform = 'translateY(-24px) scale(.95)';
    tw.prepend(el); live.unshift(el);
    requestAnimationFrame(() => requestAnimationFrame(lay));
    if (live.length > 3) { const old = live.pop(); old.style.opacity = 0; setTimeout(() => old.remove(), 600); }
  };
  const bump = id => { $(id).classList.add('bump'); setTimeout(() => $(id).classList.remove('bump'), 700); };
  const venda = (v) => {
    const fee = taxa(REC, v), net = Math.round((v - fee) * 100) / 100, ped = ++S.ped;
    const p = prods[ped % prods.length], qr = Math.random() < .7;
    toast('Pix aprovado', `#${ped} · ${p}`, '+ ' + brl(v));
    const o = S.saldo; S.saldo += net; countTo($('dSaldo'), o, S.saldo);
    const oe = S.ent; S.ent += v; countTo($('dEnt'), oe, S.ent);
    S.vend++; $('dVend').textContent = S.vend; $('dTick').textContent = brl(S.ent / S.vend);
    qr ? S.qr++ : S.cc++;
    const pq = Math.round(S.qr / (S.qr + S.cc) * 100);
    $('d1').setAttribute('stroke-dasharray', `${pq} 100`); $('d1t').textContent = pq + '%';
    $('d2').setAttribute('stroke-dasharray', `${100 - pq} 100`); $('d2t').textContent = (100 - pq) + '%';
    const mp = Math.min(100, Math.round(S.ent / S.meta * 100)); $('dMeta').textContent = mp + '%'; $('dProg').style.width = mp + '%';
    const up = $('dUp'); up.textContent = '+ ' + brl(net); up.classList.add('on'); setTimeout(() => up.classList.remove('on'), 1600);
    pts.push(pts[pts.length - 1] + v / 40); pts.shift(); draw();
    addMov(`Pix recebido · Pedido #${ped}`, net);
    bump('kS'); bump('kV');
  };
  draw(); renderMov();
  $('dProg').style.width = Math.round(S.ent / S.meta * 100) + '%';
  toast('Pix aprovado', '#4820 · Kit presente', '+ R$ 149,90');
  toast('Pix aprovado', '#4821 · Curso completo', '+ R$ 97,00');
  let vi = 0;
  if (!calm) {
    setInterval(() => venda(vals[vi++ % vals.length]), 3200);
    setInterval(renderMov, 15000);
  }

  // Faixa de recursos
  const feats = [['i-zap', 'Pix na hora'], ['i-qr', 'QR Code'], ['i-cp', 'Copia e cola'], ['i-ln', 'Link de cobrança'], ['i-api', 'API'], ['i-out', 'Saque para chave Pix'], ['i-scan', 'Pagar QR Code'], ['i-ph', 'App no celular'], ['i-doc', 'Extrato completo'], ['i-sh', 'Defesa de MED'], ['i-bell', 'Alertas de Pix']];
  const one = feats.map(f => `<span class="chip">${ic(f[0])}${f[1]}</span>`).join('');
  $('mq').innerHTML = one + one;

  // QR decorativo
  const qr = (id, seed) => {
    let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const N = 25; let o = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fy = y < 7 ? y : y - (N - 7), fx = x < 7 ? x : x - (N - 7);
      const fin = (y < 7 && x < 7) || (y < 7 && x >= N - 7) || (y >= N - 7 && x < 7);
      if (fin ? Math.max(Math.abs(fy - 3), Math.abs(fx - 3)) !== 2 : r() > .52) o += `<rect x="${x}" y="${y}" width="1.03" height="1.03"/>`;
    }
    $(id).innerHTML = `<g fill="#05090b">${o}</g>`;
  };
  qr('qr1', 7); qr('qr2', 23);
  if (!calm) setInterval(() => { const e = $('qrSt'), pago = e.dataset.p !== '1'; e.dataset.p = pago ? '1' : '0'; e.textContent = pago ? '● Pago' : '● Aguardando'; e.style.color = pago ? 'var(--ok)' : 'var(--warn)'; }, 2600);

  // Linha do tempo da cobrança
  const P = {
    qr: [['Gerada', 'QR Code na tela'], ['Lida', 'Cliente escaneou'], ['Paga', 'Confirmada em segundos'], ['Saldo', 'Disponível na conta'], ['Avisado', 'Alerta no app']],
    cc: [['Gerada', 'Código criado'], ['Copiada', 'Cliente colou no banco'], ['Paga', 'Confirmada em segundos'], ['Saldo', 'Disponível na conta'], ['Avisado', 'Alerta no app']]
  };
  const MSG = ['Cobrança gerada, aguardando o cliente…', 'O cliente abriu o Pix no banco…', 'Pix confirmado pelo banco do cliente.', 'R$ 144,32 disponíveis no seu saldo.', 'Alerta de venda enviado para o seu celular.'];
  const trk = $('trk');
  $('flowN').textContent = brl(149.90 - taxa(REC, 149.90));
  let fm = 'qr', st = 0;
  const drawT = () => {
    trk.querySelectorAll('.sp').forEach(e => e.remove());
    trk.insertAdjacentHTML('beforeend', P[fm].map(p => `<div class="sp"><i>${ic('ck', 16)}</i><b>${p[0]}</b><span>${p[1]}</span></div>`).join(''));
  };
  const step = () => {
    trk.querySelectorAll('.sp').forEach((e, i) => e.classList.toggle('on', i <= st));
    $('trkBar').style.width = (st / 4 * 80) + '%';
    $('flowMsg').textContent = MSG[st];
    st = (st + 1) % 5;
  };
  drawT();
  if (calm) { st = 4; step(); } else { step(); setInterval(step, 1500); }
  $('flowSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('flowSeg').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    fm = b.dataset.m; drawT(); st = 0; step();
  });
  $('cp1').addEventListener('click', () => { try { navigator.clipboard.writeText('00020126580014br.gov.bcb.pix0136a1f3-exemplo-fluxpay').catch(() => {}); } catch {} $('okm').classList.add('on'); setTimeout(() => $('okm').classList.remove('on'), 1800); });

  // Abas
  const tabs = $('tabs'), tbs = [...tabs.querySelectorAll('[role=tab]')];
  const pick = (b, f) => {
    tbs.forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(x.getAttribute('aria-controls')).hidden = !on; });
    if (f) b.focus();
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) pick(b); });
  pick(tbs[0]); // sem JavaScript as 4 abas ficam visíveis; com ele, só a primeira
  tabs.addEventListener('keydown', e => {
    const i = tbs.indexOf(document.activeElement); if (i < 0) return;
    if (e.key === 'ArrowRight') pick(tbs[(i + 1) % tbs.length], 1);
    if (e.key === 'ArrowLeft') pick(tbs[(i - 1 + tbs.length) % tbs.length], 1);
  });
  tbs.forEach((x, i) => x.tabIndex = i ? -1 : 0);


  // Botões de demonstração
  const DEMO = { pagar: 'Pagamento feito · R$ 255,00 saíram do saldo', gerar: 'QR Code gerado · aguardando o cliente', sacar: 'Saque solicitado · em análise pela equipe' };
  document.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.demo, ok = document.querySelector(`[data-ok="${k}"]`), txt = b.textContent;
    b.disabled = true; b.textContent = 'Processando…';
    setTimeout(() => {
      b.textContent = '✓ Feito'; ok.innerHTML = ic('ck', 14) + DEMO[k] + ' (exemplo)'; ok.classList.add('on');
      setTimeout(() => { b.textContent = txt; b.disabled = false; ok.classList.remove('on'); ok.textContent = ''; }, 2600);
    }, 700);
  }));
  $('opts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('opts').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    const cc = b.dataset.o === 'cc';
    $('scr').hidden = cc; $('ccBox').hidden = !cc;
  });
  $('per').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('per').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    $('chLab').textContent = b.dataset.l;
  });
  const goTab = id => { pick($(id)); $('solucoes').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  $('dInst').addEventListener('click', () => goTab('b4'));
  document.querySelectorAll('[data-tab]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTab(a.dataset.tab); }));

  const notes = [['Pix confirmado', 'Pedido #4821 · R$ 97,00', 'agora'], ['Pix confirmado', 'Pedido #4820 · R$ 149,90', '3 min'], ['Saque concluído', 'R$ 2.000,00 · chave CPF', '1 h']];
  const nh = notes.map(n => `<div class="nt"><span class="ck">${ic('ck')}</span><div><b>${n[0]}</b><small>${n[1]}</small></div><small style="margin-left:auto">${n[2]}</small></div>`).join('');
  $('nts').innerHTML = nh; $('ntc').innerHTML = nh;

  // Etapas do saque
  const SS = [['Saque solicitado', 'R$ 2.000,00'], ['Em análise', 'equipe'], ['Aprovado', 'liberado'], ['Na sua chave Pix', 'concluído']];
  $('stp').innerHTML = SS.map(s => `<div><i>${ic('ck', 12)}</i>${s[0]}<small>${s[1]}</small></div>`).join('');
  let ss = 0;
  const sstep = () => { $('stp').querySelectorAll('div').forEach((d, i) => d.classList.toggle('on', i <= ss)); ss = (ss + 1) % 5; };
  if (calm) { ss = 3; sstep(); } else { sstep(); setInterval(sstep, 1300); }

  // Tabela de taxas
  const ft = f => `${brl(f[0])} a ${brl(f[1])}`;
  const tabela = [
    ['RECEBER PIX', REC.map(f => [ft(f), desc(f)])],
    ['SAQUE PARA CHAVE PIX', SAQ.map(f => [ft(f), brl(f[3])])],
    ['PAGAR QR CODE / COPIA E COLA', QR.map(f => [ft(f), brl(f[3])])],
    ['LIMITES E OUTRAS', [['Recebimento por Pix', 'R$ 5 a R$ 1.000'], ['Saque', 'R$ 1 a R$ 5.000'], ['Pix no saldo', 'Na hora'], ['Infração (MED)', 'R$ 5,00'], ['Link e API', 'Sem custo extra']]]
  ];
  $('fg').innerHTML = tabela.map(([t, rows]) => `<div class="fc"><h4>${t}</h4>${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>`).join('');

  // Simulador
  const M = {
    rec: { lab: 'Valor da venda', out: 'Cai no seu saldo', a: 'Você recebe', t: REC, min: 5, max: 1000, pre: [19.9, 49.9, 97, 149.9, 297, 997], d: 149.9, erro: 'Cada Pix recebido precisa ser de R$ 5,00 a R$ 1.000,00.' },
    saq: { lab: 'Valor do saque', out: 'Cai na sua chave Pix', a: 'Valor do saque', t: SAQ, min: 1, max: 5000, pre: [100, 500, 1000, 2000, 3500, 5000], d: 1000, erro: 'Cada saque precisa ser de R$ 1,00 a R$ 5.000,00.' },
    qr:  { lab: 'Valor do QR Code', out: 'Sai do seu saldo', a: 'Valor pago', t: QR, min: 1, max: 5000, pre: [50, 250, 800, 1500, 3000, 5000], d: 250, erro: 'Cada pagamento precisa ser de R$ 1,00 a R$ 5.000,00.' }
  };
  let modo = 'rec';
  const inp = $('valor'), qtd = $('qtd'), sac = $('sacar');
  const num = s => { const v = parseFloat(String(s).replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.')); return isFinite(v) ? v : 0; };
  const line = (a, b, c = '') => `<div class="${c}"><span>${a}</span><b>${b}</b></div>`;
  const saqueTotal = total => {
    let resto = Math.round(total * 100) / 100, fee = 0, n = 0;
    while (resto >= 1) { const p = Math.min(resto, 5000); fee += taxa(SAQ, p); resto = Math.round((resto - p) * 100) / 100; n++; }
    return { fee: Math.round(fee * 100) / 100, n };
  };
  const calc = () => {
    const m = M[modo], v = num(inp.value), fora = v < m.min || v > m.max;
    $('warn').hidden = !(v && fora); $('warn').textContent = m.erro;
    $('olab').textContent = m.out; $('lgA').textContent = m.a;
    $('recOpts').hidden = modo !== 'rec';
    $('month').hidden = true;
    if (!v || fora) { $('oval').textContent = '–'; $('lines').innerHTML = ''; $('sN').style.width = '0'; $('sT').style.width = '0'; return; }
    const f = faixa(m.t, v), t = taxa(m.t, v);
    let L, liq, total;
    if (modo === 'rec') {
      liq = v - t; total = v;
      L = line('Valor da venda', brl(v)) + line(`Taxa (${desc(f)})`, '− ' + brl(t), 'neg') + line('Cai no saldo', brl(liq), sac.checked ? '' : 'tot');
      if (sac.checked) { const s = saqueTotal(liq); L += line('Taxa do saque', '− ' + brl(s.fee), 'neg') + line('Na sua chave Pix', brl(liq - s.fee), 'tot'); liq -= s.fee; }
      const n = Math.max(0, Math.floor(num(qtd.value)));
      if (n > 0) {
        const saldo = (v - t) * n;
        let det = `${n} vendas · ${brl(v * n)} vendidos · ${brl(t * n)} em taxas`, fim = saldo;
        if (sac.checked) { const s = saqueTotal(saldo); fim -= s.fee; det += ` · ${s.n} ${s.n === 1 ? 'saque' : 'saques'} (${brl(s.fee)})`; }
        $('mlab').textContent = sac.checked ? 'Em um mês, na sua chave Pix' : 'Em um mês, no seu saldo';
        $('mval').textContent = brl(fim); $('mdet').textContent = det; $('month').hidden = false;
      }
      $('oval').textContent = brl(liq);
    } else {
      liq = v; total = v + t;
      L = modo === 'saq'
        ? line('Valor do saque', brl(v)) + line('Taxa do saque', '+ ' + brl(t), 'neg') + line('Sai do seu saldo', brl(v + t)) + line('Cai na sua chave Pix', brl(v), 'tot')
        : line('Valor do QR Code', brl(v)) + line('Taxa', '+ ' + brl(t), 'neg') + line('Sai do seu saldo', brl(v + t), 'tot');
      $('oval').textContent = brl(modo === 'qr' ? v + t : v);
    }
    $('lines').innerHTML = L;
    $('sN').style.width = (liq / total * 100) + '%';
    $('sT').style.width = Math.max(1.5, (total - liq) / total * 100) + '%';
  };
  const fmt = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const renderPre = () => { $('pre').innerHTML = M[modo].pre.map(p => `<button type="button" data-v="${p}">${brl(p).replace(',00', '')}</button>`).join(''); };
  $('pre').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { inp.value = fmt(+b.dataset.v); calc(); } });
  $('modes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    modo = b.dataset.m;
    $('modes').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('vlab').textContent = M[modo].lab; inp.value = fmt(M[modo].d);
    renderPre(); calc();
  });
  inp.addEventListener('input', calc); qtd.addEventListener('input', calc); sac.addEventListener('change', calc);
  inp.addEventListener('blur', () => { const v = num(inp.value); if (v) inp.value = fmt(v); });
  renderPre(); calc();

  // Dúvidas
  const faq = [
    ['Quanto custa para receber um Pix?', 'De R$ 5,00 a R$ 99,99 a taxa é fixa de R$ 1,85. De R$ 100,00 a R$ 1.000,00 é 2,49% + R$ 1,85. O simulador acima mostra o valor exato.'],
    ['Quando o dinheiro fica disponível?', 'Na hora. Assim que o Pix é confirmado, o valor aparece no seu saldo.'],
    ['Qual o valor mínimo e máximo por Pix?', 'Cada Pix recebido pode ser de R$ 5,00 a R$ 1.000,00.'],
    ['Como funciona o saque?', 'Você saca para a sua chave Pix a partir de R$ 1,00, até R$ 5.000,00 por saque, com taxa de R$ 1,85 a R$ 12,00 conforme o valor. No início a equipe aprova cada saque. Quando a conta cumpre os requisitos, o saque fica automático.'],
    ['Posso pagar contas com o saldo?', 'Sim. Você paga QR Codes e Pix copia e cola direto do saldo, com taxa de R$ 5,00 a R$ 17,00 conforme o valor.'],
    ['O que é MED?', 'É o Mecanismo Especial de Devolução do Pix, usado quando um cliente contesta um pagamento. Quando uma infração é aberta contra uma venda sua, é cobrada uma taxa de R$ 5,00 e o valor fica bloqueado até a decisão. Você envia sua defesa pelo painel.'],
    ['Link de cobrança e API têm custo?', 'Não. Você paga só as taxas das transações.'],
    ['Tem app?', 'Sim. Abra a FluxPay no navegador do celular e toque em Instalar para ter acesso rápido e alertas de Pix.']
  ];
  $('fq').innerHTML = faq.map((f, i) => `<details${i ? '' : ' open'}><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('');
}
