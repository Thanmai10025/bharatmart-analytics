import { useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { MARTS, getMartData } from '../../utils/data-generation';
import { KPICard } from '../KPICard';

interface Feature {
  name: string;
  importance: number;
  category: 'lag' | 'rolling' | 'calendar' | 'external';
}

const ALL_FEATURES: Feature[] = [
  { name: 'lag_1', importance: 0.82, category: 'lag' },
  { name: 'lag_4', importance: 0.71, category: 'lag' },
  { name: 'lag_52', importance: 0.68, category: 'lag' },
  { name: 'rolling_mean_4', importance: 0.77, category: 'rolling' },
  { name: 'rolling_std_4', importance: 0.44, category: 'rolling' },
  { name: 'week_of_year', importance: 0.63, category: 'calendar' },
  { name: 'month', importance: 0.55, category: 'calendar' },
  { name: 'is_holiday', importance: 0.88, category: 'calendar' },
  { name: 'is_promo', importance: 0.72, category: 'calendar' },
  { name: 'temperature', importance: 0.31, category: 'external' },
  { name: 'fuel_price', importance: 0.22, category: 'external' },
  { name: 'unemployment', importance: 0.19, category: 'external' },
];

export function FeatureEngineering() {
  const [selectedMart, setSelectedMart] = useState<number>(1);
  const [enabledFeatures, setEnabledFeatures] = useState<Set<string>>(
    new Set(ALL_FEATURES.map(f => f.name))
  );

  const toggleFeature = (name: string) => {
    const newEnabled = new Set(enabledFeatures);
    if (newEnabled.has(name)) {
      newEnabled.delete(name);
    } else {
      newEnabled.add(name);
    }
    setEnabledFeatures(newEnabled);
  };

  const enabledFeaturesArray = ALL_FEATURES.filter(f => enabledFeatures.has(f.name));
  const topFeature = enabledFeaturesArray.reduce((a, b) => a.importance > b.importance ? a : b, enabledFeaturesArray[0]);
  const lagCount = enabledFeaturesArray.filter(f => f.category === 'lag').length;
  const calendarCount = enabledFeaturesArray.filter(f => f.category === 'calendar').length;

  // Chart data
  const sortedFeatures = [...enabledFeaturesArray].sort((a, b) => b.importance - a.importance);

  const chartData = {
    labels: sortedFeatures.map(f => f.name),
    datasets: [{
      label: 'Importance',
      data: sortedFeatures.map(f => f.importance),
      backgroundColor: sortedFeatures.map(f =>
        f.importance > 0.7 ? 'var(--green)' :
          f.importance > 0.4 ? 'var(--blue)' : 'var(--text3)'
      ),
    }],
  };

  const chartOptions: any = {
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
        max: 1,
      },
      y: {
        ticks: { color: 'var(--text3)', font: { size: 9 } },
        grid: { display: false },
      },
    },
  };

  // Get mart data for preview
  const data = getMartData(selectedMart);
  const previewData = data.slice(-10);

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
          onClick={() => setEnabledFeatures(new Set(ALL_FEATURES.map(f => f.name)))}
          className="px-4 py-2 rounded text-sm font-medium"
          style={{
            background: 'var(--accent-orange)',
            color: 'white',
          }}
        >
          Regenerate
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard
          label="Active Features"
          value={`${enabledFeatures.size} / ${ALL_FEATURES.length}`}
          color="orange"
        />
        <KPICard
          label="Top Feature"
          value={topFeature?.name || 'None'}
          color="blue"
          subtitle={`Importance: ${topFeature?.importance.toFixed(2)}`}
        />
        <KPICard label="Lag Features" value={lagCount} color="green" />
        <KPICard label="Calendar Features" value={calendarCount} color="purple" />
      </div>

      {/* Feature Importance Chart */}
      <div className="rounded-lg p-4 border" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Feature Importance
        </h3>
        <div style={{ height: '300px' }}>
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Feature Toggles */}
      <div>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Feature Toggles
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {ALL_FEATURES.map(feature => (
            <button
              key={feature.name}
              onClick={() => toggleFeature(feature.name)}
              className="p-3 rounded border text-left transition-all"
              style={{
                background: 'var(--bg3)',
                borderColor: enabledFeatures.has(feature.name) ? 'var(--accent-orange)' : 'var(--border-subtle)',
                borderWidth: '2px',
                color: 'var(--text)',
              }}
            >
              <div className="text-sm font-medium">{feature.name}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text2)' }}>
                {feature.importance.toFixed(2)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Preview Table */}
      <div className="rounded-lg p-4 border overflow-x-auto" style={{
        background: 'var(--bg2)',
        borderColor: 'var(--border-subtle)',
      }}>
        <h3 className="mb-4" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text)' }}>
          Feature Preview (Last 10 Weeks)
        </h3>
        <table className="w-full text-sm" style={{ fontFamily: 'DM Mono, monospace' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <th className="text-left py-2" style={{ color: 'var(--text2)' }}>Week</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Sales</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>WoY</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Month</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Holiday</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Promo</th>
              <th className="text-right py-2" style={{ color: 'var(--text2)' }}>Temp</th>
            </tr>
          </thead>
          <tbody>
            {previewData.map((row, idx) => (
              <tr key={idx} style={{
                background: idx % 2 === 0 ? 'transparent' : 'var(--bg3)',
              }}>
                <td className="py-2" style={{ color: 'var(--text)' }}>W{row.week_number}</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>₹{row.weekly_sales.toFixed(1)}L</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>{row.week_of_year}</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>{row.month}</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>{row.is_holiday ? '✓' : '—'}</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>{row.is_promo ? '✓' : '—'}</td>
                <td className="text-right py-2" style={{ color: 'var(--text)' }}>{row.temperature}°C</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
