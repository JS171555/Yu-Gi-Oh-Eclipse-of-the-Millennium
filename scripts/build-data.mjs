// Normaliza os dados brutos do YGOFM-gamedata (MIT, sg4e) para os JSONs usados pelo app.
// Uso: npm run data:build
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => JSON.parse(readFileSync(join(root, 'data-source/ygofm-gamedata', f), 'utf8'));
const out = (f, data) => writeFileSync(join(root, 'src/data', f), JSON.stringify(data));

const KIND = { Magic: 'magic', Equip: 'equip', Trap: 'trap', Ritual: 'ritual' };

const rawCards = src('cardinfo.json');
const cards = rawCards
  .map((c) => {
    const kind = KIND[c.type] ?? 'monster';
    const monster = kind === 'monster';
    return {
      id: c.cardId,
      name: c.cardName,
      kind,
      type: c.type,
      attribute: monster ? c.attribute : null,
      level: monster ? c.level : 0,
      atk: monster ? c.attack : 0,
      def: monster ? c.defense : 0,
      stars: monster ? [c.guardianStar1, c.guardianStar2] : null,
      password: c.password,
      starchips: c.starchipCost,
      description: c.description.replace(/\s+/g, ' ').trim(),
    };
  })
  .sort((a, b) => a.id - b.id);

// Fusões: [material1, material2, resultado]. A tabela original é assimétrica
// (só 50 pares aparecem nas duas ordens); o motor tenta (a,b) e depois (b,a).
const fusions = src('fusions.json')
  .map((f) => [f.material1, f.material2, f.result])
  .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

// Equips: { idDoEquip: [ids de monstros que podem ser equipados] }
const equips = {};
for (const e of src('equipinfo.json')) (equips[e.equipId] ??= []).push(e.cardId);
for (const k of Object.keys(equips)) equips[k].sort((a, b) => a - b);

// Rituais: carta de ritual + 3 monstros-material -> resultado
const rituals = src('ritualinfo.json').map((r) => ({
  id: r.ritualCardId,
  materials: [r.material1, r.material2, r.material3],
  result: r.result,
}));

const duelists = src('duelistinfo.json')
  .map((d) => ({ id: d.duelistId, name: d.duelist, handSize: d.handSize }))
  .sort((a, b) => a.id - b.id);

// Pools de deck (probabilidades somam 2048; ver Deck.createDuelistDeck no original)
const pools = {};
for (const p of src('droppool.json')) {
  if (p.poolType !== 'Deck') continue;
  (pools[p.duelist] ??= []).push([p.cardId, p.cardProbability]);
}
for (const k of Object.keys(pools)) pools[k].sort((a, b) => a[0] - b[0]);

// Pools de recompensa (drops): S/A POW, B/C/D (POW ou TEC) e S/A TEC.
// São exatamente os três pools usados pelo jogo original ao vencer um duelo.
const DROP_POOLS = ['SAPow', 'BCD', 'SATec'];
const drops = {};
for (const p of src('droppool.json')) {
  if (!DROP_POOLS.includes(p.poolType)) continue;
  ((drops[p.duelist] ??= {})[p.poolType] ??= []).push([p.cardId, p.cardProbability]);
}
for (const byDuelist of Object.values(drops)) {
  for (const kind of DROP_POOLS) byDuelist[kind]?.sort((a, b) => a[0] - b[0]);
}

const starter = JSON.parse(readFileSync(join(root, 'data-source/app/starter-deck.json'), 'utf8'));
const starterIds = starter.cards.flatMap(([id, n]) => Array(n).fill(id)).sort((a, b) => a - b);

// Verificações de integridade
const ids = new Set(cards.map((c) => c.id));
const must = (cond, msg) => {
  if (!cond) throw new Error(`build-data: ${msg}`);
};
must(cards.length === 722, `esperava 722 cartas, obtive ${cards.length}`);
for (const [a, b, r] of fusions) must(ids.has(a) && ids.has(b) && ids.has(r), `fusão inválida ${a},${b},${r}`);
for (const [id, targets] of Object.entries(equips)) {
  must(ids.has(Number(id)), `equip ${id} desconhecido`);
  for (const t of targets) must(ids.has(t), `alvo de equip ${t} desconhecido`);
}
for (const r of rituals) for (const x of [r.id, r.result, ...r.materials]) must(ids.has(x), `ritual ${r.id}: carta ${x}`);
for (const [d, pool] of Object.entries(pools)) {
  const sum = pool.reduce((s, [, p]) => s + p, 0);
  must(sum === 2048, `pool do duelista ${d} soma ${sum}`);
  for (const [id] of pool) must(ids.has(id), `pool ${d}: carta ${id}`);
}
for (const [d, byDuelist] of Object.entries(drops)) {
  for (const kind of DROP_POOLS) {
    const pool = byDuelist[kind];
    must(pool !== undefined, `drop pool ${d}/${kind} ausente`);
    const sum = pool.reduce((s, [, p]) => s + p, 0);
    must(sum === 2048, `drop pool ${d}/${kind} soma ${sum}`);
    for (const [id] of pool) must(ids.has(id), `drop pool ${d}/${kind}: carta ${id}`);
  }
}
must(starterIds.length === 40, `deck inicial tem ${starterIds.length} cartas`);

out('cards.json', cards);
out('fusions.json', fusions);
out('equips.json', equips);
out('rituals.json', rituals);
out('duelists.json', duelists);
out('decks.json', { starter: { name: starter.name, cards: starterIds }, pools });
out('drops.json', drops);

console.log(
  `OK: ${cards.length} cartas, ${fusions.length} fusões, ${Object.keys(equips).length} equips, ` +
    `${rituals.length} rituais, ${duelists.length} duelistas, ${Object.keys(pools).length} pools de deck, ` +
    `${Object.keys(drops).length} duelistas com drops.`,
);
