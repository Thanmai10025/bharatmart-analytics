interface KPICardProps {
  label: string;
  value: string | number;
  color?: 'orange' | 'blue' | 'green' | 'purple';
  subtitle?: string;
}

export function KPICard({ label, value, color = 'orange', subtitle }: KPICardProps) {
  const colorMap = {
    orange: 'var(--accent-orange)',
    blue: 'var(--blue)',
    green: 'var(--green)',
    purple: 'var(--purple)',
  };

  return (
    <div className="rounded-lg p-4 border" style={{
      background: 'var(--bg2)',
      borderColor: 'var(--border-subtle)',
      borderTopWidth: '2px',
      borderTopColor: colorMap[color],
    }}>
      <div className="text-xs mb-1" style={{ color: 'var(--text2)' }}>{label}</div>
      <div className="font-bold" style={{
        fontFamily: 'Syne, sans-serif',
        fontSize: '24px',
        color: 'var(--text)',
      }}>{value}</div>
      {subtitle && (
        <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>{subtitle}</div>
      )}
    </div>
  );
}
