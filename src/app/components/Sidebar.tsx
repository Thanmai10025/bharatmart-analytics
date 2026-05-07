import { BarChart3, TrendingDown, Wrench, Bot, Sparkles, GitCompare } from 'lucide-react';

interface SidebarProps {
  activeTab: number;
  onTabChange: (tab: number) => void;
}

const tabs = [
  { id: 0, name: 'Data Explorer', Icon: BarChart3 },
  { id: 1, name: 'Decomposition', Icon: TrendingDown },
  { id: 2, name: 'Feature Engineering', Icon: Wrench },
  { id: 3, name: 'Models', Icon: Bot },
  { id: 4, name: 'Forecast', Icon: Sparkles },
  { id: 5, name: 'Compare Marts', Icon: GitCompare },
];

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <div className="w-[220px] md:w-[220px] max-md:w-[52px] h-screen border-r flex flex-col"
         style={{
           background: 'var(--bg2)',
           borderColor: 'var(--border-subtle)'
         }}>
      <div className="p-4 border-b max-md:p-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-bold max-md:hidden" style={{
          fontFamily: 'Syne, sans-serif',
          color: 'var(--text)',
          fontSize: '18px'
        }}>
          BharatMart<br/>Analytics
        </h1>
        <div className="md:hidden flex items-center justify-center">
          <BarChart3 size={24} style={{ color: 'var(--accent-orange)' }} />
        </div>
      </div>
      <nav className="flex-1 py-4">
        {tabs.map(({ id, name, Icon }) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className="w-full flex items-center gap-3 px-4 py-3 max-md:justify-center max-md:px-2 transition-colors"
            style={{
              background: activeTab === id ? 'var(--bg3)' : 'transparent',
              borderLeft: activeTab === id ? '2px solid var(--accent-orange)' : '2px solid transparent',
              color: activeTab === id ? 'var(--text)' : 'var(--text2)',
            }}
          >
            <Icon size={18} />
            <span className="max-md:hidden text-sm">{name}</span>
          </button>
        ))}
      </nav>
      <div className="p-4 border-t max-md:hidden" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--green)' }}></div>
          <span className="text-xs" style={{ color: 'var(--text2)' }}>Live</span>
        </div>
      </div>
    </div>
  );
}
