import { useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import { MARTS, getMartData } from '../../utils/data-generation';
import { holtWintersForecast, sarimaFit, linearFourierForecast, naiveForecast } from '../../utils/forecasting';
import { calcMetrics } from '../../utils/stats';
import { acf, acfConfidenceBound } from '../../utils/stats';
import { KPICard } from '../KPICard';

export function Models() {
  const [selectedMart, setSelectedMart] = useState<number>(1);
  const [alpha, setAlpha] = useState(0.40);
  const [beta, setBeta] = useState(0.10);
  const [gamma, setGamma] = useState(0.60);
  const [p, setP] = useState(1);
  const [d, setD] = useState(0);
  const [q, setQ] = useState(1);

  const data = getMartData(selectedMart);
  const sales = data.map(d => d.weekly_sales);

  // Split into train and test (last 12 weeks as test)
  const trainSize = sales.length - 12;
  const trainSales = sales.slice(0, trainSize);
  const testSales = sales.slice(trainSize);

  // Fit models
  const hwResult = holtWintersForecast(trainSales, alpha, beta, gamma, 52, 12);
  const sarimaResult = sarimaFit(trainSales, p, d, q, 12);
  const fourierResult = linearFourierForecast(trainSales, 12);
  const naiveResult = naiveForecast(trainSales, 12);

  // Calculate metrics
  const hwMetrics = calcMetrics(testSales, hwResult.forecast);
  const sarimaMetrics = calcMetrics(testSales, sarimaResult.forecast);
  const fourierMetrics = calcMetrics(testSales, fourierResult.forecast);
  const naiveMetrics = calcMetrics(testSales, naiveResult.forecast);

  const models = [
    { name: 'Holt-Winters', metrics: hwMetrics, forecast: hwResult.forecast },
    { name: 'SARIMA', metrics: sarimaMetrics, forecast: sarimaResult.forecast },
    { name: 'Linear+Fourier', metrics: fourierMetrics, forecast: fourierResult.forecast },
    { name: 'Naïve', metrics: naiveMetrics, forecast: naiveResult.forecast },
  ];

  // Find best model
  const bestModel = models.reduce((a, b) => a.metrics.mae < b.metrics.mae ? a : b);
  const improvement = ((naiveMetrics.mae - bestModel.metrics.mae) / naiveMetrics.mae * 100).toFixed(1);

  // Chart data
  const testWeeks = data.slice(trainSize).map(d => `W${d.week_number}`);

  const modelChartData = {
    labels: testWeeks,
    datasets: [
      {
        label: 'Actual',
        data: testSales,
        borderColor: 'var(--text2)',
        backgroundColor: 'var(--text2)',
        borderWidth: 2,
        pointRadius: 3,
      },
      {
        label: 'Holt-Winters',
        data: hwResult.forecast,
        borderColor: 'var(--blue)',
        backgroundColor: 'var(--blue)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
      },
      {
        label: 'SARIMA',
        data: sarimaResult.forecast,
        borderColor: 'var(--green)',
        backgroundColor: 'var(--green)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
      },
      {
        label: 'Linear+Fourier',
        data: fourierResult.forecast,
        borderColor: 'var(--accent-orange)',
        backgroundColor: 'var(--accent-orange)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
      },
      {
        label: 'Naïve',
        data: naiveResult.forecast,
        borderColor: 'var(--purple)',
        backgroundColor: 'var(--purple)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        labels: { color: 'var(--text2)', font: { size: 10 } },
      },
      tooltip: {
        backgroundColor: 'var(--bg3)',
        borderColor: 'var(--border-subtle2)',
        borderWidth: 1,
        titleColor: 'var(--text)',
        bodyColor: 'var(--text2)',
        padding: 10,
      },
    },
    scales: {
      x: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
      y: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
    },
  };

  // ACF data
  const residuals = testSales.map((val, i) => val - hwResult.forecast[i]);
  const acfValues = acf(residuals, 20);
  const confBound = acfConfidenceBound(residuals.length);

  const acfChartData = {
    labels: acfValues.map((_, i) => `Lag ${i}`),
    datasets: [{
      label: 'ACF',
      data: acfValues,
      backgroundColor: acfValues.map(v => Math.abs(v) > confBound ? 'var(--red)' : 'var(--blue)'),
    }],
  };

  const acfChartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'var(--bg3)',
        borderColor: 'var(--border-subtle2)',
        borderWidth: 1,
        titleColor: 'var(--text)',
        bodyColor: 'var(--text2)',
        padding: 10,
      },
    },
    scales: {
      x: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { display: false },
      },
      y: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { color: 'rgba(255,255,255,0.05)' },
        min: -1,
        max: 1,
      },
    },
  };

  return (
    <div className="p-6 space-y-6">
      {/* Controls */}
      <div className="flex gap-4 items-end">
        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>Mart</label>
          <select
            value={selectedMart}
            onChange={(e) => setSelectedMart(Number(e.target.value))}
            className="px-3 py-2 rounded border text-sm"
            style={{
              background: 'var(--bg3)',
              borderColor: 'var(--border-subtle2)',
              color: 'var(--text)',
            }}
          >
            {MARTS.map(mart => (
              <option key={mart.id} value={mart.id}>{mart.name}</option>
            ))}
          </select>
        </div>

        <button
          className="px-4 py-2 rounded text-sm font-medium"
          style={{
            background: 'var(--accent-orange)',
            color: 'white',
          }}
        >
          ▶ Train All Models
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="Best Model" value={bestModel.name} color="orange" />
        <KPICard label="Best R²" value={bestModel.metrics.r2.toFixed(3)} color="blue" />
        <KPICard label="Best MAPE" value={`${bestModel.metrics.mape.toFixed(1)}%`} color="green" />
        <KPICard
          label="vs Naïve"
          value={`${improvement}%`}
          color="purple"
          subtitle="MAE reduction"
        />
      </div>

      {/* Parameter Controls */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-lg p-4 border" style={{
          background: 'var(--bg2)',
          borderColor: 'var(--border-subtle)',
        }}>
          <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
            Holt-Winters ETS
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>
                Alpha (α): {alpha.toFixed(2)}
              </label>
              <input
                type="range"
                min={0.05}
                max={0.95}
                step={0.05}
                value={alpha}
                onChange={(e) => setAlpha(Number(e.target.value))}
                className="w-full"
                style={{ accentColor: 'var(--accent-orange)' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>
                Beta (β): {beta.toFixed(2)}
              </label>
              <input
                type="range"
                min={0.01}
                max={0.50}
                step={0.01}
                value={beta}
                onChange={(e) => setBeta(Number(e.target.value))}
                className="w-full"
                style={{ accentColor: 'var(--accent-orange)' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>
                Gamma (γ): {gamma.toFixed(2)}
              </label>
              <input
                type="range"
                min={0.05}
                max={0.95}
                step={0.05}
                value={gamma}
                onChange={(e) => setGamma(Number(e.target.value))}
                className="w-full"
                style={{ accentColor: 'var(--accent-orange)' }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg p-4 border" style={{
          background: 'var(--bg2)',
          borderColor: 'var(--border-subtle)',
        }}>
          <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
            SARIMA Parameters
          </h3>
          <p className="text-xs mb-3" style={{ color: 'var(--text2)' }}>Seasonal period = 52 weeks</p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>p</label>
              <select
                value={p}
                onChange={(e) => setP(Number(e.target.value))}
                className="w-full px-2 py-1 rounded border text-sm"
                style={{
                  background: 'var(--bg3)',
                  borderColor: 'var(--border-subtle2)',
                  color: 'var(--text)',
                }}
              >
                {[0, 1, 2].map(val => <option key={val} value={val}>{val}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>d</label>
              <select
                value={d}
                onChange={(e) => setD(Number(e.target.value))}
                className="w-full px-2 py-1 rounded border text-sm"
                style={{
                  background: 'var(--bg3)',
                  borderColor: 'var(--border-subtle2)',
                  color: 'var(--text)',
                }}
              >
                {[0, 1, 2].map(val => <option key={val} value={val}>{val}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>q</label>
              <select
                value={q}
                onChange={(e) => setQ(Number(e.target.value))}
                className="w-full px-2 py-1 rounded border text-sm"
                style={{
                  background: 'var(--bg3)',
                  borderColor: 'var(--border-subtle2)',
                  color: 'var(--text)',
                }}
              >
                {[0, 1, 2].map(val => <option key={val} value={val}>{val}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Model Fit Chart */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Model Comparison (12-Week Test Set)
        </h3>
        <div style={{ height: '300px' }}>
          <Line data={modelChartData} options={chartOptions} />
        </div>
      </div>

      {/* Metrics Table */}
      <div className="rounded-lg p-4 border overflow-x-auto" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Model Metrics
        </h3>
        <table className="w-full text-sm" style={{ fontFamily: 'DM Mono, monospace' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <th className="text-left py-2" style={{ color: 'var(--text2)' }}>Model</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>MAE (₹L)</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>RMSE</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>MAPE (%)</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>R²</th>
            </tr>
          </thead>
          <tbody>
            {models.map((model, idx) => {
              const isBest = model.name === bestModel.name;
              const isWorst = model.name === 'Naïve';
              return (
                <tr key={idx} style={{
                  background: idx % 2 === 0 ? 'transparent' : 'var(--bg3)',
                }}>
                  <td className="py-2" style={{ color: 'var(--text)' }}>
                    {model.name}
                    {isBest && <span className="ml-2 text-xs px-2 py-0.5 rounded" style={{
                      background: 'rgba(34, 197, 94, 0.15)',
                      color: 'var(--green)',
                    }}>★ Best</span>}
                    {isWorst && <span className="ml-2 text-xs px-2 py-0.5 rounded" style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      color: 'var(--red)',
                    }}>Baseline</span>}
                  </td>
                  <td className="text-right py-2" style={{ color: 'var(--text)' }}>
                    {model.metrics.mae.toFixed(2)}
                  </td>
                  <td className="text-right py-2" style={{ color: 'var(--text)' }}>
                    {model.metrics.rmse.toFixed(2)}
                  </td>
                  <td className="text-right py-2" style={{ color: 'var(--text)' }}>
                    {model.metrics.mape.toFixed(1)}
                  </td>
                  <td className="text-right py-2" style={{ color: 'var(--text)' }}>
                    {model.metrics.r2.toFixed(3)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ACF Chart */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Autocorrelation Function (ACF)
        </h3>
        <p className="text-xs mb-3" style={{ color: 'var(--text2)' }}>
          Red bars indicate significant autocorrelation (|ACF| &gt; ±{confBound.toFixed(3)})
        </p>
        <div style={{ height: '250px' }}>
          <Bar data={acfChartData} options={acfChartOptions} />
        </div>
      </div>
    </div>
  );
}
