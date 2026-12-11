import { useState } from 'react';
import Navbar from './components/Navbar';
import StatsBar from './components/StatsBar';
import StatusBadge from './components/StatusBadge';

export default function App() {
  const [activeTab, setActiveTab] = useState('services');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRegisterService={() => {}}
        openIncidentsCount={0}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <StatsBar
          summary={{ total: 0, healthy: 0, degraded: 0, down: 0, unknown: 0 }}
          openIncidentsCount={0}
        />

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                {activeTab === 'services' ? 'Services Dashboard' : 'Incidents'}
              </h1>
              <p className="text-sm text-slate-500">
                Frontend foundation ready. Connect service registry and incident views here.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="Healthy" />
              <StatusBadge status="Degraded" />
              <StatusBadge status="Down" />
              <StatusBadge status="Unknown" />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
