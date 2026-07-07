import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

/**
 * AuthProvider — wraps the app and provides authentication state.
 *
 * Exposes: user, token, loading, login(), signup(), logout(), isAuthenticated
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Load persisted auth state on mount.
   * Verifies the token by fetching the user profile.
   */
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('mentorflow_token');
      const savedUser = localStorage.getItem('mentorflow_user');

      if (savedToken && savedUser) {
        setToken(savedToken);
        try {
          // Verify token is still valid by fetching profile
          const response = await api.get('/auth/profile', {
            headers: { Authorization: `Bearer ${savedToken}` },
          });
          const userData = response.data.data.user;
          setUser(userData);
          localStorage.setItem('mentorflow_user', JSON.stringify(userData));
        } catch {
          // Token is invalid — clear everything
          localStorage.removeItem('mentorflow_token');
          localStorage.removeItem('mentorflow_user');
          setToken(null);
          setUser(null);
        }
      }

      setLoading(false);
    };

    initAuth();
  }, []);

  /**
   * Register a new user.
   */
  const signup = useCallback(async (name, email, password, role = 'student', adminKey = '') => {
    const payload = { name, email, password, role };
    if (role === 'admin' && adminKey) {
      payload.adminKey = adminKey;
    }
    const response = await api.post('/auth/register', payload);
    const { user: userData, token: newToken } = response.data.data;

    // Persist state
    setUser(userData);
    setToken(newToken);
    localStorage.setItem('mentorflow_token', newToken);
    localStorage.setItem('mentorflow_user', JSON.stringify(userData));

    return response.data;
  }, []);

  /**
   * Login an existing user.
   */
  const login = useCallback(async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { user: userData, token: newToken } = response.data.data;

    // Persist state
    setUser(userData);
    setToken(newToken);
    localStorage.setItem('mentorflow_token', newToken);
    localStorage.setItem('mentorflow_user', JSON.stringify(userData));

    return response.data;
  }, []);

  /**
   * Logout — clear all auth state.
   */
  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('mentorflow_token');
    localStorage.removeItem('mentorflow_user');
  }, []);

  /**
   * Login with Google access token.
   */
  const loginWithGoogle = useCallback(async (access_token) => {
    const response = await api.post('/auth/google', { access_token });
    const { user: userData, token: newToken } = response.data.data;

    // Persist state
    setUser(userData);
    setToken(newToken);
    localStorage.setItem('mentorflow_token', newToken);
    localStorage.setItem('mentorflow_user', JSON.stringify(userData));

    return response.data;
  }, []);

  const value = {
    user,
    token,
    loading,
    login,
    loginWithGoogle,
    signup,
    logout,
    isAuthenticated: !!user && !!token,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Custom hook to consume auth context.
 * Throws if used outside of AuthProvider.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
