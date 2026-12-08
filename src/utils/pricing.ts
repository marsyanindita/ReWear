import {
  CONDITION_SEVERITIES,
  ConditionSeverity,
  MainCategory,
} from './catalogConfig';

export interface ConditionAspectInput {
  aspect: string;
  severity: ConditionSeverity;
  note?: string;
}

export interface ConditionEvaluation {
  score: number;
  grade: 'Sangat Istimewa' | 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang Baik';
  details: Array<{
    aspect: string;
    severity: ConditionSeverity;
    score: number;
    note: string;
  }>;
}

export interface PriceFactor {
  label: string;
  impact: string;
  detail: string;
}

export interface PriceRecommendationInput {
  initialPrice: number;
  brand: string;
  category: MainCategory;
  subCategory?: string;
  usageMonths: number;
  conditionScore: number;
  comparablePrice?: number | null;
}

export interface PriceRecommendationResult {
  minRecommendedPrice: number;
  maxRecommendedPrice: number;
  suggestedPrice: number;
  conditionGrade: ConditionEvaluation['grade'];
  floorPercentMin: number;
  floorPercentMax: number;
  brandMultiplier: number;
  ageFactor: number;
  categoryFactor: number;
  explanation: string;
  factors: PriceFactor[];
}

const SEVERITY_SCORE_MAP = new Map<ConditionSeverity, number>(
  CONDITION_SEVERITIES.map((s) => [s.value, s.score]),
);

const POPULAR_BRAND_SET = new Set([
  'uniqlo',
  'zara',
  'h&m',
  'nike',
  'adidas',
  'converse',
  'new balance',
  "levi's",
  'coach',
  'charles & keith',
  'buttonscarves',
  'lozy hijab',
  'erigo',
  'casio',
  'seiko',
]);

export function getConditionGrade(
  score: number,
): ConditionEvaluation['grade'] {
  if (score >= 90) return 'Sangat Istimewa';
  if (score >= 75) return 'Sangat Baik';
  if (score >= 60) return 'Baik';
  if (score >= 40) return 'Cukup';
  return 'Kurang Baik';
}

export function computeConditionScore(
  aspects: ConditionAspectInput[],
): ConditionEvaluation {
  if (!aspects.length) {
    return {
      score: 75,
      grade: 'Sangat Baik',
      details: [],
    };
  }

  const details = aspects.map((item) => {
    const score = SEVERITY_SCORE_MAP.get(item.severity) ?? 70;
    const defaultNote =
      CONDITION_SEVERITIES.find((s) => s.value === item.severity)?.description ??
      '';
    return {
      aspect: item.aspect,
      severity: item.severity,
      score,
      note: item.note?.trim() || defaultNote,
    };
  });

  // Severe damage on a critical aspect pulls down the composite score slightly more
  const avg = details.reduce((acc, d) => acc + d.score, 0) / details.length;
  const minScore = Math.min(...details.map((d) => d.score));
  const composite = Math.round(avg * 0.8 + minScore * 0.2);
  const clamped = Math.max(0, Math.min(100, composite));

  return {
    score: clamped,
    grade: getConditionGrade(clamped),
    details,
  };
}

