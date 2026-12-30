{
const L = window.LOJA, $ = s => document.querySelector(s), KEY = 'menue-demo-' + L.id;
const brl = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const sem = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ic = { busca:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>', x:'<path d="M5 5l14 14M19 5 5 19"/>', volta:'<path d="M15 5l-7 7 7 7"/>', ok:'<path d="M4 13l5 5L20 6"/>', imp:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>', ped:'<path d="M4 6h16M4 12h16M4 18h10"/>', card:'<path d="M4 20h4L19 9l-4-4L4 16z"/>', loja:'<path d="M3 10l9-6 9 6v10H3z"/><path d="M9 20v-6h6v6"/>' };
const svg = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ic[n]}</svg>`;
const img = (f, c = '') => f ? `<img class="${c}" src="img/${f}.jpg" alt="" loading="lazy">` : '';

const zero = () => ({ sacola: [], entrega: true, pay: 'Pix', nome: '', end: '', obs: '', pedidos: [], n: 1, off: {}, dif: {}, cor: L.cor, aberta: true });
let S = zero();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
let U = { cli: 'menu', item: null, op: 0, q: 1, dono: 'pedidos', fase: 0, com: null, busca: '', ult: null, novo: 0 };
const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---------- regras ----------
const it = id => L.itens.find(i => i.id === id);
const preco = (i, op = 0) => (i.opcoes ? i.opcoes[op][1] : i.preco) + (S.dif[i.id] || 0);
const minimo = i => i.opcoes ? Math.min(...i.opcoes.map((_, k) => preco(i, k))) : preco(i);
const varia = i => i.opcoes && new Set(i.opcoes.map(o => o[1])).size > 1;
const ativos = () => L.itens.filter(i => !S.off[i.id]);
const rotulo = i => (i.grupo === 'Temakis' && !/temaki/i.test(i.nome) ? 'Temaki ' + i.nome : i.nome);
const linhas = () => S.sacola.filter(l => !S.off[l.id]).map(l => { const i = it(l.id); return { ...l, nome: rotulo(i), op: i.opcoes ? i.opcoes[l.op][0] : '', val: preco(i, l.op) * l.q }; });
const total = ls => ls.reduce((s, l) => s + l.val, 0);
const hora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const texto = p => `*Pedido nº ${p.n}* (${p.nome})\n` + p.itens.map(l => `${l.q}x ${l.nome}${l.op ? ' (' + l.op + ')' : ''}: ${brl(l.val)}`).join('\n') + `\n\n${p.onde}\nPagamento: ${p.pay}` + (p.obs ? `\nObs.: ${p.obs}` : '') + `\n*Total: ${brl(p.total)}*` + (p.entrega ? '\n(taxa de entrega a combinar)' : '');

function plim() {
  try {
    const A = plim.a ||= new AudioContext(), t = A.currentTime;
    [784, 1047].forEach((f, k) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, t + k * .13); g.gain.exponentialRampToValueAtTime(.16, t + k * .13 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + k * .13 + .6); o.connect(g).connect(A.destination); o.start(t + k * .13); o.stop(t + k * .13 + .65); });
  } catch {}
}

// ---------- cliente ----------
const linhaItem = i => `<button class="it" data-item="${i.id}"><span><strong>${esc(i.nome)}</strong><small>${esc(i.desc)}</small>${varia(i) ? '<em>a partir de </em>' : ''}<b>${brl(minimo(i))}</b></span>${img(i.foto)}</button>`;
function lista() {
  const t = sem(U.busca.trim());
  if (t) {
    const r = ativos().filter(i => sem([i.nome, i.grupo, i.desc, ...(i.opcoes || []).map(o => o[0])].join(' ')).includes(t));
    return r.length ? `<h2>${r.length} ${r.length > 1 ? 'pratos' : 'prato'}</h2>` + r.map(linhaItem).join('') : '<p class="nada"><strong>Nenhum prato encontrado</strong>Tente outra palavra.</p>';
  }
  const pr = ativos().filter(i => i.de && i.de > preco(i));
  return (pr.length ? `<h2 data-sec="Promoções">Promoções</h2><div class="lado promos">${pr.map(i => `<button class="promo" data-item="${i.id}">${img(i.foto)}<span><strong>${esc(i.nome)}</strong><del>${brl(i.de)}</del><b>${brl(preco(i))}</b></span></button>`).join('')}</div>` : '')
    + L.grupos.map(g => { const r = ativos().filter(i => i.grupo === g); return r.length ? `<h2 data-sec="${g}">${g}</h2>${r.map(linhaItem).join('')}` : ''; }).join('');
}
const barra = () => { const ls = linhas(), q = ls.reduce((s, l) => s + l.q, 0); return q ? `<button class="barra" data-ir="sacola"><i>${q}</i>Ver sacola<b>${brl(total(ls))}</b></button>` : ''; };
const abas = () => { const g = [...new Set(ativos().map(i => i.grupo))]; return ['Promoções', ...L.grupos.filter(x => g.includes(x))].map((x, k) => `<button data-aba="${x}" aria-current="${!k}">${x}</button>`).join(''); };

function cliente() {
  const el = $('#cliente'); el.style.setProperty('--cor', S.cor); el.classList.add('cliente');
  const pos = U.cli === 'menu' && el.dataset.tela === 'menu' ? el.querySelector('.rola')?.scrollTop : 0;
  if (U.cli === 'menu') {
    el.innerHTML = `<div class="rola"><div class="capa" style="background-image:url(${L.capa})"></div>
      <div class="perfil"><div class="lg"><img src="${L.logo}" alt=""></div><h1>${L.nome}</h1><p class="${S.aberta ? '' : 'fechada'}"><span class="bola"></span>${S.aberta ? 'Aberta agora' : 'Fechada agora'}, ${L.cidade}</p></div>
      <label class="busca">${svg('busca')}<input id="busca" type="search" placeholder="Buscar prato" aria-label="Buscar prato" autocomplete="off" value="${esc(U.busca)}"></label>
      <div class="lado abas">${abas()}</div><div id="lista">${lista()}</div><p class="aviso">${L.aviso}<br>Cardápio feito com Menuê, um produto Jubá.</p></div><div id="lugar">${barra()}</div>`;
    const r = el.querySelector('.rola'); r.scrollTop = pos || 0;
    r.onscroll = () => { let a = 'Promoções'; const y = r.getBoundingClientRect().top + 70; el.querySelectorAll('[data-sec]').forEach(h => { if (h.getBoundingClientRect().top <= y) a = h.dataset.sec; }); if (a !== r.dataset.a) { r.dataset.a = a; el.querySelectorAll('.abas button').forEach(b => { const on = b.dataset.aba === a; b.setAttribute('aria-current', on); if (on) b.parentNode.scrollTo({ left: b.offsetLeft - 20, behavior: 'smooth' }); }); } };
  } else if (U.cli === 'sacola') {
    const ls = linhas(), t = total(ls);
    el.innerHTML = `<div class="cab"><button class="volta" data-ir="menu" aria-label="Voltar ao cardápio">${svg('volta')}</button><h2>Sua sacola</h2></div>
      <div class="rola"><div class="corpo">${ls.map(l => `<div class="ln"><span><strong>${esc(l.nome)}</strong>${l.op ? `<small>${esc(l.op)}</small>` : ''}<b>${brl(l.val)}</b></span><div class="qtd"><button data-q="-1" data-k="${l.k}" aria-label="Tirar um">−</button><span>${l.q}</span><button data-q="1" data-k="${l.k}" aria-label="Pôr mais um">+</button></div></div>`).join('') || '<p class="nada"><strong>Sua sacola está vazia</strong>Volte ao cardápio e escolha um prato.</p>'}
      ${ls.length ? `<h3>Como você quer receber</h3><div class="duo"><button data-ent="1" aria-pressed="${S.entrega}">Entrega</button><button data-ent="0" aria-pressed="${!S.entrega}">Retirar</button></div>
      <label class="campo">Seu nome<input id="nome" value="${esc(S.nome)}" maxlength="40" autocomplete="off" placeholder="Ex.: Ana"></label>
      ${S.entrega ? `<label class="campo">Endereço<input id="end" value="${esc(S.end)}" maxlength="90" autocomplete="off" placeholder="Rua, número e bairro"></label>` : ''}
      <label class="campo">Observação<input id="obs" value="${esc(S.obs)}" maxlength="120" autocomplete="off" placeholder="Ex.: sem cebolinha"></label>
      <h3>Pagamento</h3>${['Pix', 'Cartão', 'Dinheiro'].map(p => `<label class="op"><input type="radio" name="pay" value="${p}" ${S.pay === p ? 'checked' : ''}>${p}</label>`).join('')}
      <div style="margin-top:18px">${S.entrega ? '<div class="soma"><span>Taxa de entrega</span><span>A combinar</span></div>' : ''}<div class="soma t"><span>Total</span><span>${brl(t)}</span></div></div>` : ''}</div></div>
      ${ls.length ? `<div class="pe"><button class="vai" id="enviar" ${S.aberta ? '' : 'disabled'}>${S.aberta ? 'Enviar pedido' : 'A loja está fechada'}</button></div>` : ''}`;
  } else {
    const p = U.ult;
    el.innerHTML = `<div class="rola"><div class="ok"><div>${svg('ok')}</div><h2>Pedido enviado!</h2><p>O pedido nº ${p.n} já apareceu no painel do dono. É uma demonstração: nada foi enviado pra loja.</p></div>
      <div class="zap"><b>Assim chega no WhatsApp da loja</b><pre>${esc(texto(p)).replace(/\*(.+?)\*/g, '<strong>$1</strong>')}</pre></div></div>
      <div class="pe" style="flex-direction:column;gap:2px"><button class="vai so-cel" data-lado="dono" style="flex:none">Ver como o dono recebe</button><button class="link" data-ir="menu">Fazer outro pedido</button></div>`;
  }
  el.dataset.tela = U.cli;
  if (U.item) abreFolha();
}
function abreFolha() {
  const i = U.item, o = i.opcoes, f = o?.[U.op][2] || i.foto, v = document.createElement('div');
  v.className = 'veu'; v.innerHTML = `<div class="folha" role="dialog" aria-modal="true" aria-label="${esc(i.nome)}"><button class="x" data-fecha aria-label="Fechar">${svg('x')}</button><div class="rola">${img(f, 'foto')}<div class="txt"><h3>${esc(rotulo(i))}</h3><p>${esc(i.desc)}</p>${o ? '<div style="margin-top:10px">' + o.map((x, k) => `<label class="op"><input type="radio" name="op" value="${k}" ${k === U.op ? 'checked' : ''}>${esc(x[0])}<b>${brl(preco(i, k))}</b></label>`).join('') + '</div>' : ''}</div></div>
    <div class="pe"><div class="qtd"><button data-fq="-1" aria-label="Menos">−</button><span id="fq">${U.q}</span><button data-fq="1" aria-label="Mais">+</button></div><button class="vai" id="add"></button></div></div>`;
  $('#cliente').append(v); valor(); v.querySelector('.x').focus({ preventScroll: true });
}
const valor = () => { $('#fq').textContent = U.q; $('#add').textContent = 'Adicionar ' + brl(preco(U.item, U.op) * U.q); };
const fecha = () => { const id = U.item?.id; U.item = null; $('#cliente .veu')?.remove(); $(`#cliente [data-item="${id}"]`)?.focus({ preventScroll: true }); };

