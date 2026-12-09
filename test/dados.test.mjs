// Integridade das bases da consulta LC 116 → NBS: cobertura da correlação oficial,
// órfãos de NBS/cClassTrib e lacunas esperadas (subitens vetados/revogados da lista).
// Rodar com `node --test test/`. Sem dependências.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ window: {}, console });
ctx.window = ctx;
for (const f of ['lc116.js', 'nbs.js', 'correlacao.js', 'correlacao_patch.js', 'cclasstrib.js', 'local_map.js']) {
  vm.runInContext(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), ctx, { filename: f });
}

const LC = ctx.LC116_DATA;
const NBS = ctx.NBS_DATA;
const CORR = ctx.CORRELACAO;
const pad = (i, s) => `${i}.${String(parseInt(s, 10)).padStart(2, '0')}`;
const subitens = [...new Set(LC.filter(x => String(x.subitem) !== '0').map(x => pad(x.item, x.subitem)))];

test('bases carregam com os volumes esperados', () => {
  assert.equal(subitens.length, 201);
  assert.ok(NBS.length >= 1000, `NBS deve ter 1000+ codigos (tem ${NBS.length})`);
  assert.ok(Object.keys(CORR).length >= 200);
});

test('todo subitem LC (exceto 99.01) tem correlacao no Anexo VIII', () => {
  const sem = subitens.filter(k => !CORR[k]);
  assert.deepEqual(sem, ['99.01']);
});

test('nenhum codigo NBS da correlacao esta fora da base NBS', () => {
  const base = new Set(NBS.map(n => n.codigo));
  const orfaos = new Set();
  let pares = 0;
  for (const v of Object.values(CORR)) {
    for (const c of Object.keys(v.nbs || {})) {
      pares++;
      if (!base.has(c)) orfaos.add(c);
    }
  }
  assert.equal(orfaos.size, 0, `orfaos: ${[...orfaos].slice(0, 5).join(',')}`);
  assert.ok(pares >= 900, `esperava 900+ pares LC->NBS (tem ${pares})`);
});

test('toda cClassTrib da correlacao existe na tabela cclasstrib.js', () => {
  const tab = ctx.CCLASSTRIB || {};
  const normCClass = (code) => {
    const s = String(code).replace(/\.0+$/, '');
    const m = s.match(/(\d+)/);
    return m ? m[1].replace(/^0+(\d)/, '$1').padStart(6, '0').slice(-6) : s;
  };
  const desconhecidos = new Set();
  for (const v of Object.values(CORR)) {
    for (const e of Object.values(v.nbs || {})) {
      for (const c of Object.keys(e.cClassTrib || {})) {
        const nk = normCClass(c);
        if (!tab[nk] && !tab[String(c)]) desconhecidos.add(nk);
      }
    }
  }
  assert.equal(desconhecidos.size, 0, `sem tabela: ${[...desconhecidos].join(',')}`);
});

test('lacunas de subitens sao so as vetadas/revogadas conhecidas', () => {
  const esperado = { '3': [1], '7': [14, 15], '13': [1], '17': [7] };
  const itens = [...new Set(LC.map(x => x.item))];
  for (const item of itens) {
    const nums = [...new Set(LC.filter(x => x.item === item && String(x.subitem) !== '0').map(x => +x.subitem))];
    const faltam = [];
    for (let i = 1; i <= Math.max(...nums); i++) if (!nums.includes(i)) faltam.push(i);
    assert.deepEqual(faltam, esperado[item] || [], `item ${item}`);
  }
});

test('regras de local do ISS emblematicas (art. 3o)', () => {
  const r = (k) => ctx.getLocalRule(...k.split('.'));
  assert.equal(r('7.02').tipo, 'prestacao');
  assert.equal(r('4.22').tipo, 'tomador');
  assert.equal(r('17.05').tipo, 'tomador');
  assert.equal(r('3.04').tipo, 'proporcional');
  assert.equal(r('1.01').tipo, 'prestador');
});
