import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/LoadingSpinner';

/**
 * Home page — redirects to the appropriate dashboard based on role.
 */
const Home = () => {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;

  // Redirect based on role
  if (user?.role === 'mentor') {
    return <Navigate to="/mentor" replace />;
  }
  if (user?.role === 'student') {
    return <Navigate to="/student" replace />;
  }
  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  // Fallback for unknown roles
  return <Navigate to="/login" replace />;
};

export default Home;
