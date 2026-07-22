import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiMenu, HiX, HiLogout, HiUser, HiSearch, HiSparkles } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import api from '../services/api';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiResult, setGeminiResult] = useState('');
  const location = useLocation();

  const handleGeminiSearch = async (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setGeminiLoading(true);
      setGeminiResult('');
      try {
        const response = await api.post('/gemini/ask', { prompt: searchQuery });
        setGeminiResult(response.data.data);
      } catch (error) {
        console.error('Gemini error:', error);
        const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Sorry, I encountered an error processing your request.';
        setGeminiResult(errorMessage);
      } finally {
        setGeminiLoading(false);
      }
    }
  };

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 glass-strong">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shadow-lg shadow-primary-500/25">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <span className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-primary-400 transition-colors">
              MentorFlow
            </span>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden md:flex items-center gap-1">
            {isAuthenticated ? (
              <>
                {/* Gemini Search Bar */}
                <div className="relative flex items-center justify-end mr-4">
                  <motion.div
                    initial={false}
                    animate={{ 
                      width: isSearchExpanded ? 240 : 36,
                      backgroundColor: isSearchExpanded ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                    }}
                    className="flex items-center overflow-hidden rounded-full border border-transparent transition-colors duration-200"
                    style={{ borderColor: isSearchExpanded ? 'rgba(255,255,255,0.2)' : 'transparent' }}
                  >
                    <button 
                      onClick={() => setIsSearchExpanded(true)}
                      className="p-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white transition-colors cursor-pointer shrink-0"
                      title="Ask Gemini"
                    >
                      <HiSearch className="w-5 h-5" />
                    </button>
                    <motion.input
                      animate={{ opacity: isSearchExpanded ? 1 : 0 }}
                      placeholder="Ask Google Gemini..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={handleGeminiSearch}
                      onBlur={() => { if (!searchQuery && !geminiResult && !geminiLoading) setIsSearchExpanded(false); }}
                      className="bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none w-full pr-3 py-1"
                      style={{ pointerEvents: isSearchExpanded ? 'auto' : 'none' }}
                    />
                  </motion.div>

                  {/* Gemini Result Dropdown */}
                  <AnimatePresence>
                    {(geminiLoading || geminiResult) && isSearchExpanded && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute top-full right-0 mt-3 w-80 max-h-96 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 shadow-2xl shadow-slate-200/50 dark:shadow-black/50 p-4 border border-slate-900/10 dark:border-white/10 z-50"
                      >
                        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-900/10 dark:border-white/10">
                          <HiSparkles className="w-5 h-5 text-primary-400" />
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">Gemini AI</span>
                          {geminiLoading ? (
                            <span className="ml-auto w-4 h-4 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin"></span>
                          ) : (
                            <button
                              onClick={() => {
                                setGeminiResult('');
                                setIsSearchExpanded(false);
                              }}
                              className="ml-auto p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <HiX className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {geminiLoading ? 'Thinking...' : geminiResult}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                {/* Theme Toggle */}
                <div className="relative ml-2 flex items-center">
                  <ThemeToggle />
                </div>

                {/* Profile dropdown */}
                <div className="relative ml-3">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-semibold overflow-hidden">
                      {user?.profilePicture ? (
                        <img src={`${API_BASE}${user.profilePicture}`} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        user?.name?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="text-sm font-medium text-slate-900 dark:text-white leading-tight">{user?.name}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 capitalize">{user?.role}</p>
                    </div>
                  </button>

                  <AnimatePresence>
                    {profileDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-56 rounded-xl glass-strong shadow-2xl shadow-slate-200/40 dark:shadow-black/40 py-2 z-50"
                      >
                        <div className="px-4 py-3 border-b border-slate-900/10 dark:border-white/10">
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{user?.email}</p>
                        </div>
                        <div className="py-1">
                          <Link
                            to="/profile"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white hover:bg-slate-900/5 dark:hover:bg-white/5 transition-colors"
                          >
                            <HiUser className="w-4 h-4" />
                            Profile
                          </Link>
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger-500 hover:bg-danger-500/10 transition-colors cursor-pointer"
                          >
                            <HiLogout className="w-4 h-4" />
                            Logout
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <div className="relative mr-2 flex items-center">
                  <ThemeToggle />
                </div>
                <Link
                  to="/login"
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                    ${isActive('/login') ? 'bg-primary-500/15 text-primary-400' : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white hover:bg-slate-900/5 dark:hover:bg-white/5'}`}
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="ml-2 px-5 py-2 rounded-lg text-sm font-semibold gradient-primary text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:brightness-110 transition-all duration-200"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white hover:bg-slate-900/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <HiX className="w-6 h-6" /> : <HiMenu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-slate-900/10 dark:border-white/10 glass-strong overflow-hidden"
          >
            <div className="px-4 py-4 space-y-2">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-3 mb-3 rounded-xl bg-slate-100/5 dark:bg-slate-900/5 dark:bg-white/5">
                    <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-semibold overflow-hidden">
                      {user?.profilePicture ? (
                        <img src={`${API_BASE}${user.profilePicture}`} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        user?.name?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{user?.email}</p>
                    </div>
                  </div>
                  <div className="px-3 py-2">
                    <div className="flex items-center bg-slate-100/10 dark:bg-slate-900/10 dark:bg-white/10 rounded-lg px-3 py-2 border border-slate-900/10 dark:border-white/10">
                      <HiSearch className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Ask Google Gemini..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleGeminiSearch}
                        className="bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none w-full ml-2"
                      />
                    </div>
                    
                    <AnimatePresence>
                      {(geminiLoading || geminiResult) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2 p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-900/10 dark:border-white/10 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap shadow-lg">
                            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-900/10 dark:border-white/10">
                              <HiSparkles className="w-4 h-4 text-primary-400" />
                              <span className="font-semibold text-slate-900 dark:text-white">Gemini AI</span>
                              {geminiLoading ? (
                                <span className="ml-auto w-3 h-3 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin"></span>
                              ) : (
                                <button
                                  onClick={() => {
                                    setGeminiResult('');
                                    setSearchQuery('');
                                  }}
                                  className="ml-auto p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <HiX className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            {geminiLoading ? 'Thinking...' : geminiResult}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-danger-500 hover:bg-danger-500/10 transition-colors cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:text-white hover:bg-slate-900/5 dark:hover:bg-white/5 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm text-white gradient-primary text-center transition-colors"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Close dropdown when clicking outside */}
      {(profileDropdownOpen || (isSearchExpanded && geminiResult)) && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => {
            setProfileDropdownOpen(false);
            if (isSearchExpanded && geminiResult) {
              setGeminiResult('');
              setIsSearchExpanded(false);
            }
          }}
        />
      )}
    </nav>
  );
};

export default Navbar;
