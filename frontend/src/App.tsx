import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layouts/Layout';
import Login from './pages/Login';
import Overview from './pages/Overview';
import Transactions from './pages/Transactions';
import TransactionDetailView from './pages/TransactionDetail';
import AIInvestigator from './pages/AIInvestigator';
import Simulator from './pages/Simulator';
import ModelPerformance from './pages/ModelPerformance';
import Analytics from './pages/Analytics';
import Policies from './pages/Policies';
import Developer from './pages/Developer';
import SecurityLists from './pages/Blacklist';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="transactions/:transactionId" element={<TransactionDetailView />} />
          <Route path="investigator" element={<AIInvestigator />} />
          <Route path="policies" element={<Policies />} />
          <Route path="security-lists" element={<SecurityLists />} />
          <Route path="developer" element={<Developer />} />
          <Route path="simulator" element={<Simulator />} />
          <Route path="model-performance" element={<ModelPerformance />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>

        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
