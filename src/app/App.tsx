import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { DataExplorer } from './components/tabs/DataExplorer';
import { Decomposition } from './components/tabs/Decomposition';
import { FeatureEngineering } from './components/tabs/FeatureEngineering';
import { Models } from './components/tabs/Models';
import { Forecast } from './components/tabs/Forecast';
import { CompareMarts } from './components/tabs/CompareMarts';

export default function App() {
  const [activeTab, setActiveTab] = useState(0);

  const renderTab = () => {
    switch (activeTab) {
      case 0:
        return <DataExplorer />;
      case 1:
        return <Decomposition />;
      case 2:
        return <FeatureEngineering />;
      case 3:
        return <Models />;
      case 4:
        return <Forecast />;
      case 5:
        return <CompareMarts />;
      default:
        return <DataExplorer />;
    }
  };

  return (
    <div className="dark flex h-screen overflow-hidden" style={{
      background: 'var(--bg)',
      color: 'var(--text)',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 overflow-y-auto">
        {renderTab()}
      </div>
    </div>
  );
}