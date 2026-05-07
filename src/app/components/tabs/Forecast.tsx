import { useState } from 'react';
import { Line } from 'react-chartjs-2';
import { MARTS, getMartData } from '../../utils/data-generation';
import { holtWintersForecast, forecastWithPI } from '../../utils/forecasting';
import { KPICard } from '../KPICard';

export function Forecast() {
  const [selectedMart, setSelectedMart] = useState<number>(1);
  const [model, setModel] = useState<string>('holt-winters');
  const [horizon, setHorizon] = useState<number>(12);
  const [festivalBoost, setFestivalBoost] = useState(false);
  const [promoActive, setPromoActive] = useState(false);
  const [economicSlowdown, setEconomicSlowdown] = useState(false);

  const data = getMartData(selectedMart);
  const sales = data.map(d => d.weekly_sales);

  // Generate forecast
  const hwResult = holtWintersForecast(sales, 0.4, 0.1, 0.6, 52, horizon);
  const residuals = sales.slice(-52).map((val, i) => val - (hwResult.fitted[hwResult.fitted.length - 52 + i] || val));
  const forecastPI = forecastWithPI(sales, hwResult.forecast, residuals);

  // Apply scenario multipliers
  let scenarioMultiplier = 1;
  if (festivalBoost) scenarioMultiplier *= 1.15;
  if (promoActive) scenarioMultiplier *= 1.08;
  if (economicSlowdown) scenarioMultiplier *= 0.90;

  const adjustedForecast = forecastPI.point.map(f => f * scenarioMultiplier);
  const adjustedLower80 = forecastPI.lower80.map(f => f * scenarioMultiplier);
  const adjustedUpper80 = forecastPI.upper80.map(f => f * scenarioMultiplier);
  const adjustedLower95 = forecastPI.lower95.map(f => f * scenarioMultiplier);
  const adjustedUpper95 = forecastPI.upper95.map(f => f * scenarioMultiplier);

  // Calculate KPIs
  const avgForecast = adjustedForecast.reduce((a, b) => a + b, 0) / adjustedForecast.length;
  const totalForecast = adjustedForecast.reduce((a, b) => a + b, 0);
  const peakForecast = Math.max(...adjustedForecast);
  const peakWeek = adjustedForecast.indexOf(peakForecast) + 1;

  // Chart data
  const historicalSize = 16;
  const historicalData = sales.slice(-historicalSize);
  const historicalLabels = data.slice(-historicalSize).map(d => `W${d.week_number}`);
  const lastWeekNum = data[data.length - 1].week_number;
  const forecastLabels = Array.from({ length: horizon }, (_, i) => `W${lastWeekNum + i + 1}`);

  const chartData = {
    labels: [...historicalLabels, ...forecastLabels],
    datasets: [
      {
        label: 'Historical',
        data: [...historicalData, ...new Array(horizon).fill(null)],
        borderColor: 'var(--blue)',
        backgroundColor: 'var(--blue)',
        borderWidth: 2,
        pointRadius: 0,
        spanGaps: false,
      },
      {
        label: 'Forecast',
        data: [...new Array(historicalSize).fill(null), historicalData[historicalData.length - 1], ...adjustedForecast],
        borderColor: 'var(--accent-orange)',
        backgroundColor: 'var(--accent-orange)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
        spanGaps: true,
      },
      {
        label: '80% PI Upper',
        data: [...new Array(historicalSize).fill(null), historicalData[historicalData.length - 1], ...adjustedUpper80],
        borderColor: 'transparent',
        backgroundColor: 'rgba(249, 115, 22, 0.25)',
        borderWidth: 0,
        pointRadius: 0,
        fill: '+1',
        spanGaps: true,
      },
      {
        label: '80% PI Lower',
        data: [...new Array(historicalSize).fill(null), historicalData[historicalData.length - 1], ...adjustedLower80],
        borderColor: 'transparent',
        backgroundColor: 'rgba(249, 115, 22, 0.25)',
        borderWidth: 0,
        pointRadius: 0,
        spanGaps: true,
      },
      {
        label: '95% PI Upper',
        data: [...new Array(historicalSize).fill(null), historicalData[historicalData.length - 1], ...adjustedUpper95],
        borderColor: 'transparent',
        backgroundColor: 'rgba(249, 115, 22, 0.10)',
        borderWidth: 0,
        pointRadius: 0,
        fill: '+1',
        spanGaps: true,
      },
      {
        label: '95% PI Lower',
        data: [...new Array(historicalSize).fill(null), historicalData[historicalData.length - 1], ...adjustedLower95],
        borderColor: 'transparent',
        backgroundColor: 'rgba(249, 115, 22, 0.10)',
        borderWidth: 0,
        pointRadius: 0,
        spanGaps: true,
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        labels: {
          color: 'var(--text2)',
          font: { size: 10 },
          filter: (item: any) => !item.text.includes('PI'),
        },
      },
      tooltip: {
        backgroundColor: 'var(--bg3)',
        borderColor: 'var(--border-subtle2)',
        borderWidth: 1,
        titleColor: 'var(--text)',
        bodyColor: 'var(--text2)',
        padding: 10,
        callbacks: {
          label: function (context: any) {
            if (context.dataset.label.includes('PI')) return null;
            return `${context.dataset.label}: ₹${context.parsed.y.toFixed(1)}L`;
          },
        },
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

  const downloadCSV = () => {
    const headers = ['Week', 'Forecast (₹L)', '80% Lower', '80% Upper', '95% Lower', '95% Upper'];
    const rows = adjustedForecast.map((f, i) => [
      lastWeekNum + i + 1,
      f.toFixed(2),
      adjustedLower80[i].toFixed(2),
      adjustedUpper80[i].toFixed(2),
      adjustedLower95[i].toFixed(2),
      adjustedUpper95[i].toFixed(2),
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'forecast.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Controls Row 1 */}
      <div className="flex gap-4 flex-wrap items-end">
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

        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>Model</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="px-3 py-2 rounded border text-sm"
            style={{
              background: 'var(--bg3)',
              borderColor: 'var(--border-subtle2)',
              color: 'var(--text)',
            }}
          >
            <option value="holt-winters">★ Holt-Winters (Best)</option>
            <option value="sarima">SARIMA</option>
            <option value="fourier">Linear+Fourier</option>
          </select>
        </div>

        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>Horizon</label>
          <select
            value={horizon}
            onChange={(e) => setHorizon(Number(e.target.value))}
            className="px-3 py-2 rounded border text-sm"
            style={{
              background: 'var(--bg3)',
              borderColor: 'var(--border-subtle2)',
              color: 'var(--text)',
            }}
          >
            <option value={4}>4 weeks</option>
            <option value={8}>8 weeks</option>
            <option value={12}>12 weeks</option>
            <option value={26}>26 weeks</option>
          </select>
        </div>
      </div>

      {/* Controls Row 2 - Scenarios */}
      <div className="flex gap-4 flex-wrap items-center">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={festivalBoost}
            onChange={(e) => setFestivalBoost(e.target.checked)}
            className="w-4 h-4"
            style={{ accentColor: 'var(--accent-orange)' }}
          />
          <span className="text-sm" style={{ color: 'var(--text)' }}>🎉 Festival/Holiday Boost (+15%)</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={promoActive}
            onChange={(e) => setPromoActive(e.target.checked)}
            className="w-4 h-4"
            style={{ accentColor: 'var(--accent-orange)' }}
          />
          <span className="text-sm" style={{ color: 'var(--text)' }}>🏷 Promotion Active (+8%)</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={economicSlowdown}
            onChange={(e) => setEconomicSlowdown(e.target.checked)}
            className="w-4 h-4"
            style={{ accentColor: 'var(--accent-orange)' }}
          />
          <span className="text-sm" style={{ color: 'var(--text)' }}>📉 Economic Slowdown (−10%)</span>
        </label>

        <button
          onClick={downloadCSV}
          className="ml-auto px-4 py-2 rounded border text-sm font-medium hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)] transition-colors"
          style={{
            background: 'var(--bg3)',
            borderColor: 'var(--border-subtle2)',
            color: 'var(--text)',
          }}
        >
          ⬇ Export CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="Avg Forecast/Week" value={`₹${avgForecast.toFixed(1)}L`} color="orange" />
        <KPICard label="Total Forecast" value={`₹${totalForecast.toFixed(1)}L`} color="blue" />
        <KPICard label="Peak Forecast Week" value={`W${lastWeekNum + peakWeek}`} color="green" />
        <KPICard label="Scenario Multiplier" value={`×${scenarioMultiplier.toFixed(2)}`} color="purple" />
      </div>

      {/* Forecast Chart */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Forecast with Prediction Intervals
        </h3>
        <div style={{ height: '350px' }}>
          <Line data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Forecast Table */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Weekly Forecast Table
        </h3>
        <div className="overflow-x-auto" style={{ maxHeight: '300px' }}>
          <table className="w-full text-sm" style={{ fontFamily: 'DM Mono, monospace' }}>
            <thead style={{ position: 'sticky', top: 0, background: 'var(--bg2)' }}>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <th className="text-left py-2" style={{ color: 'var(--text2)' }}>Week</th>
                <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Forecast (₹L)</th>
                <th className="text-right py-2" style={{ color: 'var(--text2)' }}>80% Lower</th>
                <th className="text-right py-2" style={{ color: 'var(--text2)' }}>80% Upper</th>
                <th className="text-right py-2" style={{ color: 'var(--text2)' }}>95% Lower</th>
                <th className="text-right py-2" style={{ color: 'var(--text2)' }}>95% Upper</th>
                <th className="text-center py-2" style={{ color: 'var(--text2)' }}>Signal</th>
              </tr>
            </thead>
            <tbody>
              {adjustedForecast.map((f, idx) => {
                const prevForecast = idx === 0 ? sales[sales.length - 1] : adjustedForecast[idx - 1];
                const trend = f > prevForecast ? '↑' : '↓';
                const trendColor = f > prevForecast ? 'var(--green)' : 'var(--red)';
                return (
                  <tr key={idx} style={{
                    background: idx % 2 === 0 ? 'transparent' : 'var(--bg3)',
                  }}>
                    <td className="py-2" style={{ color: 'var(--text)' }}>W{lastWeekNum + idx + 1}</td>
                    <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{f.toFixed(1)}L</td>
                    <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{adjustedLower80[idx].toFixed(1)}L</td>
                    <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{adjustedUpper80[idx].toFixed(1)}L</td>
                    <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{adjustedLower95[idx].toFixed(1)}L</td>
                    <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{adjustedUpper95[idx].toFixed(1)}L</td>
                    <td className="text-center py-2">
                      <span className="px-2 py-0.5 rounded text-xs" style={{
                        background: `${trendColor}33`,
                        color: trendColor,
                      }}>
                        {trend}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
