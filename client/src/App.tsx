import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import Dashboard from './pages/Dashboard';
import Schedules from './pages/Schedules';
import Voters from './pages/Voters';
import Budget from './pages/Budget';
import Volunteers from './pages/Volunteers';
import Pledges from './pages/Pledges';
import Polls from './pages/Polls';
import AIAssistant from './pages/AIAssistant';
import Campaigns from './pages/Campaigns';
import Strategy from './pages/Strategy';
import Organization from './pages/Organization';
import Contents from './pages/Contents';
import Compliance from './pages/Compliance';
import { CampaignProvider } from './context/CampaignContext';

function App() {
  return (
    <CampaignProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
          <Route path="campaigns" element={<ErrorBoundary><Campaigns /></ErrorBoundary>} />
          <Route path="schedules" element={<ErrorBoundary><Schedules /></ErrorBoundary>} />
          <Route path="strategy" element={<ErrorBoundary><Strategy /></ErrorBoundary>} />
          <Route path="organization" element={<ErrorBoundary><Organization /></ErrorBoundary>} />
          <Route path="voters" element={<ErrorBoundary><Voters /></ErrorBoundary>} />
          <Route path="budget" element={<ErrorBoundary><Budget /></ErrorBoundary>} />
          <Route path="volunteers" element={<ErrorBoundary><Volunteers /></ErrorBoundary>} />
          <Route path="pledges" element={<ErrorBoundary><Pledges /></ErrorBoundary>} />
          <Route path="polls" element={<ErrorBoundary><Polls /></ErrorBoundary>} />
          <Route path="contents" element={<ErrorBoundary><Contents /></ErrorBoundary>} />
          <Route path="compliance" element={<ErrorBoundary><Compliance /></ErrorBoundary>} />
          <Route path="ai" element={<ErrorBoundary><AIAssistant /></ErrorBoundary>} />
        </Route>
      </Routes>
    </CampaignProvider>
  );
}

export default App;