// ---------- dono ----------
const FASES = [['Novos', 'Aceitar pedido'], ['Preparando', 'Pedido pronto'], ['Prontos', 'Concluir']];
function dono() {
  const el = $('#dono'), pos = el.dataset.aba === U.dono ? el.querySelector('.rola')?.scrollTop : 0, novos = S.pedidos.filter(p => p.fase === 0).length;
  let h;
  if (U.dono === 'pedidos') {
    const r = S.pedidos.filter(p => p.fase === U.fase), feitos = S.pedidos.filter(p => p.fase > 0);
    h = `<div class="dt"><div class="l1"><strong>${L.nome}</strong><button class="st ${S.aberta ? '' : 'fechada'}" data-abre aria-pressed="${S.aberta}"><span class="bola"></span>${S.aberta ? 'Aberta' : 'Fechada'}</button></div>
      <div class="num"><div><span>Pedidos esperando você</span><div class="g">${novos}</div></div><div><span>Aceitos</span><b>${feitos.length}</b></div><div><span>Vendido</span><b>${brl(feitos.reduce((s, p) => s + p.total, 0))}</b></div></div></div>
      <div class="dab">${FASES.map((f, k) => `<button data-fase="${k}" aria-pressed="${k === U.fase}">${f[0]} ${S.pedidos.filter(p => p.fase === k).length}</button>`).join('')}</div>
      <div class="rola">${r.map(p => `<article class="pd ${p.n === U.novo ? 'novo' : ''}"><div class="a"><strong>Nº ${p.n}, ${esc(p.nome)}</strong><span>${hora(p.t)}</span></div><ul>${p.itens.map(l => `<li><b>${l.q}x</b> ${esc(l.nome)}${l.op ? ' (' + esc(l.op) + ')' : ''}</li>`).join('')}${p.obs ? `<li><b>Obs.:</b> ${esc(p.obs)}</li>` : ''}</ul><div class="b"><span>${esc(p.onde)}</span><b>${p.pay} ${brl(p.total)}</b></div><div class="c"><button class="imp" data-com="${p.n}">${svg('imp')}Comanda</button><button class="vai lar" data-anda="${p.n}">${FASES[p.fase][1]}</button></div></article>`).join('') || `<p class="nada"><strong>${['Nenhum pedido novo', 'Nada no preparo', 'Nenhum pedido pronto'][U.fase]}</strong>${U.fase ? 'Os pedidos vão andando de aba conforme você avança.' : 'Faça um pedido no lado do cliente e ele aparece aqui na hora.'}</p>`}</div>`;
    U.novo = 0;
  } else if (U.dono === 'cardapio') {
    h = `<div class="tit"><h2>Cardápio</h2><p>Mude o preço ou desligue o que acabou. O cliente vê na hora.</p></div><div class="rola">${L.grupos.map(g => `<div class="gr">${g}</div>` + L.itens.filter(i => i.grupo === g).map(i => `<div class="ed ${S.off[i.id] ? 'off' : ''}"><span>${esc(i.nome)}</span><label>R$<input id="p${i.id}" data-preco="${i.id}" inputmode="decimal" aria-label="Preço de ${esc(i.nome)}" value="${(minimo(i) / 100).toFixed(2).replace('.', ',')}"></label><button class="sw" role="switch" aria-checked="${!S.off[i.id]}" aria-label="${esc(i.nome)} disponível" data-off="${i.id}"></button></div>`).join('')).join('')}</div>`;
  } else {
    h = `<div class="tit"><h2>Sua loja</h2><p>O que você muda aqui aparece pro cliente na hora.</p></div><div class="rola"><div class="lj"><h3>Cor da loja</h3><p>Botões e destaques do cardápio</p><div class="cores">${[['Vermelho Faveral', L.cor], ['Laranja', '#B8430F'], ['Verde', '#1F5A3E'], ['Azul', '#1E3A5F'], ['Preto', '#2B2B2B']].map(([n, c]) => `<button data-cor="${c}" aria-pressed="${c === S.cor}" aria-label="${n}" style="background:${c}"></button>`).join('')}</div></div>
      <div class="lj" style="display:flex;align-items:center;gap:12px"><div style="flex:1"><h3>Loja aberta</h3><p>Fechada, ninguém consegue enviar pedido</p></div><button class="sw" role="switch" aria-checked="${S.aberta}" aria-label="Loja aberta" data-abre></button></div>
      <div class="lj"><h3>Loja de demonstração</h3><p>Montada pela Jubá pra mostrar o Menuê funcionando. Os pedidos ficam só neste aparelho.</p></div></div>`;
  }
  el.innerHTML = h + `<nav class="nav" aria-label="Painel">${[['pedidos', 'ped', 'Pedidos'], ['cardapio', 'card', 'Cardápio'], ['loja', 'loja', 'Loja']].map(([k, i, n]) => `<button data-pg="${k}" aria-current="${k === U.dono}">${svg(i)}${n}</button>`).join('')}</nav>`;
  el.dataset.aba = U.dono; el.querySelector('.rola').scrollTop = pos || 0;
  const s = $('#selo'); s.hidden = !novos; s.textContent = novos;
  if (U.com) {
    const p = U.com, v = document.createElement('div'); v.className = 'veu';
    v.innerHTML = `<div class="com" role="dialog" aria-modal="true" aria-label="Comanda do pedido ${p.n}"><h3>${L.nome}</h3><p style="text-align:center">Pedido nº ${p.n}, ${hora(p.t)}</p><hr>${p.itens.map(l => `<div><span>${l.q}x ${esc(l.nome)}${l.op ? ' (' + esc(l.op) + ')' : ''}</span><span>${(l.val / 100).toFixed(2).replace('.', ',')}</span></div>`).join('')}${p.obs ? `<hr>OBS: ${esc(p.obs)}` : ''}<hr>${esc(p.nome)}<br>${esc(p.onde)}<br>Pagamento: ${p.pay}<hr><div style="font-size:17px"><b>TOTAL</b><b>${brl(p.total)}</b></div><button class="link" data-fcom>Fechar</button></div>`;
    el.append(v); v.querySelector('button').focus({ preventScroll: true });
  }
}
const lado = l => { $('#app').dataset.lado = l; document.querySelectorAll('#troca button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lado === l)); };
const tudo = () => { salva(); cliente(); dono(); };

// ---------- toques ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset;
  if (!b) { if (e.target.classList.contains('veu')) { if (U.com) { U.com = null; dono(); } else fecha(); } return; }
  if (b.id === 'zera') { S = zero(); U = { ...U, cli: 'menu', item: null, dono: 'pedidos', fase: 0, com: null, busca: '' }; lado('cliente'); tudo(); $('#cliente .rola').scrollTop = 0; }
  else if (d.lado) lado(d.lado);
  else if (d.item) { U.item = it(+d.item); U.op = 0; U.q = 1; abreFolha(); }
  else if ('fecha' in d) fecha();
  else if (d.fq) { U.q = Math.max(1, U.q + +d.fq); valor(); }
  else if (b.id === 'add') {
    const k = U.item.id + '-' + U.op, l = S.sacola.find(x => x.k === k);
    l ? l.q += U.q : S.sacola.push({ k, id: U.item.id, op: U.op, q: U.q });
    fecha(); salva(); $('#lugar').innerHTML = barra(); $('.barra').classList.add('pula');
  }
  else if (d.ir) { U.cli = d.ir; cliente(); }
  else if (d.aba) { if (U.busca) { U.busca = ''; cliente(); } const h = $(`#cliente [data-sec="${d.aba}"]`), q = $('#cliente .rola'); if (h) q.scrollTo({ top: h.getBoundingClientRect().top - q.getBoundingClientRect().top + q.scrollTop - 48, behavior: 'smooth' }); }
  else if (d.q) { const l = S.sacola.find(x => x.k === d.k); l.q += +d.q; if (!l.q) S.sacola = S.sacola.filter(x => x !== l); salva(); const y = $('#cliente .rola').scrollTop; cliente(); $('#cliente .rola').scrollTop = y; }
  else if (d.ent) { S.entrega = d.ent === '1'; salva(); const y = $('#cliente .rola').scrollTop; cliente(); $('#cliente .rola').scrollTop = y; }
  else if (b.id === 'enviar') {
    const ls = linhas().map(({ nome, op, q, val }) => ({ nome, op, q, val }));
    const p = { n: S.n++, t: Date.now(), nome: S.nome.trim() || 'Cliente', itens: ls, total: total(ls), entrega: S.entrega, onde: S.entrega ? 'Entrega: ' + (S.end.trim() || 'endereço a confirmar') : 'Retirada no balcão', pay: S.pay, obs: S.obs.trim(), fase: 0 };
    S.pedidos.unshift(p); S.sacola = []; S.obs = ''; U.ult = p; U.cli = 'ok'; U.dono = 'pedidos'; U.fase = 0; U.novo = p.n; U.com = null; tudo(); plim();
  }
  else if (d.pg) { U.dono = d.pg; dono(); }
  else if (d.fase) { U.fase = +d.fase; dono(); }
  else if (d.anda) { const p = S.pedidos.find(x => x.n === +d.anda); p.fase++; salva(); dono(); }
  else if (d.com) { U.com = S.pedidos.find(x => x.n === +d.com); dono(); }
  else if ('fcom' in d) { U.com = null; dono(); }
  else if ('abre' in d) { S.aberta = !S.aberta; tudo(); }
  else if (d.off) { S.off[d.off] ? delete S.off[d.off] : S.off[d.off] = 1; tudo(); }
  else if (d.cor) { S.cor = d.cor; tudo(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'busca') { U.busca = t.value; $('#lista').innerHTML = lista(); }
  else if (['nome', 'end', 'obs'].includes(t.id)) { S[t.id] = t.value; salva(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'pay') { S.pay = t.value; salva(); }
  else if (t.name === 'op') { U.op = +t.value; const f = U.item.opcoes[U.op][2] || U.item.foto, m = $('.folha .foto'); if (m && f) m.src = `img/${f}.jpg`; valor(); }
  else if (t.dataset.preco) { const i = it(+t.dataset.preco), v = Math.round(parseFloat(t.value.replace(/\./g, m => t.value.includes(',') ? '' : m).replace(',', '.')) * 100); if (v > 0) S.dif[i.id] = (S.dif[i.id] || 0) + v - minimo(i); tudo(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (U.com) { U.com = null; dono(); } else if (U.item) fecha(); } });

cliente(); dono();
}
