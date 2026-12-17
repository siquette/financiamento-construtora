/* Lê a planilha .xlsx da construtora e devolve os dados no formato do app. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./engine.js')); else root.Importa = f(root.Motor); })(this, function (M) {
  'use strict';
  return function (wb) {
    const W = n => wb.Sheets[n] || null, cel = (s, a) => s && s[a] ? s[a] : null;
    const n = (s, a) => { const c = cel(s, a); return c && typeof c.v === 'number' && c.t === 'n' ? c.v : null; };
    const t = (s, a) => { const c = cel(s, a); return c && c.v != null && c.t !== 'e' ? String(c.v).trim() : ''; };
    const d = (s, a) => { const v = n(s, a); return v && v > 20000 ? new Date(Math.round(v - 25569) * 864e5).toISOString().slice(0, 10) : ''; };
    const D = W('Dados do contrato'), P = W('Pagamentos');
    if (W('Dados oficiais CAIXA')) throw new Error('caixa'); if (!D || !P || !W('Cronograma')) throw new Error('modelo');
    const C = { nome: t(D, 'B3'), incc: [6, 7, 8, 9, 10, 11].map(r => n(D, 'B' + r)), anuaisData: d(D, 'B15'), mensaisData: d(D, 'B18'), entData: d(D, 'B23'), corData: d(D, 'B27'), ultData: d(D, 'B28'), assinatura: d(D, 'B39'), chaves: d(D, 'B40') };
    for (const [k, a] of Object.entries({ preco: 'B4', caixa: 'B5', anuaisQtd: 'B13', anuaisValor: 'B14', mensaisQtd: 'B17', mensaisValor: 'B19', entValor: 'B24', corQtd: 'B25', corValor: 'B26', ultValor: 'B29', corTotal: 'B41', n: 'B47' })) C[k] = n(D, a);
    C.n = C.n || 1; C.outras = [32, 33, 34, 35, 36].map(r => ({ desc: t(D, 'A' + r), valor: n(D, 'B' + r), data: d(D, 'C' + r) })); C.pessoas = [49, 50, 51, 52].map(r => ({ nome: t(D, 'A' + r), pct: n(D, 'B' + r) }));
    const F = W('Feriados'), feriados = { meus: [], troca: {} }, padrao = { Municipal: false, Estadual: false };
    if (F) {
      for (let r = 6; r <= 15; r++) if (d(F, 'A' + r)) feriados.meus.push({ data: d(F, 'A' + r), nome: t(F, 'B' + r), tipo: t(F, 'C' + r), adia: t(F, 'D' + r) !== 'Não' });
      for (let r = 16; r <= 900; r++) { const q = d(F, 'A' + r); if (!q) continue; const sim = t(F, 'D' + r) !== 'Não', pd = padrao[t(F, 'C' + r)] !== false; if (sim !== pd) feriados.troca[q] = sim; }
    }
    // Na planilha a marca fica na linha. Aqui ela passa para a parcela que está naquela linha.
    const R = M.calcular({ contrato: C, pagos: {}, extras: [], feriados }, 0, { aceita: true }), pagos = {}; let h = 1; while (h < 40 && t(P, 'A' + h) !== 'Vencimento') h++;
    if (R.pronto) R.l.forEach((x, i) => { const r = h + 1 + i; if (t(P, 'H' + r) !== 'Sim') return; const div = [...'OPQR'].map(c => n(P, c + r)), y = { data: d(P, 'I' + r), valor: n(P, 'K' + r), quem: t(P, 'N' + r), div: null }; if (div.some(v => v !== null)) y.div = div; pagos[x.id] = y; });
    const Q = W('Quem pagou'), extras = []; for (let r = 16; r <= 45; r++) if (n(Q, 'C' + r) !== null || t(Q, 'B' + r)) extras.push({ id: 'x' + r, data: d(Q, 'A' + r), desc: t(Q, 'B' + r), valor: n(Q, 'C' + r), quem: t(Q, 'D' + r) });
    return { contrato: C, pagos, extras, feriados };
  };
});
