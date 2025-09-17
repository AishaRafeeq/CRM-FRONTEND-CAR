import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Home from './pages/Home';
import Sidebar from './components/Sidebar';
import CarList from './components/manage-cars/CarList';
import BrokerList from './components/manage-brokers/BrokerList';
import CarGridForViewing from './components/viewings/CarGridForViewing';
import ViewingList from './components/viewings/scheduledViews';
import SalesList from './components/sales/SalesList';
import SoldList from './components/sold/SoldList';
import HistoryList from './components/analytics/HistoryList';
import Dashboard from './components/analytics/Dashboard';
import AgreementList from './components/agreements/AgreementList';
import ClientRequestsList from './components/client/ClientRequestsList';
import FollowUps from './components/client/followup';
import { getToken, removeToken } from './auth';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import OnDemandCars from './components/manage-cars/Ondemand';
import ScheduledViews from './components/on-demand-management/scheduleviews';
import PositiveLeads from './components/on-demand-management/positivelead';
import Enquiries from './components/on-demand-management/onEnquiries';
import Transactions from './components/on-demand-management/onTransaction';

export default function App() {
  const [token, setToken] = useState(getToken());
  const [username, setUsername] = useState('');

  useEffect(() => {
    if (token) {
      try { const payload = JSON.parse(atob(token.split('.')[1])); setUsername(payload.username); } catch { setUsername(''); }
    }
  }, [token]);

  const handleLogout = () => { removeToken(); setToken(null); setUsername(''); };

  if (!token) { return <Login onLogin={setToken} />; }

  return (
    <Router>
      <Sidebar token={token} onLogout={handleLogout} />
      <div style={{ minHeight: '100vh', paddingLeft: 220, background: '#F6F8FC' }}>
        <main style={{ padding: '24px' }}>
          <Routes>
            <Route path="/admin/analytics" element={<Dashboard token={token} onLogout={handleLogout} />} />
            <Route path="/admin/scheduled" element={<ViewingList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/sales" element={<SalesList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/sold" element={<SoldList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/history" element={<HistoryList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/agreement" element={<AgreementList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/client" element={<ClientRequestsList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/cars" element={<CarList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/brokers" element={<BrokerList token={token} onLogout={handleLogout} />} />
            <Route path="/admin/views" element={<CarGridForViewing token={token} onLogout={handleLogout} />} />
            <Route path="/admin/followup" element={<FollowUps token={token} onLogout={handleLogout} />} />
            <Route path="/admin/ondemand" element={<OnDemandCars token={token} onLogout={handleLogout} />} />
            {/* <Route path="/admin/leads" element={<PositiveLeads token={token} onLogout={handleLogout} />} /> */}
            <Route path="/admin/ondemandviews" element={<ScheduledViews token={token} onLogout={handleLogout} />} />
            <Route path="/admin/transactiondemand" element={<Transactions token={token} onLogout={handleLogout} />} />
            <Route path="/admin/ondemandenquiries" element={<Enquiries token={token} onLogout={handleLogout} />} />
            <Route path="*" element={<Navigate to="/admin/analytics" />} />
            
          </Routes>
        </main>
      </div>
      <ToastContainer position="top-right" autoClose={3000} />
    </Router>
  );
}
