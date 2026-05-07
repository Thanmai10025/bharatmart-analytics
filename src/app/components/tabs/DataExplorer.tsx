import { useState, useEffect, useRef } from 'react';
import { Chart as ChartJS, registerables } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { MARTS, getMartData, getAllMartData } from '../../utils/data-generation';
import { statsOf, pearsonCorr } from '../../utils/stats';
import { KPICard } from '../KPICard';

ChartJS.register(...registerables);

export function DataExplorer() {
  const [selectedMart, setSelectedMart] = useState<number>(0); // 0 = All
  const [fromWeek, setFromWeek] = useState(1);
  const [toWeek, setToWeek] = useState(156);

  // Get filtered data
  const getFilteredData = () => {
    if (selectedMart === 0) {
      return getAllMartData().map(data =>
        data.filter(d => d.week_number >= fromWeek && d.week_number <= toWeek)
      );
    } else {
      return [getMartData(selectedMart).filter(d => d.week_number >= fromWeek && d.week_number <= toWeek)];
    }
  };

  const filteredData = getFilteredData();

  // Calculate KPIs
  const calculateKPIs = () => {
    const allSales = filteredData.flat().map(d => d.weekly_sales);
    const stats = statsOf(allSales);

    const firstWeekAvg = filteredData.flat()
      .filter(d => d.week_number === fromWeek)
      .reduce((sum, d) => sum + d.weekly_sales, 0) / Math.max(1, filteredData.length);

    const lastWeekAvg = filteredData.flat()
      .filter(d => d.week_number === toWeek)
      .reduce((sum, d) => sum + d.weekly_sales, 0) / Math.max(1, filteredData.length);

    const growth = firstWeekAvg === 0 ? 0 : ((lastWeekAvg - firstWeekAvg) / firstWeekAvg) * 100;

    return {
      avgWeeklySales: stats.mean.toFixed(1),
      peakWeekSales: stats.max.toFixed(1),
      growth: growth.toFixed(1),
      stdDev: stats.std.toFixed(1),
    };
  };

  const kpis = calculateKPIs();

  // Sales chart data
  const salesChartData = {
    labels: filteredData[0]?.map(d => `W${d.week_number}`) || [],
    datasets: selectedMart === 0
      ? MARTS.map((mart, idx) => ({
          label: mart.name,
          data: filteredData[idx]?.map(d => d.weekly_sales) || [],
          borderColor: mart.color,
          backgroundColor: mart.color,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 5,
        }))
      : [{
          label: MARTS[selectedMart - 1]?.name || '',
          data: filteredData[0]?.map(d => d.weekly_sales) || [],
          borderColor: MARTS[selectedMart - 1]?.color || '#3b82f6',
          backgroundColor: MARTS[selectedMart - 1]?.color || '#3b82f6',
          borderWidth: 2,
          pointRadius: filteredData[0]?.map(d => d.is_holiday ? 4 : 0) || [],
          pointBackgroundColor: 'var(--red)',
          pointHoverRadius: 5,
        }],
  };

  // Correlation data
  const getCorrelationData = () => {
    const data = selectedMart === 0 ? filteredData.flat() : filteredData[0] || [];
    const sales = data.map(d => d.weekly_sales);
    const temperature = data.map(d => d.temperature);
    const fuelPrice = data.map(d => d.fuel_price);
    const unemployment = data.map(d => d.unemployment);
    const promo = data.map(d => d.is_promo);

    return [
      { label: 'Temperature', value: pearsonCorr(sales, temperature) },
      { label: 'Fuel Price', value: pearsonCorr(sales, fuelPrice) },
      { label: 'Unemployment', value: pearsonCorr(sales, unemployment) },
      { label: 'Promotion', value: pearsonCorr(sales, promo) },
    ];
  };

  const correlations = getCorrelationData();

  const correlationChartData = {
    labels: correlations.map(c => c.label),
    datasets: [{
      label: 'Correlation',
      data: correlations.map(c => c.value),
      backgroundColor: correlations.map(c => c.value >= 0 ? 'var(--green)' : 'var(--red)'),
    }],
  };

  // Chart options
  const lineChartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, labels: { color: 'var(--text2)', font: { size: 10 } } },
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

  const barChartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y' as const,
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
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
      y: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { display: false },
      },
    },
  };

  // Stats table
  const getStatsTableData = () => {
    if (selectedMart === 0) {
      return MARTS.map((mart, idx) => {
        const data = filteredData[idx] || [];
        const sales = data.map(d => d.weekly_sales);
        const stats = statsOf(sales);
        const peakWeek = data.find(d => d.weekly_sales === stats.max)?.week_number || 0;
        return {
          mart: mart.name,
          ...stats,
          peakWeek,
        };
      });
    } else {
      const mart = MARTS[selectedMart - 1];
      const data = filteredData[0] || [];
      const sales = data.map(d => d.weekly_sales);
      const stats = statsOf(sales);
      const peakWeek = data.find(d => d.weekly_sales === stats.max)?.week_number || 0;
      return [{
        mart: mart.name,
        ...stats,
        peakWeek,
      }];
    }
  };

  const statsTableData = getStatsTableData();

  return (
    <div className="p-6 space-y-6">
      {/* Controls */}
      <div className="flex gap-4 flex-wrap items-center">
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
            <option value={0}>All Marts</option>
            {MARTS.map(mart => (
              <option key={mart.id} value={mart.id}>{mart.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>
            From Week: W{fromWeek}
          </label>
          <input
            type="range"
            min={1}
            max={140}
            value={fromWeek}
            onChange={(e) => setFromWeek(Number(e.target.value))}
            className="w-full"
            style={{ accentColor: 'var(--accent-orange)' }}
          />
        </div>

        <div className="flex-1">
          <label className="block text-xs mb-1" style={{ color: 'var(--text2)' }}>
            To Week: W{toWeek}
          </label>
          <input
            type="range"
            min={15}
            max={156}
            value={toWeek}
            onChange={(e) => setToWeek(Number(e.target.value))}
            className="w-full"
            style={{ accentColor: 'var(--accent-orange)' }}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="Avg Weekly Sales" value={`₹${kpis.avgWeeklySales}L`} color="orange" />
        <KPICard label="Peak Week Sales" value={`₹${kpis.peakWeekSales}L`} color="blue" />
        <KPICard label="Overall Growth" value={`${kpis.growth}%`} color="green" />
        <KPICard label="Std Deviation" value={`₹${kpis.stdDev}L`} color="purple" />
      </div>

      {/* Sales Chart */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{
          fontFamily: 'Syne, sans-serif',
          color: 'var(--text)',
        }}>Weekly Sales Trend</h3>
        <div style={{ height: '300px' }}>
          <Line data={salesChartData} options={lineChartOptions} />
        </div>
      </div>

      {/* Correlation Chart */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{
          fontFamily: 'Syne, sans-serif',
          color: 'var(--text)',
        }}>Sales Correlation Factors</h3>
        <div style={{ height: '200px' }}>
          <Bar data={correlationChartData} options={barChartOptions} />
        </div>
      </div>

      {/* Stats Table */}
      <div className="rounded-lg p-4 border overflow-x-auto" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{
          fontFamily: 'Syne, sans-serif',
          color: 'var(--text)',
        }}>Summary Statistics</h3>
        <table className="w-full text-sm" style={{ fontFamily: 'DM Mono, monospace' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <th className="text-left py-2" style={{ color: 'var(--text2)' }}>Mart</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Mean</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Median</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Std Dev</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Min</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Max</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Peak Week</th>
            </tr>
          </thead>
          <tbody>
            {statsTableData.map((row, idx) => (
              <tr key={idx} style={{
                background: idx % 2 === 0 ? 'transparent' : 'var(--bg3)',
              }}>
                <td className="py-2" style={{ color: 'var(--text)' }}>{row.mart}</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{row.mean.toFixed(1)}L</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{row.median.toFixed(1)}L</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{row.std.toFixed(1)}L</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{row.min.toFixed(1)}L</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{row.max.toFixed(1)}L</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>W{row.peakWeek}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
