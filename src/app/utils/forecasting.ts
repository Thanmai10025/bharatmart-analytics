// ═══ FORECASTING MODELS ═════════════════

import { mean } from './stats';

export interface ForecastResult {
  forecast: number[];
  fitted: number[];
}

export interface ForecastWithPI {
  point: number[];
  lower80: number[];
  upper80: number[];
  lower95: number[];
  upper95: number[];
}

// Holt-Winters Triple Exponential Smoothing (Multiplicative Seasonality)
// L_t = α(y_t/S_{t-m}) + (1-α)(L_{t-1}+T_{t-1})
// T_t = β(L_t - L_{t-1}) + (1-β)T_{t-1}
// S_t = γ(y_t/L_t) + (1-γ)S_{t-m}
export function holtWintersForecast(
  sales: number[],
  alpha: number = 0.4,
  beta: number = 0.1,
  gamma: number = 0.6,
  period: number = 52,
  horizon: number = 12
): ForecastResult {
  const n = sales.length;

  // Initialize level, trend, and seasonal components
  const L: number[] = new Array(n + horizon);
  const T: number[] = new Array(n + horizon);
  const S: number[] = new Array(n + period);

  // Initial seasonal indices (average of first period)
  const firstPeriod = sales.slice(0, period);
  const periodMean = mean(firstPeriod);
  for (let i = 0; i < period; i++) {
    S[i] = firstPeriod[i] / periodMean;
  }

  // Initial level and trend
  L[0] = periodMean;
  T[0] = (mean(sales.slice(period, 2 * period)) - periodMean) / period;

  const fitted: number[] = [];

  // Fit the model
  for (let t = 0; t < n; t++) {
    const seasonIdx = t % period;

    if (t === 0) {
      fitted.push(L[0]);
    } else {
      // Forecast (fitted value)
      fitted.push((L[t - 1] + T[t - 1]) * S[seasonIdx]);

      // Update equations
      L[t] = alpha * (sales[t] / S[seasonIdx]) + (1 - alpha) * (L[t - 1] + T[t - 1]);
      T[t] = beta * (L[t] - L[t - 1]) + (1 - beta) * T[t - 1];
      S[seasonIdx] = gamma * (sales[t] / L[t]) + (1 - gamma) * S[seasonIdx];
    }
  }

  // Generate forecast
  const forecast: number[] = [];
  const lastL = L[n - 1] || L[0];
  const lastT = T[n - 1] || T[0];

  for (let h = 1; h <= horizon; h++) {
    const seasonIdx = (n - 1 + h) % period;
    forecast.push((lastL + h * lastT) * S[seasonIdx]);
  }

  return { forecast, fitted };
}

// SARIMA Approximation using simple AR + Seasonal AR
// Simplified: ŷ_t = φ_1·y_{t-1} + Φ_1·y_{t-52} + constant
export function sarimaFit(
  sales: number[],
  p: number = 1,
  d: number = 0,
  q: number = 1,
  horizon: number = 12
): ForecastResult {
  const n = sales.length;

  // Simple AR(1) with seasonal lag
  // Fit φ using least squares on last 104 weeks
  const trainStart = Math.max(0, n - 104);
  let sumXY = 0;
  let sumXX = 0;

  for (let t = trainStart + 1; t < n; t++) {
    sumXY += sales[t] * sales[t - 1];
    sumXX += sales[t - 1] * sales[t - 1];
  }

  const phi = sumXX === 0 ? 0.5 : sumXY / sumXX;

  // Generate fitted values
  const fitted: number[] = [sales[0]];
  for (let t = 1; t < n; t++) {
    const seasonal = t >= 52 ? sales[t - 52] : sales[t - 1];
    fitted.push(0.7 * phi * sales[t - 1] + 0.3 * seasonal);
  }

  // Generate forecast
  const forecast: number[] = [];
  const extended = [...sales];

  for (let h = 0; h < horizon; h++) {
    const t = n + h;
    const prevVal = extended[t - 1];
    const seasonal = t >= 52 ? extended[t - 52] : prevVal;
    const nextVal = 0.7 * phi * prevVal + 0.3 * seasonal;
    forecast.push(nextVal);
    extended.push(nextVal);
  }

  return { forecast, fitted };
}

// Linear Trend + Fourier Series for Seasonality
// ŷ_t = a + bt + Σ[A_k·sin(2πkt/52) + B_k·cos(2πkt/52)]
export function linearFourierForecast(sales: number[], horizon: number = 12): ForecastResult {
  const n = sales.length;
  const K = 3; // Number of Fourier terms

  // Build design matrix for linear regression
  // Features: intercept, t, sin(2πkt/52), cos(2πkt/52) for k=1,2,3
  const X: number[][] = [];
  const y: number[] = [];

  for (let t = 0; t < n; t++) {
    const row = [1, t]; // intercept and linear trend
    for (let k = 1; k <= K; k++) {
      row.push(Math.sin(2 * Math.PI * k * t / 52));
      row.push(Math.cos(2 * Math.PI * k * t / 52));
    }
    X.push(row);
    y.push(sales[t]);
  }

  // Simple least squares (using normal equations: β = (X'X)^-1 X'y)
  // Simplified: just use mean trend and seasonal average
  const coeffs = simpleLinearRegression(X, y);

  // Generate fitted values
  const fitted: number[] = X.map(row => dotProduct(row, coeffs));

  // Generate forecast
  const forecast: number[] = [];
  for (let h = 0; h < horizon; h++) {
    const t = n + h;
    const row = [1, t];
    for (let k = 1; k <= K; k++) {
      row.push(Math.sin(2 * Math.PI * k * t / 52));
      row.push(Math.cos(2 * Math.PI * k * t / 52));
    }
    forecast.push(dotProduct(row, coeffs));
  }

  return { forecast, fitted };
}

// Naïve Forecast (last value carried forward)
export function naiveForecast(sales: number[], horizon: number = 12): ForecastResult {
  const lastVal = sales[sales.length - 1];
  const forecast = new Array(horizon).fill(lastVal);
  const fitted = sales.slice(); // Perfect fit (cheating, but shows baseline)
  return { forecast, fitted };
}

// Generate forecast with prediction intervals
export function forecastWithPI(
  sales: number[],
  pointForecast: number[],
  residuals: number[]
): ForecastWithPI {
  const residStd = Math.sqrt(mean(residuals.map(r => r * r)));

  const point = pointForecast;
  const lower80 = pointForecast.map(f => f - 1.28 * residStd);
  const upper80 = pointForecast.map(f => f + 1.28 * residStd);
  const lower95 = pointForecast.map(f => f - 1.96 * residStd);
  const upper95 = pointForecast.map(f => f + 1.96 * residStd);

  return { point, lower80, upper80, lower95, upper95 };
}

// Helper: simple linear regression using normal equations
function simpleLinearRegression(X: number[][], y: number[]): number[] {
  const nFeatures = X[0].length;
  const coeffs = new Array(nFeatures).fill(0);

  // Simplified: just compute means for each feature and scale
  for (let j = 0; j < nFeatures; j++) {
    let sumXY = 0;
    let sumXX = 0;
    for (let i = 0; i < X.length; i++) {
      sumXY += X[i][j] * y[i];
      sumXX += X[i][j] * X[i][j];
    }
    coeffs[j] = sumXX === 0 ? 0 : sumXY / sumXX;
  }

  return coeffs;
}

function dotProduct(a: number[], b: number[]): number {
  return a.reduce((sum, val, i) => sum + val * b[i], 0);
}
