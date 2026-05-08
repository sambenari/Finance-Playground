import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import LoginScreen from './components/LoginScreen';
import Dashboard from './components/Dashboard';
import Expenses from './components/Expenses';
import Savings from './components/Savings';
import Investments from './components/Investments';
import Pension from './components/Pension';
import Income from './components/Income';
import RetirementSimulator from './components/RetirementSimulator';
import SettingsPage from './components/Settings';

function PageRouter() {
  const { activePage, loading } = useApp();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Loading your financial data...</div>
      </div>
    );
  }

  switch (activePage) {
    case 'dashboard': return <Dashboard />;
    case 'expenses': return <Expenses />;
    case 'savings': return <Savings />;
    case 'investments': return <Investments />;
    case 'pension': return <Pension />;
    case 'income': return <Income />;
    case 'retirement': return <RetirementSimulator />;
    case 'settings': return <SettingsPage />;
    default: return <Dashboard />;
  }
}

function AuthenticatedApp() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#1a2332' }}>
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <AppProvider>
      <Layout>
        <PageRouter />
      </Layout>
    </AppProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  );
}

export default App;
