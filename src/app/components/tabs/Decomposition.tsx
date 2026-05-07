import { useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import { MARTS, getMartData } from '../../utils/data-generation';
import { decompose, getSeasonalityLabel } from '../../utils/decomposition';
import { KPICard } from '../KPICard';

export function Decomposition() {
  const [selectedMart, setSelectedMart] = useState<number>(1);
  const [maWindow, setMaWindow] = useState<number>(12);
  const [seasonalityType, setSeasonalityType] = useState<'additive' | 'multiplicative'>('additive');

  const data = getMartData(selectedMart);
  const sales = data.map(d => d.weekly_sales);
  const decomp = decompose(sales, maWindow, seasonalityType);

  const labels = data.map(d => `W${d.week_number}`);

  // Calculate KPIs
  const validTrend = decomp.trend.filter(t => !isNaN(t));
  const validResiduals = decomp.residual.filter(r => !isNaN(r));
  const trendMAE = validResiduals.reduce((sum, r) => sum + Math.abs(r), 0) / validResiduals.length;
  const peakWeek = data.find((d, i) => decomp.seasonal[i] === Math.max(...decomp.seasonal))?.week_number || 0;

  const downloadCSV = () => {
    const headers = ['Week', 'Date', 'Sales', 'Trend', 'Seasonal', 'Residual'];
    const rows = data.map((d, i) => [
      d.week_number,
      d.date,
      sales[i].toFixed(2),
      isNaN(decomp.trend[i]) ? '' : decomp.trend[i].toFixed(2),
      decomp.seasonal[i].toFixed(2),
      isNaN(decomp.residual[i]) ? '' : decomp.residual[i].toFixed(2),
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'decomposition.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const chartOptions: any = {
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
        ticks: { color: 'var(--text3)', font: { size: 9 }, maxTicksLimit: 20 },
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
      y: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
    },
  };

  const originalData = {
    labels,
    datasets: [{
      label: 'Original',
      data: sales,
      borderColor: MARTS[selectedMart - 1].color,
      backgroundColor: MARTS[selectedMart - 1].color,
      borderWidth: 2,
      pointRadius: 0,
    }],
  };

  const trendData = {
    labels,
    datasets: [{
      label: 'Trend',
      data: decomp.trend,
      borderColor: 'var(--blue)',
      backgroundColor: 'var(--blue)',
      borderWidth: 2,
      pointRadius: 0,
    }],
  };

  const seasonalData = {
    labels,
    datasets: [{
      label: 'Seasonal',
      data: decomp.seasonal,
      backgroundColor: MARTS[selectedMart - 1].color,
    }],
  };

  const residualData = {
    labels,
    datasets: [{
      label: 'Residual',
      data: decomp.residual,
      backgroundColor: decomp.residual.map((r, i) =>
        decomp.outliers.includes(i) ? 'var(--red)' : MARTS[selectedMart - 1].color
      ),
    }],
  };

  return (
    <div className="p-6 space-y-6">
      {/* Controls */}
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
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>MA Window</label>
          <select
            value={maWindow}
            onChange={(e) => setMaWindow(Number(e.target.value))}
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

        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>Seasonality Type</label>
          <select
            value={seasonalityType}
            onChange={(e) => setSeasonalityType(e.target.value as any)}
            className="px-3 py-2 rounded border text-sm"
            style={{
              background: 'var(--bg3)',
              borderColor: 'var(--border-subtle2)',
              color: 'var(--text)',
            }}
          >
            <option value="additive">Additive</option>
            <option value="multiplicative">Multiplicative</option>
          </select>
        </div>

        <button
          onClick={downloadCSV}
          className="px-4 py-2 rounded border text-sm font-medium hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)] transition-colors"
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
        <KPICard
          label="Seasonality Strength"
          value={decomp.seasonalityStrength.toFixed(2)}
          color="orange"
          subtitle={getSeasonalityLabel(decomp.seasonalityStrength)}
        />
        <KPICard label="MA Window" value={`${maWindow} weeks`} color="blue" />
        <KPICard label="Trend MAE" value={`₹${trendMAE.toFixed(1)}L`} color="green" />
        <KPICard label="Peak Week" value={`W${peakWeek}`} color="purple" />
      </div>

      {/* Charts */}
      <div className="space-y-4">
        <div className="rounded-lg p-4 border" style={{
          background: 'var(--bg2)',
          borderColor: 'var(--border-subtle)',
        }}>
          <h3 className="mb-4 text-sm" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
            Original Series
          </h3>
          <div style={{ height: '180px' }}>
            <Line data={originalData} options={chartOptions} />
          </div>
        </div>

        <div className="rounded-lg p-4 border" style={{
          background: 'var(--bg2)',
          borderColor: 'var(--border-subtle)',
        }}>
          <h3 className="mb-4 text-sm" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
            Trend (Moving Average)
          </h3>
          <div style={{ height: '180px' }}>
            <Line data={trendData} options={chartOptions} />
          </div>
        </div>

        <div className="rounded-lg p-4 border" style={{
          background: 'var(--bg2)',
          borderColor: 'var(--border-subtle)',
        }}>
          <h3 className="mb-4 text-sm" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
            Seasonal Component
          </h3>
          <div style={{ height: '180px' }}>
            <Bar data={seasonalData} options={{ ...chartOptions, scales: { ...chartOptions.scales, x: { ...chartOptions.scales.x, display: false } } }} />
          </div>
        </div>

        <div className="rounded-lg p-4 border" style={{
          background: 'var(--bg2)',
          borderColor: 'var(--border-subtle)',
        }}>
          <h3 className="mb-4 text-sm" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
            Residuals
          </h3>
          <p className="text-xs mb-2" style={{ color: 'var(--text2)' }}>
            {decomp.outliers.length} outliers detected (|residual| &gt; 2σ)
          </p>
          <div style={{ height: '180px' }}>
            <Bar data={residualData} options={{ ...chartOptions, scales: { ...chartOptions.scales, x: { ...chartOptions.scales.x, display: false } } }} />
          </div>
        </div>
      </div>
    </div>
  );
}
