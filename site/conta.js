// FluxPay - criar conta e entrar
document.documentElement.classList.remove('semjs');
{
  // ===== Configuração =====
  // Coloque aqui os endereços da sua API. Enquanto estiverem vazios, a página
  // funciona em modo demonstração: valida tudo, mas não envia nenhum dado.
  const CONFIG = {
    api: {
      cadastro: '',  // ex.: 'https://api.usepayflux.com.br/cadastro'  (POST JSON)
      login: '',     // ex.: 'https://api.usepayflux.com.br/login'     (POST JSON)
      recuperar: ''  // ex.: 'https://api.usepayflux.com.br/recuperar' (POST JSON)
    },
    painel: 'https://usepayflux.com.br/' // para onde vai depois do login
  };

  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

  // Taxas reais de recebimento: [mín, máx, %, fixo]
  const REC = [[5, 99.99, 0, 1.85], [100, 1000, 0.0249, 1.85]];
  const taxa = v => { const f = REC.find(f => v >= f[0] && v <= f[1] + 1e-9); return f ? Math.round((v * f[2] + f[3]) * 100) / 100 : 0; };

  // ===== Opções =====
  const TICKET = [
    ['ate50', 'Até R$ 50', 'Produtos de entrada', 35, 'Taxa de R$ 1,85 por Pix'],
    ['50a99', 'R$ 50 a R$ 99', 'Ticket baixo', 75, 'Taxa de R$ 1,85 por Pix'],
    ['100a300', 'R$ 100 a R$ 300', 'Ticket médio', 180, '2,49% + R$ 1,85 por Pix'],
    ['300a1000', 'R$ 300 a R$ 1.000', 'Ticket alto', 550, '2,49% + R$ 1,85 por Pix'],
    ['acima1000', 'Acima de R$ 1.000', 'Cada Pix vai até R$ 1.000', 1000, '2,49% + R$ 1,85 por Pix']
  ];
  const FAT = [
    ['comecando', 'Estou começando', 'Ainda sem faturamento', 2000],
    ['ate10', 'Até R$ 10 mil', 'por mês', 6000],
    ['10a50', 'R$ 10 mil a R$ 50 mil', 'por mês', 30000],
    ['50a100', 'R$ 50 mil a R$ 100 mil', 'por mês', 75000],
    ['100a500', 'R$ 100 mil a R$ 500 mil', 'por mês', 250000],
    ['acima500', 'Acima de R$ 500 mil', 'por mês', 600000]
  ];
  const USO = [
    ['receber', 'Receber Pix', 'QR Code e copia e cola'],
    ['link', 'Link de cobrança', 'Vender pelo WhatsApp e redes'],
    ['pagar', 'Pagar QR Code com saldo', 'Contas e fornecedores'],
    ['sacar', 'Sacar para chave Pix', 'Mandar o saldo para o banco'],
    ['api', 'Integrar pela API', 'No meu site ou sistema']
  ];
  const NICHO = [
    ['info', 'Infoprodutos e cursos', 'Cursos, mentorias, e-books'],
    ['ecom', 'E-commerce', 'Loja virtual e produtos físicos'],
    ['serv', 'Serviços', 'Agências, freelas, consultorias'],
    ['assin', 'Assinaturas', 'Comunidades e clubes'],
    ['food', 'Delivery e restaurante', 'Pedidos e balcão'],
    ['outro', 'Outro', 'Conte qual é']
  ];
  const opHTML = (name, list, multi) => list.map(o => `<label class="op${multi ? ' cb' : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${o[0]}"><b>${o[1]}</b><small>${o[2]}</small>${o[4] ? `<em>${o[4]}</em>` : ''}</label>`).join('');
  $('opTicket').innerHTML = opHTML('ticket', TICKET);
  $('opFat').innerHTML = opHTML('fat', FAT);
  $('opUso').innerHTML = opHTML('uso', USO, true);
  $('opNicho').innerHTML = opHTML('nicho', NICHO);

  // ===== Etapas =====
  const NAMES = ['Ticket', 'Faturamento', 'Uso', 'Nicho', 'Seus dados', 'Senha'];
  const form = $('fCriar'), sts = [...form.querySelectorAll('.st')];
  let cur = 0, maxDone = -1;
  $('bars').innerHTML = NAMES.map(() => '<i></i>').join('');
  $('steps').innerHTML = NAMES.map((n, i) => `<li><button type="button" data-i="${i}"><i>${i + 1}</i>${n}</button></li>`).join('');

  const show = i => {
    cur = i;
    sts.forEach((s, k) => s.hidden = k !== i);
    [...$('bars').children].forEach((b, k) => { b.className = k < i || k <= maxDone && k !== i ? 'done' : k === i ? 'on' : ''; });
    [...$('steps').children].forEach((li, k) => { li.className = k === i ? 'on' : k <= maxDone ? 'done' : ''; li.firstChild.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    $('bVoltar').hidden = i === 0;
    $('bNext').innerHTML = i === sts.length - 1 ? 'Criar conta<svg><use href="#ar"/></svg>' : 'Continuar<svg><use href="#ar"/></svg>';
    $('aCriar').hidden = true;
    const f = sts[i].querySelector('input:not([type=radio]):not([type=checkbox])');
    if (f && i >= 4) f.focus({ preventScroll: true });
  };
  $('steps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (i <= maxDone + 1 && i !== cur) show(i); });
  $('bVoltar').addEventListener('click', () => show(cur - 1));

  // ===== Validação =====
  const onlyNum = s => s.replace(/\D/g, '');
  const cpfOk = c => {
    if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
    const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = s * 10 % 11; return r === 10 ? 0 : r; };
    return dv(9) === +c[9] && dv(10) === +c[10];
  };
  const cnpjOk = c => {
    if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
    const dv = n => { const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; let s = 0; for (let i = 0; i < n; i++) s += +c[i] * w[i]; const r = s % 11; return r < 2 ? 0 : 11 - r; };
    return dv(12) === +c[12] && dv(13) === +c[13];
  };
  const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
  const setErr = (input, msg) => {
    const fd = input.closest('.fd'), er = fd.querySelector('.er');
    fd.classList.toggle('bad', !!msg); fd.classList.toggle('good', !msg && input.value.trim() !== '');
    er.textContent = msg || '';
    return !msg;
  };
  const alertBox = (id, msg, kind = '') => { const a = $(id); a.className = 'alert ' + kind; a.textContent = msg; a.hidden = !msg; };

  // Máscaras
  $('doc').addEventListener('input', e => {
    const d = onlyNum(e.target.value).slice(0, 14);
    e.target.value = d.length <= 11
      ? d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      : d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
  });
  $('tel').addEventListener('input', e => {
    const d = onlyNum(e.target.value).slice(0, 11);
    e.target.value = d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3') : d.replace(/(\d{2})(\d{0,4})(\d{0,4})/, (m, a, b, c) => `(${a}) ${b}${c ? '-' + c : ''}`).replace(/[-\s()]+$/, '');
  });

  // Força da senha
  const rules = { len: v => v.length >= 8, let: v => /[A-Za-zÀ-ÿ]/.test(v), num: v => /\d/.test(v), sym: v => /[^A-Za-z0-9À-ÿ]/.test(v) };
  $('senha').addEventListener('input', e => {
    const v = e.target.value; let n = 0;
    $('rules').querySelectorAll('li').forEach(li => { const ok = rules[li.dataset.r](v); li.classList.toggle('ok', ok); if (ok) n++; });
    if (v.length >= 12) n++;
    const pc = Math.min(100, n * 20), cor = pc < 50 ? '#e11d48' : pc < 80 ? '#f59e0b' : '#10b981';
    $('mt').style.width = (v ? Math.max(pc, 10) : 0) + '%'; $('mt').style.background = cor;
  });

  // Mostrar senha
  document.querySelectorAll('.eye').forEach(b => b.addEventListener('click', () => {
    const i = b.parentElement.querySelector('input'), vis = i.type === 'password';
    i.type = vis ? 'text' : 'password';
    b.setAttribute('aria-label', vis ? 'Esconder senha' : 'Mostrar senha');
    b.innerHTML = `<svg><use href="#${vis ? 'eyex' : 'eye'}"/></svg>`;
  }));

  const val = name => form.querySelector(`input[name="${name}"]:checked`)?.value;
  const vals = name => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);

  const check = i => {
    if (i === 0 && !val('ticket')) return alertBox('aCriar', 'Escolha o seu ticket médio para continuar.'), false;
    if (i === 1 && !val('fat')) return alertBox('aCriar', 'Escolha uma faixa de faturamento para continuar.'), false;
    if (i === 2 && !vals('uso').length) return alertBox('aCriar', 'Marque pelo menos uma opção.'), false;
    if (i === 3) {
      if (!val('nicho')) return alertBox('aCriar', 'Escolha o seu nicho para continuar.'), false;
      if (val('nicho') === 'outro') return setErr($('nichoOutro'), $('nichoOutro').value.trim().length < 3 ? 'Conte em poucas palavras o que você vende.' : '');
    }
    if (i === 4) {
      const n = $('nome').value.trim(), d = onlyNum($('doc').value), em = $('email').value, t = onlyNum($('tel').value);
      const a = setErr($('nome'), n.split(/\s+/).length < 2 ? 'Digite nome e sobrenome.' : '');
      const b = setErr($('doc'), !d ? 'Digite seu CPF ou CNPJ.' : d.length <= 11 ? (cpfOk(d) ? '' : 'CPF inválido. Confira os números.') : (cnpjOk(d) ? '' : 'CNPJ inválido. Confira os números.'));
      const c = setErr($('email'), emailOk(em) ? '' : 'Digite um e-mail válido.');
      const e = setErr($('tel'), t.length >= 10 && t.length <= 11 ? '' : 'Digite o WhatsApp com DDD.');
      const ok = a && b && c && e;
      if (!ok) sts[4].querySelector('.bad input')?.focus();
      return ok;
    }
    if (i === 5) {
      const s = $('senha').value;
      const a = setErr($('senha'), !(rules.len(s) && rules.let(s) && rules.num(s)) ? 'A senha precisa de 8 caracteres, com letra e número.' : '');
      const b = setErr($('senha2'), !$('senha2').value ? 'Confirme a sua senha.' : $('senha2').value !== s ? 'As senhas não são iguais.' : '');
      const c = $('termos').checked; $('erTermos').textContent = c ? '' : 'Você precisa aceitar os termos para criar a conta.';
      return a && b && c;
    }
    return true;
  };
  // validar enquanto digita, depois do primeiro erro
  form.addEventListener('input', e => {
    const fd = e.target.closest('.fd');
    if (fd && fd.classList.contains('bad')) check(cur);
    if (e.target.name === 'nicho') $('outroBox').hidden = val('nicho') !== 'outro';
    if (e.target.type === 'radio' || e.target.type === 'checkbox') { $('aCriar').hidden = true; if (e.target.id === 'termos') $('erTermos').textContent = ''; }
    save(); preview();
  });

  // Progresso salvo (sem senha)
  const KEY = 'fluxpay-cadastro';
  const save = () => store.set(KEY, { ticket: val('ticket'), fat: val('fat'), uso: vals('uso'), nicho: val('nicho'), nichoOutro: $('nichoOutro').value, nome: $('nome').value, doc: $('doc').value, email: $('email').value, tel: $('tel').value, cur, maxDone });
  const load = () => {
    const d = store.get(KEY); if (!d) return;
    ['ticket', 'fat', 'nicho'].forEach(k => { const i = d[k] && form.querySelector(`input[name="${k}"][value="${d[k]}"]`); if (i) i.checked = true; });
    (d.uso || []).forEach(v => { const i = form.querySelector(`input[name="uso"][value="${v}"]`); if (i) i.checked = true; });
    ['nichoOutro', 'nome', 'doc', 'email', 'tel'].forEach(k => { if (d[k]) $(k).value = d[k]; });
    $('outroBox').hidden = d.nicho !== 'outro';
    maxDone = Math.min(d.maxDone ?? -1, 4); cur = Math.min(d.cur || 0, maxDone + 1);
  };

  const busy = (btn, on, label) => { btn.disabled = on; if (on) { btn.dataset.l = btn.innerHTML; btn.innerHTML = `<span class="spin"></span>${label}`; } else if (btn.dataset.l) btn.innerHTML = btn.dataset.l; };
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let data = {}; try { data = await r.json(); } catch {}
    if (!r.ok) throw new Error(data.message || data.erro || `Erro ${r.status}`);
    return data;
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!check(cur)) return;
    maxDone = Math.max(maxDone, cur);
    if (cur < sts.length - 1) { show(cur + 1); save(); return; }
    const dados = {
      ticket: val('ticket'), faturamento: val('fat'), uso: vals('uso'), nicho: val('nicho'),
      nichoOutro: val('nicho') === 'outro' ? $('nichoOutro').value.trim() : '',
      nome: $('nome').value.trim(), documento: onlyNum($('doc').value), email: $('email').value.trim(), whatsapp: onlyNum($('tel').value),
      senha: $('senha').value
    };
    const b = $('bNext');
    if (!CONFIG.api.cadastro) { done(dados, true); return; }
    busy(b, true, 'Enviando…');
    try { await post(CONFIG.api.cadastro, dados); done(dados, false); }
    catch (err) { alertBox('aCriar', 'Não foi possível enviar o cadastro: ' + err.message + '. Tente de novo.', 'err'); }
    finally { busy(b, false); }
  });

  const done = (d, demo) => {
    store.del(KEY);
    const lab = (list, v) => (list.find(o => o[0] === v) || [, v])[1];
    const rows = [['Nome', d.nome], ['E-mail', d.email], ['Ticket médio', lab(TICKET, d.ticket)], ['Faturamento', lab(FAT, d.faturamento)], ['Nicho', d.nicho === 'outro' ? d.nichoOutro : lab(NICHO, d.nicho)], ['Uso', d.uso.map(u => lab(USO, u)).join(', ')]];
    $('sum').innerHTML = rows.map(r => `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('');
    $('hOk').textContent = demo ? 'Cadastro pronto' : 'Cadastro enviado!';
    $('okTxt').textContent = demo
      ? 'Modo demonstração: tudo foi validado, mas nenhum dado foi enviado. Para enviar de verdade, coloque o endereço da sua API em conta.js (CONFIG.api.cadastro).'
      : 'A equipe vai analisar e liberar a sua conta. Você recebe o aviso por e-mail e WhatsApp.';
    route('ok');
  };

  // ===== Entrar =====
  try { const em = store.get('fluxpay-lembrar'); if (em) { $('lEmail').value = em; $('lembrar').checked = true; } } catch {}
  $('fEntrar').addEventListener('submit', async e => {
    e.preventDefault();
    const l = $('lEmail').value.trim(), s = $('lSenha').value, d = onlyNum(l);
    const a = setErr($('lEmail'), !l ? 'Digite seu e-mail, CPF ou CNPJ.' : (emailOk(l) || cpfOk(d) || cnpjOk(d)) ? '' : 'Digite um e-mail, CPF ou CNPJ válido.');
    const b = setErr($('lSenha'), s ? '' : 'Digite sua senha.');
    if (!a || !b) return;
    $('lembrar').checked ? store.set('fluxpay-lembrar', l) : store.del('fluxpay-lembrar');
    if (!CONFIG.api.login) { alertBox('aEntrar', 'Modo demonstração: os dados estão válidos, mas nada foi enviado. Para entrar de verdade, coloque o endereço da sua API em conta.js (CONFIG.api.login).'); return; }
    const btn = $('bEntrar'); busy(btn, true, 'Entrando…');
    try { const r = await post(CONFIG.api.login, { login: l, senha: s }); alertBox('aEntrar', 'Tudo certo! Abrindo o seu painel…', 'ok'); location.href = r.redirect || CONFIG.painel; }
    catch (err) { alertBox('aEntrar', 'Não foi possível entrar: ' + err.message, 'err'); }
    finally { busy(btn, false); }
  });
  $('fEntrar').addEventListener('input', e => { const fd = e.target.closest('.fd'); if (fd?.classList.contains('bad')) setErr(e.target, ''); });

  // ===== Recuperar senha =====
  $('fRec').addEventListener('submit', async e => {
    e.preventDefault();
    if (!setErr($('rEmail'), emailOk($('rEmail').value) ? '' : 'Digite um e-mail válido.')) return;
    if (!CONFIG.api.recuperar) { alertBox('aRec', 'Modo demonstração: o e-mail está válido, mas nada foi enviado. Coloque o endereço da sua API em conta.js (CONFIG.api.recuperar).'); return; }
    const btn = $('bRec'); busy(btn, true, 'Enviando…');
    try { await post(CONFIG.api.recuperar, { email: $('rEmail').value.trim() }); alertBox('aRec', 'Se existir uma conta com esse e-mail, o link chega em alguns minutos. Confira também o spam.', 'ok'); }
    catch (err) { alertBox('aRec', 'Não foi possível enviar: ' + err.message, 'err'); }
    finally { busy(btn, false); }
  });

  // ===== Rotas (#criar, #entrar, #recuperar) =====
  const V = { criar: 'vCriar', entrar: 'vEntrar', recuperar: 'vRec', ok: 'vOk' };
  const route = r => {
    r = V[r] ? r : 'criar';
    Object.entries(V).forEach(([k, id]) => $(id).hidden = k !== r);
    const login = r === 'entrar' || r === 'recuperar';
    $('lpT').innerHTML = login ? 'Bem-vindo<br><span class="g">de volta.</span>' : 'Sua conta Pix<br><span class="g">começa aqui.</span>';
    $('lpL').textContent = login ? 'Entre para acompanhar suas vendas, cobrar, pagar QR Codes e sacar para a sua chave Pix.' : 'Responda algumas perguntas, crie sua senha e envie o cadastro. A equipe analisa e libera a sua conta.';
    document.title = login ? 'FluxPay entrar' : 'FluxPay criar conta';
    if (r === 'criar') show(cur);
    if (r === 'entrar') setTimeout(() => $(($('lEmail').value ? 'lSenha' : 'lEmail')).focus({ preventScroll: true }), 50);
    scrollTo(0, 0);
  };
  addEventListener('hashchange', () => route(location.hash.slice(1)));

  // ===== Prévia do painel =====
  const S = { saldo: 0 };
  const tk = () => (TICKET.find(t => t[0] === val('ticket')) || [, , , 120])[3];
  const preview = () => {
    const t = TICKET.find(o => o[0] === val('ticket')), f = FAT.find(o => o[0] === val('fat')), n = NICHO.find(o => o[0] === val('nicho'));
    const set = (id, v) => { $(id).textContent = v || '—'; $(id).parentElement.classList.toggle('on', !!v); };
    set('tTicket', t && t[1]); set('tFat', f && f[1]); set('tNicho', n && (n[0] === 'outro' ? ($('nichoOutro').value.trim() || 'Outro') : n[1]));
    if (t && f) {
      const vendas = Math.max(1, Math.round(f[3] / t[3])), fee = taxa(Math.min(t[3], 1000)) * vendas;
      $('estV').textContent = '≈ ' + brl(fee);
      $('estD').textContent = `${vendas.toLocaleString('pt-BR')} vendas de ${brl(t[3])} · ${(fee / f[3] * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do faturamento`;
      $('est').hidden = false;
    } else $('est').hidden = true;
  };
  const countTo = (el, from, to) => {
    if (calm) { el.textContent = brl(to); return; }
    const t0 = performance.now(), tick = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = brl(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const stack = $('stack'), live = [];
  let ped = 4820, seed = 3;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const lay = () => live.forEach((el, i) => { el.style.opacity = [1, .55, .25][i] ?? 0; el.style.transform = `translateY(${i * 56}px) scale(${1 - i * .04})`; el.style.zIndex = 5 - i; el.querySelector('.ag')?.remove(); if (!i) el.insertAdjacentHTML('beforeend', '<span class="ag">agora</span>'); });
  const pix = () => {
    const m = tk(), v = Math.round(Math.min(1000, Math.max(5, m * (0.7 + rnd() * 0.6))) * 10) / 10, fee = taxa(v), net = v - fee;
    const el = document.createElement('div'); el.className = 'tst';
    el.innerHTML = `<span class="ic"><svg><use href="#ck"/></svg></span><div><b>Pix aprovado</b><small>Pedido #${++ped}</small></div><div class="v"><b>+ ${brl(net)}</b><small>taxa ${brl(fee)}</small></div>`;
    el.style.opacity = 0; el.style.transform = 'translateY(-20px) scale(.96)';
    stack.prepend(el); live.unshift(el);
    requestAnimationFrame(() => requestAnimationFrame(lay));
    if (live.length > 3) { const o = live.pop(); o.style.opacity = 0; setTimeout(() => o.remove(), 600); }
    const o = S.saldo; S.saldo += net; countTo($('pSaldo'), o, S.saldo);
    $('pSaldo').parentElement.classList.remove('bump'); void $('pSaldo').offsetWidth; $('pSaldo').parentElement.classList.add('bump');
  };

  // Início
  load();
  preview();
  route(location.hash.slice(1));
  pix(); pix(); pix();
  if (!calm) setInterval(pix, 2800);
}
