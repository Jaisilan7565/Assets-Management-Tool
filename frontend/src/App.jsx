import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import store from './store';
import { ToastProvider } from './context/ToastContext';

// Import components
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Import pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AssetDirectory from './pages/AssetDirectory';
import AssetDetail from './pages/AssetDetail';
import Leases from './pages/Leases';
import Clients from './pages/Clients';
import ClientDetail from './pages/ClientDetail';
import Maintenance from './pages/Maintenance';

// Create a client for TanStack Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <Router>
            <Routes>
              {/* Public route */}
              <Route path="/login" element={<Login />} />

            {/* Protected routes wrapped in layouts */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/assets" element={<AssetDirectory />} />
                <Route path="/assets/:id" element={<AssetDetail />} />
                <Route path="/leases" element={<Leases />} />
                <Route path="/clients" element={<Clients />} />
                <Route path="/clients/:id" element={<ClientDetail />} />
                <Route path="/maintenance" element={<Maintenance />} />
              </Route>
            </Route>

            {/* Fallback redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
        </ToastProvider>
      </QueryClientProvider>
    </Provider>
  );
}

export default App;
