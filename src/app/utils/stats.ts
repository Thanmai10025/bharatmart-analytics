// ═══ MATH / STATS HELPERS ═══════════════

export interface Stats {
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  variance: number;
}

export interface Metrics {
  mae: number;
  rmse: number;
  mape: number;
  r2: number;
}

export function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((sum, val) => sum + val, 0) / arr.length;
}

export function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function variance(arr: number[]): number {
  if (arr.length === 0) return 0;
  const m = mean(arr);
  return arr.reduce((sum, val) => sum + Math.pow(val - m, 2), 0) / arr.length;
}

export function std(arr: number[]): number {
  return Math.sqrt(variance(arr));
}

export function statsOf(arr: number[]): Stats {
  return {
    mean: mean(arr),
    median: median(arr),
    std: std(arr),
    min: Math.min(...arr),
    max: Math.max(...arr),
    variance: variance(arr),
  };
}

export function movingAvg(arr: number[], window: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < arr.length; i++) {
    if (i < Math.floor(window / 2) || i >= arr.length - Math.floor(window / 2)) {
      result.push(NaN);
    } else {
      const start = i - Math.floor(window / 2);
      const end = start + window;
      const slice = arr.slice(start, end);
      result.push(mean(slice));
    }
  }
  return result;
}

export function pearsonCorr(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  const meanA = mean(a);
  const meanB = mean(b);

  let num = 0;
  let denA = 0;
  let denB = 0;

  for (let i = 0; i < a.length; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }

  const den = Math.sqrt(denA * denB);
  return den === 0 ? 0 : num / den;
}

export function calcMetrics(actual: number[], predicted: number[]): Metrics {
  if (actual.length !== predicted.length || actual.length === 0) {
    return { mae: 0, rmse: 0, mape: 0, r2: 0 };
  }

  const n = actual.length;
  let sumAbsError = 0;
  let sumSqError = 0;
  let sumAbsPercentError = 0;

  for (let i = 0; i < n; i++) {
    const error = actual[i] - predicted[i];
    sumAbsError += Math.abs(error);
    sumSqError += error * error;
    if (actual[i] !== 0) {
      sumAbsPercentError += Math.abs(error / actual[i]);
    }
  }

  const mae = sumAbsError / n;
  const rmse = Math.sqrt(sumSqError / n);
  const mape = (sumAbsPercentError / n) * 100;

  // R² calculation
  const actualMean = mean(actual);
  let ssTot = 0;
  let ssRes = 0;

  for (let i = 0; i < n; i++) {
    ssTot += Math.pow(actual[i] - actualMean, 2);
    ssRes += Math.pow(actual[i] - predicted[i], 2);
  }

  const r2 = ssTot === 0 ? 0 : 1 - (ssRes / ssTot);

  return { mae, rmse, mape, r2 };
}

// ACF (Autocorrelation Function) for lag analysis
export function acf(data: number[], maxLag: number = 20): number[] {
  const n = data.length;
  const m = mean(data);
  const c0 = data.reduce((sum, x) => sum + Math.pow(x - m, 2), 0) / n;

  const result: number[] = [];
  for (let k = 0; k <= maxLag; k++) {
    let sum = 0;
    for (let t = k; t < n; t++) {
      sum += (data[t] - m) * (data[t - k] - m);
    }
    result.push(c0 === 0 ? 0 : sum / (n * c0));
  }

  return result;
}

// Calculate confidence bounds for ACF
export function acfConfidenceBound(n: number): number {
  return 1.96 / Math.sqrt(n);
}
