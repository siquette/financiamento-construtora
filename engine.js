/* Motor de cálculo: mesmas contas da planilha, sem tela.
   Datas = dias inteiros desde 1970 (UTC), para não ter erro de fuso. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.Motor = f(); })(this, function () {
  'use strict';
  const DIA = 864e5, SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const deISO = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) / DIA : null; };
  const paraISO = d => d == null ? '' : new Date(d * DIA).toISOString().slice(0, 10);
  const ano = d => new Date(d * DIA).getUTCFullYear();
  const semana = d => new Date(d * DIA).getUTCDay();
  const num = x => typeof x === 'number' && isFinite(x) ? x : 0;
  const tem = x => typeof x === 'number' && isFinite(x);
  const soma = (l, f) => l.reduce((a, x) => a + num(f ? f(x) : x), 0);

  // EDATE do Excel: soma meses e, se o dia não existe no mês, usa o último dia
  function maisMeses(d, n) {
    const t = new Date(d * DIA), y = t.getUTCFullYear(), m = t.getUTCMonth() + n;
    const ult = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Date.UTC(y, m, Math.min(t.getUTCDate(), ult)) / DIA;
  }
  // ROUND do Excel: meio centavo sobe, sem o erro do ponto flutuante (1,005 vira 1,01)
  const cent = v => Math.sign(v) * Math.round(Number((Math.abs(v) * 100).toPrecision(15))) / 100;

  // ---------- Feriados ----------
  function pascoa(y) { // algoritmo de Meeus/Butcher
    const a = y % 19, b = y / 100 | 0, c = y % 100, d = b >> 2, e = b % 4, f = (b + 8) / 25 | 0, g = (b - f + 1) / 3 | 0,
      h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451 | 0,
      q = h + l - 7 * m + 114;
    return Date.UTC(y, (q / 31 | 0) - 1, q % 31 + 1) / DIA;
  }
  const FIXOS = [['01-01', 'Confraternização Universal', 'Nacional', 1], ['01-25', 'Aniversário de São Paulo', 'Municipal', 0],
    ['04-21', 'Tiradentes', 'Nacional', 1], ['05-01', 'Dia do Trabalho', 'Nacional', 1], ['07-09', 'Revolução Constitucionalista (SP)', 'Estadual', 0],
    ['09-07', 'Independência', 'Nacional', 1], ['10-12', 'Nossa Senhora Aparecida', 'Nacional', 1], ['11-02', 'Finados', 'Nacional', 1],
    ['11-15', 'Proclamação da República', 'Nacional', 1], ['11-20', 'Consciência Negra', 'Nacional', 1], ['12-25', 'Natal', 'Nacional', 1],
    ['12-31', 'Último dia do ano (bancos sem atendimento)', 'Bancário', 1]];
  const MOVEIS = [[-48, 'Carnaval (segunda)', 'Bancário'], [-47, 'Carnaval (terça)', 'Bancário'], [-2, 'Sexta-feira Santa', 'Nacional'], [60, 'Corpus Christi', 'Bancário']];
  function feriadosDoAno(y) {
    const p = pascoa(y);
    return FIXOS.map(f => ({ d: deISO(y + '-' + f[0]), nome: f[1], tipo: f[2], adia: !!f[3] }))
      .concat(MOVEIS.map(f => ({ d: p + f[0], nome: f[1], tipo: f[2], adia: true }))).sort((a, b) => a.d - b.d);
  }
  // fer = { meus:[{data,nome,tipo,adia}], troca:{'2026-01-25':true} }
  function calendario(fer, de, ate) {
    const m = new Map(), troca = (fer && fer.troca) || {};
    for (const x of (fer && fer.meus) || []) { const d = deISO(x.data); if (d != null && x.adia !== false && !m.has(d)) m.set(d, x.tipo || ''); }
    for (let y = de; y <= ate; y++) for (const x of feriadosDoAno(y)) {
      const t = troca[paraISO(x.d)], adia = t === undefined ? x.adia : t;
      if (adia && !m.has(x.d)) m.set(x.d, x.tipo);
    }
    return m;
  }
  const caiEm = (d, cal) => { const s = semana(d); return s === 6 ? 'Sábado' : s === 0 ? 'Domingo' : cal.has(d) ? (cal.get(d) === 'Bancário' ? 'Sem banco' : 'Feriado') : 'Dia útil'; };
  const pagarAte = (d, cal) => { while (semana(d) === 0 || semana(d) === 6 || cal.has(d)) d++; return d; };

  // ---------- Contrato ----------
  // A mensal sai do preço corrigido pelo INCC, menos tudo o que já tem dono, dividido pela quantidade.
  function contrato(c) {
    const passos = []; let p = num(c.preco);
    for (let i = 0; i < 6; i++) { const f = (c.incc || [])[i]; p = cent(p * (tem(f) ? f : 1)); if (tem(f)) passos.push({ mes: i + 1, fator: f, preco: p }); }
    const outras = soma(c.outras || [], o => o && o.valor), anuais = num(c.anuaisQtd) * num(c.anuaisValor), resto = p - num(c.caixa) - anuais - outras, q = num(c.mensaisQtd);
    const calc = q > 0 ? cent(resto / q) : 0, somaCor = num(c.entValor) + num(c.corQtd) * num(c.corValor) + num(c.ultValor);
    const ps = (c.pessoas || []).slice(0, num(c.n)), algum = (c.pessoas || []).some(x => tem(x.pct));
    return { passos, corrigido: p, anuais, outras, resto, calc, mensal: tem(c.mensaisValor) ? c.mensaisValor : calc, fixa: tem(c.mensaisValor), somaCor, difCor: tem(c.corTotal) ? c.corTotal - somaCor : 0, somaPct: algum ? soma(ps, x => x.pct) : 1 };
  }

  // ---------- Cronograma ----------
  // O código (id) diz de qual parcela se trata. Assim a marca de pago acompanha a parcela, mesmo se as datas mudarem.
  const GRUPOS = ['Corretagem', 'Construtora: anuais', 'Construtora: mensais', 'Construtora: outras'];
  const MAX = { outras: 5, anuais: 10, mensais: 120, corretagem: 36 };
  function cronograma(c, k, cal) {
    const L = [], poe = (id, pos, d, quem, tipo, parc, valor, g) => { if (d != null) L.push({ id, pos, d, cai: caiEm(d, cal), ate: pagarAte(d, cal), quem, tipo, parc, total: num(valor), g }); }, K = 'Construtora', C = 'Corretagem';
    (c.outras || []).slice(0, 5).forEach((o, i) => { if (o && num(o.valor) > 0) poe('x' + (i + 1), i + 1, deISO(o.data), K, 'Outra', '1/1', o.valor, 3); });
    const serie = (pre, base, qtd, max, data, passo, f) => { const d = deISO(data); if (d == null) return; for (let i = 0; i < Math.min(num(qtd), max); i++) f(pre + (i + 1), base + i, maisMeses(d, i * passo), (i + 1) + '/' + qtd); };
    serie('n', 6, c.anuaisQtd, 10, c.anuaisData, 12, (id, p, d, t) => poe(id, p, d, K, 'Anual', t, c.anuaisValor, 1));
    serie('m', 16, c.mensaisQtd, 120, c.mensaisData, 1, (id, p, d, t) => poe(id, p, d, K, 'Mensal', t, k.mensal, 2));
    if (num(c.entValor) > 0) poe('e1', 136, deISO(c.entData), C, 'Entrada', '1/1', c.entValor, 0);
    serie('c', 137, c.corQtd, 36, c.corData, 1, (id, p, d, t) => poe(id, p, d, C, 'Mensal', t, c.corValor, 0));
    if (num(c.ultValor) > 0) poe('u1', 173, deISO(c.ultData), C, 'Última', '1/1', c.ultValor, 0);
    return L.sort((a, b) => a.d - b.d || a.pos - b.pos).map((x, i) => ({ ...x, n: i + 1, grupo: GRUPOS[x.g] }));
  }

  // ---------- Resumo ----------
  function resumo(c, k, l) {
    const porG = GRUPOS.map((_, g) => soma(l.filter(x => x.g === g), x => x.total)), imovel = num(c.caixa) + porG[1] + porG[2] + porG[3], anos = [];
    if (l.length) for (let y = ano(l[0].d), z = ano(l[l.length - 1].d); y <= z; y++) { const a = l.filter(x => ano(x.d) === y), s = f => soma(a.filter(f), x => x.total), v = [s(x => x.g === 0), s(x => x.g === 1), s(x => x.g > 1)]; anos.push({ ano: y, v, total: soma(v), n: a.length }); }
    return { porG, imovel, geral: imovel + porG[0], dif: imovel - num(c.preco), sobra: k.corrigido - imovel, anos,
      destino: [['CAIXA (parcelas no app da CAIXA)', num(c.caixa)], ['Construtora: anuais', porG[1]], ['Construtora: mensais', porG[2]], ['Construtora: outras', porG[3]], ['Corretagem (contrato separado)', porG[0]]] };
  }

  // ---------- Pagamentos ----------
  const CAMPOS = ['previsto', 'pago', 'falta', 'vencido', 'qtd', 'n', 'nPagos'];
  function pagamentos(l, pagos, c, hoje) {
    const nomes = (c.pessoas || []).map(p => p.nome || ''), um = num(c.n) === 1;
    const linhas = l.map(x => {
      const p = (pagos || {})[x.id] || null, ok = !!p, div = p && p.div && p.div.some(tem) ? p.div : null, entra = ok ? (tem(p.valor) ? p.valor : x.total) : 0;
      return { ...x, p, ok, entra, sit: ok ? 'Pago' : x.ate < hoje ? 'Vencido: conferir' : x.ate <= hoje + 30 ? 'Vence em 30 dias' : 'A vencer',
        modo: div ? 'manual' : p && p.quem ? p.quem : um ? nomes[0] || '' : '', div, divOk: !div ? '' : Math.abs(soma(div) - entra) < .01 ? 'ok' : 'Soma não bate' };
    });
    const gs = GRUPOS.map((nome, g) => { const t = linhas.filter(x => x.g === g), f = t.filter(x => !x.ok), v = f.filter(x => x.sit.startsWith('Vencido'));
      return { nome, previsto: soma(t, x => x.total), pago: soma(t, x => x.entra), falta: soma(f, x => x.total), vencido: soma(v, x => x.total), qtd: v.length, n: t.length, nPagos: t.length - f.length }; });
    const junta = (nome, l) => { const r = { nome }; for (const k of CAMPOS) r[k] = soma(l, g => g[k]); return r; };
    // Próximo vencimento: pode ter mais de um boleto no mesmo dia
    const p = linhas.find(x => !x.ok && x.ate >= hoje), dia = p ? linhas.filter(x => !x.ok && x.d === p.d) : [];
    return { linhas, grupos: gs, construtora: junta('Construtora', gs.slice(1)), total: junta('Total', gs), prox: p ? { d: p.d, ate: p.ate, boletos: dia, total: soma(dia, x => x.total) } : null };
  }

  function quemPagou(c, pg, extras) {
    const ex = extras || [], um = num(c.n) === 1, nomes = (c.pessoas || []).map(p => p.nome || ''), algum = (c.pessoas || []).some(p => tem(p.pct));
    const geral = pg.total.pago + soma(ex, x => x.valor), dono = x => num(x.valor) === 0 ? '' : x.quem || (um ? nomes[0] : '') || '';
    const ps = [];
    for (let i = 0; i < num(c.n); i++) {
      const nome = nomes[i]; if (!nome) continue;
      const parte = algum ? num(c.pessoas[i].pct) : 1 / c.n;
      const pagou = soma(pg.linhas.filter(x => x.ok && x.div), x => x.div[i]) + soma(pg.linhas.filter(x => x.modo === nome && !x.div), x => x.entra) + soma(ex.filter(x => dono(x) === nome), x => x.valor);
      ps.push({ nome, parte, pagou, pct: geral ? pagou / geral : 0, seria: parte * geral, acerto: pagou - parte * geral, pctPrev: pg.total.previsto ? pagou / pg.total.previsto : 0 });
    }
    return { pessoas: ps, geral, semDono: Math.round((geral - soma(ps, p => p.pagou)) * 100) / 100 };
  }

  // ---------- O que é obrigatório ----------
  // Cada contrato tem grupos diferentes. A regra: começou um grupo, ele precisa estar inteiro; não tem o grupo, fica vazio.
  // Preço e valor da CAIXA só são obrigatórios quando é o app que calcula a mensal: sem eles ela saía absurda ou negativa.
  function exigidos(c) {
    const L = [], D = v => deISO(v) != null, q = v => num(v) > 0, poe = (k, rot, ok) => L.push({ k, rot, ok }), zero = v => v === 0;
    const serie = (n, qtd, valor, data) => { if (zero(c[qtd]) || !(q(c[qtd]) || q(c[valor]) || D(c[data]))) return; poe(qtd, n + ': quantidade', q(c[qtd])); poe(valor, n + ': valor', q(c[valor])); poe(data, n + ': data da 1ª', D(c[data])); };
    const par = (n, valor, data) => { if (zero(c[valor]) || !(q(c[valor]) || D(c[data]))) return; poe(valor, n + ': valor', q(c[valor])); poe(data, n + ': data', D(c[data])); };
    if (!zero(c.mensaisQtd) && (q(c.mensaisQtd) || D(c.mensaisData) || q(c.mensaisValor))) { if (!tem(c.mensaisValor)) { poe('preco', 'Preço do imóvel', q(c.preco)); poe('caixa', 'Valor financiado pela CAIXA', tem(c.caixa)); } }
    serie('Anuais', 'anuaisQtd', 'anuaisValor', 'anuaisData');
    if (!zero(c.mensaisQtd) && (q(c.mensaisQtd) || D(c.mensaisData) || q(c.mensaisValor))) { poe('mensaisQtd', 'Mensais: quantidade', q(c.mensaisQtd)); poe('mensaisData', 'Mensais: data da 1ª', D(c.mensaisData)); }
    par('Entrada da corretagem', 'entValor', 'entData'); serie('Corretagem', 'corQtd', 'corValor', 'corData'); par('Última da corretagem', 'ultValor', 'ultData');
    (c.outras || []).forEach((o, i) => { if (!o || !(q(o.valor) || D(o.data) || o.desc)) return; const n = o.desc || 'Outra parcela ' + (i + 1); poe(`outras.${i}.valor`, n + ': valor', q(o.valor)); poe(`outras.${i}.data`, n + ': data', D(o.data)); });
    return L;
  }
  // Não impedem a conta, mas mudam o resultado ou deixam alguém de fora
  const ajudam = c => [...(num(c.mensaisQtd) > 0 && !tem(c.mensaisValor) && !(c.incc || []).some(tem) ? [{ k: 'incc.0', rot: 'Correção do INCC, se já houve' }] : []), ...(num(c.n) > 1 ? (c.pessoas || []).slice(0, num(c.n)).map((p, i) => ({ k: `pessoas.${i}.nome`, rot: `Nome da pessoa ${i + 1}`, gente: true, ok: !!(p && p.nome) })).filter(x => !x.ok) : [])];

  // ---------- Junta tudo ----------
  // opc.aceita: faz a conta mesmo com dado faltando, como o Excel faz. Serve para ler a planilha e para conferir contra ela.
  function calcular(S, hoje, opc) {
    const c = S.contrato, falta = exigidos(c).filter(x => !x.ok), k = contrato(c), ds = [c.entData, c.corData, c.ultData, c.anuaisData, c.mensaisData, ...(c.outras || []).map(o => o && o.data)].map(deISO).filter(d => d != null);
    if (!ds.length || (falta.length && !(opc && opc.aceita))) return { pronto: false, k, falta, ajuda: [] };
    const cal = calendario(S.feriados, ano(Math.min(...ds)) - 1, ano(Math.max(...ds)) + 12), l = cronograma(c, k, cal); if (!l.length) return { pronto: false, k, falta, ajuda: [] };
    const r = resumo(c, k, l), pg = pagamentos(l, S.pagos, c, hoje);
    return { pronto: true, k, cal, l, r, pg, q: quemPagou(c, pg, S.extras), falta, ajuda: ajudam(c) };
  }
  // Nome de cada boleto, igual no app e na planilha do Google
  const NOME = { x: n => 'Outra ' + n, n: n => 'Anual ' + n, m: n => 'Mensal ' + n, e: () => 'Corretagem entrada', c: n => 'Corretagem ' + n, u: () => 'Corretagem última' };
  const nomeDe = id => NOME[id[0]](id.slice(1));
  const idDe = t => { const s = String(t || '').trim().toLowerCase().replace(/\s+/g, ' ').replace('ultima', 'última'); if (s === 'corretagem entrada') return 'e1'; if (s === 'corretagem última') return 'u1'; const m = /^(corretagem|anual|mensal|outra) (\d{1,3})$/.exec(s); if (!m) return null;
    const [p, max] = { corretagem: ['c', 36], anual: ['n', 10], mensal: ['m', 120], outra: ['x', 5] }[m[1]], n = +m[2]; return n >= 1 && n <= max ? p + n : null; };
  return { SEM, GRUPOS, MAX, deISO, paraISO, ano, semana, maisMeses, num, tem, soma, cent, feriadosDoAno, calendario, caiEm, pagarAte, contrato, cronograma, resumo, pagamentos, quemPagou, exigidos, calcular, nomeDe, idDe };
});
