import { useAuth } from './contexts/AuthContext';
import LandingPage from './components/LandingPage';
import UserDashboard from './components/UserDashboard';
import DriverDashboard from './components/DriverDashboard';

function App() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <LandingPage onGetStarted={() => {}} />;
  }

  if (profile.role === 'driver') {
    return <DriverDashboard />;
  }

  return <UserDashboard />;
}

export default App;
