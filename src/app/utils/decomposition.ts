// ═══ TIME SERIES DECOMPOSITION ═══════════

import { movingAvg, variance } from './stats';

export interface DecompositionResult {
  trend: number[];
  seasonal: number[];
  residual: number[];
  seasonalityStrength: number;
  outliers: number[]; // indices of outliers
}

export function decompose(
  sales: number[],
  window: number = 12,
  type: 'additive' | 'multiplicative' = 'additive'
): DecompositionResult {
  const n = sales.length;

  // Calculate trend using centered moving average
  const trend = movingAvg(sales, window);

  // Calculate seasonal component
  const seasonal: number[] = new Array(n);
  const detrended: number[] = new Array(n);

  if (type === 'additive') {
    // Additive: seasonal = sales - trend
    for (let i = 0; i < n; i++) {
      detrended[i] = isNaN(trend[i]) ? NaN : sales[i] - trend[i];
    }
  } else {
    // Multiplicative: seasonal = sales / trend
    for (let i = 0; i < n; i++) {
      detrended[i] = isNaN(trend[i]) || trend[i] === 0 ? NaN : sales[i] / trend[i];
    }
  }

  // Average seasonal pattern (52-week cycle)
  const period = 52;
  const seasonalPattern: number[] = new Array(period).fill(0);
  const seasonalCounts: number[] = new Array(period).fill(0);

  for (let i = 0; i < n; i++) {
    if (!isNaN(detrended[i])) {
      const weekOfYear = (i % period);
      seasonalPattern[weekOfYear] += detrended[i];
      seasonalCounts[weekOfYear]++;
    }
  }

  for (let i = 0; i < period; i++) {
    if (seasonalCounts[i] > 0) {
      seasonalPattern[i] /= seasonalCounts[i];
    }
  }

  // Normalize seasonal pattern
  const seasonalMean = seasonalPattern.reduce((sum, val) => sum + val, 0) / period;
  if (type === 'additive') {
    for (let i = 0; i < period; i++) {
      seasonalPattern[i] -= seasonalMean;
    }
  } else {
    for (let i = 0; i < period; i++) {
      seasonalPattern[i] /= seasonalMean;
    }
  }

  // Apply seasonal pattern to all weeks
  for (let i = 0; i < n; i++) {
    seasonal[i] = seasonalPattern[i % period];
  }

  // Calculate residuals
  const residual: number[] = new Array(n);
  const validResiduals: number[] = [];

  if (type === 'additive') {
    for (let i = 0; i < n; i++) {
      if (isNaN(trend[i])) {
        residual[i] = NaN;
      } else {
        residual[i] = sales[i] - trend[i] - seasonal[i];
        validResiduals.push(residual[i]);
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      if (isNaN(trend[i]) || trend[i] === 0) {
        residual[i] = NaN;
      } else {
        residual[i] = sales[i] / (trend[i] * seasonal[i]);
        validResiduals.push(residual[i]);
      }
    }
  }

  // Calculate seasonality strength
  // strength = 1 - Var(residuals) / (Var(residuals) + Var(seasonal))
  const varResidual = variance(validResiduals);
  const varSeasonal = variance(seasonal.filter(s => !isNaN(s)));
  const seasonalityStrength = varResidual + varSeasonal === 0 ? 0 :
    Math.max(0, Math.min(1, 1 - varResidual / (varResidual + varSeasonal)));

  // Detect outliers (|residual| > 2σ)
  const residualMean = validResiduals.reduce((sum, val) => sum + val, 0) / validResiduals.length;
  const residualStd = Math.sqrt(
    validResiduals.reduce((sum, val) => sum + Math.pow(val - residualMean, 2), 0) / validResiduals.length
  );
  const outliers: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!isNaN(residual[i]) && Math.abs(residual[i] - residualMean) > 2 * residualStd) {
      outliers.push(i);
    }
  }

  return { trend, seasonal, residual, seasonalityStrength, outliers };
}

export function getSeasonalityLabel(strength: number): string {
  if (strength < 0.3) return 'Weak';
  if (strength < 0.6) return 'Moderate';
  return 'Strong';
}
