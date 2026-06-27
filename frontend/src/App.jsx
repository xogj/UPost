import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Listings from './pages/Listings.jsx';
import ListingDetail from './pages/ListingDetail.jsx';
import NewListing from './pages/NewListing.jsx';
import Calendar from './pages/Calendar.jsx';
import BrandSettings from './pages/BrandSettings.jsx';
import NotFound from './pages/NotFound.jsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.jsx';

// Routing for the whole app. Each dashboard page renders its own <AppShell>
// so it can set the page title / actions. Dashboard routes are gated behind
// <ProtectedRoute>; the public marketing/auth routes are not.
export default function App() {
  const protect = (el) => <ProtectedRoute>{el}</ProtectedRoute>;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={protect(<Dashboard />)} />
      <Route path="/listings" element={protect(<Listings />)} />
      <Route path="/listings/new" element={protect(<NewListing />)} />
      <Route path="/listings/:id" element={protect(<ListingDetail />)} />
      <Route path="/calendar" element={protect(<Calendar />)} />
      <Route path="/settings/brand" element={protect(<BrandSettings />)} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
