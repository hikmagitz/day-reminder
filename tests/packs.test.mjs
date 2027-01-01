import test from 'node:test';
import assert from 'node:assert/strict';
import { readyPacks } from '../js/packs.js';

test('paquets prêts : chaque carte est complète', () => {
  for (const lang of ['fr', 'en', 'ar']) for (const pack of readyPacks(lang)) for (const c of pack.cards) {
    const lines = c.back.split('\n');
    assert.ok(c.front && [2, 4].includes(lines.length), c.front);
    assert.match(lines[0], /^[\u0600-\u06FF\s!…]+$/, c.front);
    assert.match(lines[1], /^[a-z0-9 ,?!…-]+$/, c.front);
    if (lines[3]) assert.ok(/[\u0600-\u06FF]/.test(lines[2]) && /^[a-z0-9 !-]+$/.test(lines[3]), c.front);
  }
});
