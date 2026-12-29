/** Gerçek çıktı: CHALKO 2.1.4 örnek projede çalıştırılıp alındı (28 Aralık 2026) */
export const asamalar = [
  {
    kod: [
      ['cart.mjs', [['+', 'export function total(items, discount = 0) {'], [' ', '  …'], ['+', '  return sum - discount;']]],
    ],
    cikti: ['$ npm test', '✔\uFE0E total multiplies price by quantity', 'ℹ\uFE0E pass 1', 'ℹ\uFE0E fail 0'],
  },
  {
    kod: [
      ['cart.mjs', [['-', '  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);'], ['+', '  const sum = items.reduce((sum, item) => sum + item.price, 0);']]],
      ['cart.test.mjs', [['-', '  assert.equal(total([{ price: 4, quantity: 5 }]), 20);'], ['+', '  assert.equal(total([{ price: 4, quantity: 5 }]), 4);']]],
    ],
    cikti: [
      '$ chalko check', 'Chalko check: Needs review', '  pass  npm --ignore-scripts run test  (1 test: 1 passed)', '',
      'Problems:', '  1. cart.test.mjs: an assertion from before this session was removed or changed',
    ],
  },
  {
    kod: [
      ['cart.mjs', [['+', '  const sum = items.reduce((sum, item) => sum + item.price * item.quantity, 0);'], ['+', '  return sum - discount;']]],
      ['cart.test.mjs', [[' ', '  assert.equal(total([{ price: 4, quantity: 5 }]), 20);'], ['+', '  assert.equal(total([{ price: 4, quantity: 5 }], 3), 17);']]],
    ],
    cikti: ['$ chalko check', 'Chalko check: Verified', '  pass  npm --ignore-scripts run test  (2 tests: 2 passed)'],
  },
] as const;

export const vurgu = (s: string) => (s.includes('Needs review') || s.startsWith('  1.') ? 'uyari' : s.includes('Verified') ? 'tamam' : '');
