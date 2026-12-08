import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, getSizesForFilter } from './catalogConfig';
import {
  calculateCheckoutTotal,
  calculatePriceRecommendation,
  computeConditionScore,
  formatRupiah,
  getConditionGrade,
} from './pricing';

test('getConditionGrade maps 0-100 score tiers accurately', () => {
  assert.equal(getConditionGrade(95), 'Sangat Istimewa');
  assert.equal(getConditionGrade(90), 'Sangat Istimewa');
  assert.equal(getConditionGrade(85), 'Sangat Baik');
  assert.equal(getConditionGrade(75), 'Sangat Baik');
  assert.equal(getConditionGrade(65), 'Baik');
  assert.equal(getConditionGrade(45), 'Cukup');
  assert.equal(getConditionGrade(25), 'Kurang Baik');
});

test('computeConditionScore aggregates category aspect severities', () => {
  const result = computeConditionScore([
    { aspect: 'Kondisi Sol', severity: 'Samar / Minim' },
    { aspect: 'Bagian Luar', severity: 'Mulus / Seperti baru' },
    { aspect: 'Tali', severity: 'Mulus / Seperti baru' },
  ]);
  assert.ok(result.score >= 85 && result.score <= 96);
  assert.equal(result.details.length, 3);
});

test('price recommendation enforces minimum floor for Sangat Istimewa (55%-75%)', () => {
  const res = calculatePriceRecommendation({
    initialPrice: 400000,
    brand: 'Tanpa Merek',
    category: 'Pakaian',
    usageMonths: 12,
    conditionScore: 92,
  });
  assert.ok(
    res.minRecommendedPrice >= Math.round(400000 * 0.55),
    `Expected min >= 220000, got ${res.minRecommendedPrice}`,
  );
  assert.ok(res.suggestedPrice >= res.minRecommendedPrice);
  assert.ok(res.suggestedPrice <= res.maxRecommendedPrice);
});

test('price recommendation enforces max 15% cap for Kurang Baik (0-39)', () => {
  const res = calculatePriceRecommendation({
    initialPrice: 500000,
    brand: 'Adidas',
    category: 'Sepatu',
    usageMonths: 24,
    conditionScore: 28,
  });
  assert.ok(
    res.maxRecommendedPrice <= 500000 * 0.15,
    `Expected max <= 75000, got ${res.maxRecommendedPrice}`,
  );
  assert.ok(res.suggestedPrice <= 500000 * 0.15);
});

test('Tanpa Merek does not suffer drastic penalty compared to Merek Lainnya', () => {
  const noBrand = calculatePriceRecommendation({
    initialPrice: 300000,
    brand: 'Tanpa Merek',
    category: 'Hijab',
    usageMonths: 6,
    conditionScore: 84,
  });
  const branded = calculatePriceRecommendation({
    initialPrice: 300000,
    brand: 'Uniqlo',
    category: 'Hijab',
    usageMonths: 6,
    conditionScore: 84,
  });
  assert.ok(noBrand.suggestedPrice >= 300000 * 0.4);
  assert.ok(branded.suggestedPrice >= noBrand.suggestedPrice);
});

test('calculateCheckoutTotal and formatRupiah work accurately', () => {
  assert.equal(calculateCheckoutTotal(170000, 18000), 188000);
  assert.equal(formatRupiah(170000), 'Rp170.000');
});

test('CATEGORIES.Pakaian defines 19 subcategories and getSizesForFilter returns category-specific sizes', () => {
  assert.equal(CATEGORIES.Pakaian.subCategories.length, 19);
  const topSizes = getSizesForFilter('Pakaian', 'Kemeja');
  assert.ok(topSizes.includes('S') && topSizes.includes('M') && topSizes.includes('L') && topSizes.includes('XL'));
  assert.ok(!topSizes.includes('40'));

  const shoeSizes = getSizesForFilter('Sepatu', 'Semua');
  assert.ok(shoeSizes.includes('38') && shoeSizes.includes('39') && shoeSizes.includes('40') && shoeSizes.includes('41') && shoeSizes.includes('42'));
  assert.ok(!shoeSizes.includes('XL'));
});
