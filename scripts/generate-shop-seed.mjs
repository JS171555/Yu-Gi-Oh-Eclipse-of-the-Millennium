// Gera o trecho SQL de referência da Deck Shop (cartas, deck inicial e tabela de drops)
// a partir de src/data. Uso: node scripts/generate-shop-seed.mjs > seed.sql
// Rode de novo (em uma nova migração, com ON CONFLICT DO UPDATE) quando cards.json mudar.
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const cards = read('cards.json');
const starter = read('decks.json').starter.cards;
const drops = read('drops.json');

const starterCounts = new Map();
for (const id of starter) starterCounts.set(id, (starterCounts.get(id) ?? 0) + 1);
const dropIds = new Set();
for (const pools of Object.values(drops)) for (const pool of Object.values(pools)) for (const [id] of pool) dropIds.add(id);

const out = [];
out.push('insert into public.shop_cards_ref (card_id, kind, card_type, level, name) values');
out.push(cards.map((c) => `  (${c.id}, ${q(c.kind)}, ${q(c.type)}, ${c.level}, ${q(c.name)})`).join(',\n'));
out.push('on conflict (card_id) do update set kind = excluded.kind, card_type = excluded.card_type, level = excluded.level, name = excluded.name;');
out.push('');
out.push('insert into public.shop_starter_cards (card_id, copies) values');
out.push([...starterCounts].sort((a, b) => a[0] - b[0]).map(([id, n]) => `  (${id}, ${n})`).join(',\n'));
out.push('on conflict (card_id) do update set copies = excluded.copies;');
out.push('');
out.push('insert into public.shop_drop_cards (card_id) values');
out.push([...dropIds].sort((a, b) => a - b).map((id) => `  (${id})`).join(',\n'));
out.push('on conflict (card_id) do nothing;');
process.stdout.write(out.join('\n') + '\n');