export function roundRupiah(value: number): number {
  if (value <= 0) return 0;
  if (value < 5000) return Math.round(value / 500) * 500;
  return Math.round(value / 1000) * 1000;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp${safe.toLocaleString('id-ID')}`;
}

export function getBrandMultiplier(brand: string): {
  multiplier: number;
  label: string;
} {
  const normalized = brand.trim().toLowerCase();
  if (!normalized || normalized === 'tanpa merek') {
    return {
      multiplier: 0.92,
      label: 'Netral (Tanpa Merek — tanpa penalti ekstrem)',
    };
  }
  if (normalized === 'merek lainnya') {
    return {
      multiplier: 0.96,
      label: 'Netral (Merek Lainnya — penyesuaian ringan)',
    };
  }
  if (POPULAR_BRAND_SET.has(normalized)) {
    return {
      multiplier: 1.15,
      label: 'Bonus Merek Populer (+15% daya jual ulang)',
    };
  }
  return {
    multiplier: 1.0,
    label: 'Standar Merek Terdaftar',
  };
}

export function getAgeDepreciationFactor(usageMonths: number): number {
  if (usageMonths <= 3) return 0.98;
  if (usageMonths <= 6) return 0.93;
  if (usageMonths <= 12) return 0.87;
  if (usageMonths <= 24) return 0.78;
  return 0.68;
}

export function getCategoryRetentionFactor(category: MainCategory): number {
  switch (category) {
    case 'Tas':
      return 1.04;
    case 'Sepatu':
      return 1.0;
    case 'Lainnya':
      return 1.02;
    case 'Pakaian':
      return 0.96;
    case 'Hijab':
      return 0.94;
    default:
      return 0.96;
  }
}

export function getConditionFloorAndCeiling(score: number): {
  floorMinPct: number;
  floorMaxPct: number;
  hardCapPct: number;
} {
  if (score >= 90) {
    return { floorMinPct: 0.55, floorMaxPct: 0.75, hardCapPct: 0.86 };
  }
  if (score >= 75) {
    return { floorMinPct: 0.4, floorMaxPct: 0.55, hardCapPct: 0.72 };
  }
  if (score >= 60) {
    return { floorMinPct: 0.25, floorMaxPct: 0.4, hardCapPct: 0.54 };
  }
  if (score >= 40) {
    return { floorMinPct: 0.15, floorMaxPct: 0.25, hardCapPct: 0.36 };
  }
  return { floorMinPct: 0.05, floorMaxPct: 0.15, hardCapPct: 0.15 };
}

export function calculatePriceRecommendation(
  input: PriceRecommendationInput,
): PriceRecommendationResult {
  const initialPrice = Math.max(10000, Number(input.initialPrice) || 100000);
  const score = Math.max(0, Math.min(100, Math.round(input.conditionScore)));
  const grade = getConditionGrade(score);

  const { multiplier: brandMultiplier, label: brandLabel } = getBrandMultiplier(
    input.brand || 'Tanpa Merek',
  );
  const ageFactor = getAgeDepreciationFactor(Math.max(0, input.usageMonths));
  const categoryFactor = getCategoryRetentionFactor(input.category);

  const { floorMinPct, floorMaxPct, hardCapPct } =
    getConditionFloorAndCeiling(score);

  // Condition carries the primary weight: maps 0..100 score into base retention curve
  const baseConditionRatio =
    score >= 90
      ? 0.58 + ((score - 90) / 10) * 0.17
      : score >= 75
        ? 0.42 + ((score - 75) / 14) * 0.16
        : score >= 60
          ? 0.27 + ((score - 60) / 14) * 0.13
          : score >= 40
            ? 0.16 + ((score - 40) / 19) * 0.09
            : 0.06 + (score / 39) * 0.08;

  let estimated =
    initialPrice *
    baseConditionRatio *
    (0.75 + ageFactor * 0.25) *
    (0.7 + brandMultiplier * 0.3) *
    categoryFactor;

  if (input.comparablePrice && input.comparablePrice > 0) {
    // Blend 20% comparable market data when available
    estimated = estimated * 0.8 + input.comparablePrice * 0.2;
  }

  // Enforce realistic floor and ceiling per condition tier
  const minFloorValue = Math.round(initialPrice * floorMinPct);
  const maxHardCapValue = Math.round(initialPrice * hardCapPct);

  if (score < 40) {
    estimated = Math.min(estimated, maxHardCapValue);
    estimated = Math.max(estimated, initialPrice * 0.05);
  } else {
    estimated = Math.max(estimated, minFloorValue);
    estimated = Math.min(estimated, maxHardCapValue);
  }

  const suggestedPrice = roundRupiah(estimated);
  const spread = score < 40 ? 0.12 : 0.1;

  let rawMin = roundRupiah(suggestedPrice * (1 - spread));
  let rawMax = roundRupiah(suggestedPrice * (1 + spread));

  if (score < 40) {
    rawMax = Math.min(rawMax, roundRupiah(initialPrice * 0.15));
    rawMin = Math.min(rawMin, rawMax);
  } else {
    rawMin = Math.max(rawMin, roundRupiah(minFloorValue));
    rawMax = Math.max(rawMax, suggestedPrice);
  }

  const factors: PriceFactor[] = [
    {
      label: 'Skor & Kategori Kondisi',
      impact: `${score}/100 (${grade})`,
      detail:
        score < 40
          ? `Batas maksimal realistis ${Math.round(hardCapPct * 100)}% dari harga beli awal`
          : `Batas bawah realistis ${Math.round(floorMinPct * 100)}%–${Math.round(floorMaxPct * 100)}% dari harga beli awal`,
    },
    {
      label: 'Harga Beli Awal',
      impact: formatRupiah(initialPrice),
      detail: 'Basis utama perhitungan nilai jual kembali barang preloved',
    },
    {
      label: 'Penyusutan Usia Pemakaian',
      impact: `${input.usageMonths} bulan (${Math.round(ageFactor * 100)}%)`,
      detail: 'Penyesuaian usia pakai sesuai ketahanan kategori barang',
    },
    {
      label: 'Faktor Merek & Kategori',
      impact: `${brandMultiplier.toFixed(2)}x · ${categoryFactor.toFixed(2)}x`,
      detail: `${brandLabel} · Kategori ${input.category}`,
    },
  ];

  if (input.comparablePrice && input.comparablePrice > 0) {
    factors.push({
      label: 'Harga Pembanding Contoh',
      impact: formatRupiah(input.comparablePrice),
      detail: 'Data pembanding pasar preloved contoh (simulasi 20% bobot)',
    });
  }

  return {
    minRecommendedPrice: rawMin,
    maxRecommendedPrice: rawMax,
    suggestedPrice: Math.min(Math.max(suggestedPrice, rawMin), rawMax),
    conditionGrade: grade,
    floorPercentMin: Math.round(floorMinPct * 100),
    floorPercentMax: Math.round(floorMaxPct * 100),
    brandMultiplier,
    ageFactor,
    categoryFactor,
    explanation:
      'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
    factors,
  };
}

export function calculateCheckoutTotal(
  subtotal: number,
  shippingCost: number,
): number {
  return Math.max(0, Math.round(subtotal)) + Math.max(0, Math.round(shippingCost));
}
