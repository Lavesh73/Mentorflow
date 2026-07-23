import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { Users, CalendarDays, FileText, MessageCircle, Bell, User, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const Dock = ({ activeTab, setActiveTab }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isHovered, setIsHovered] = useState(false);
  const isChatPage = location.pathname === '/chat';

  // Mouse position for magnification effect
  const mouseX = useMotionValue(Infinity);
  const dummyMouseX = useMotionValue(99999);

  // Role-based dock items
  const getDockItems = () => {
    if (user?.role === 'admin') {
      return [
        { id: 'mentors', label: 'Mentors', icon: '👨‍🏫' },
        { id: 'students', label: 'All Students', icon: '👥' },
        { id: 'internships', label: 'Internships', icon: '📋' },
        { id: 'add-intern', label: 'Add Intern', icon: '➕' },
        { id: 'add-mentor', label: 'Add Mentor', icon: '👨‍🏫' },
        { id: 'analytics', label: 'Analytics', icon: '📈' },
        { id: 'chat', label: 'Chat', icon: '💬' },
        { id: 'notifications', label: 'Alerts', icon: '🔔' },
      ];
    }
    
    // Mentor/Student items
    const items = [
      { id: 'students', label: user?.role === 'mentor' ? 'Students' : 'Internship', icon: '👥' },
      { id: 'records', label: 'Daily Records', icon: '📅' },
      { id: 'assignments', label: 'Assignments', icon: '📝' },
      { id: 'chat', label: 'Chat', icon: '💬' },
    ];
    
    if (user?.role === 'mentor') {
      items.push({ id: 'ion-form', label: 'Generate ION', icon: '📄' });
    }
    
    items.push(
      { id: 'analytics', label: 'Analytics', icon: '📈' },
      { id: 'notices', label: 'Notices', icon: '🔔' }
    );
    
    return items;
  };

  const dockItems = getDockItems();

  const handleDockClick = (tabId) => {
    if (tabId === 'profile') {
      navigate('/profile');
    } else if (tabId === 'chat') {
      navigate('/chat');
    } else if (tabId === 'ion-form') {
      navigate('/ion-form');
    } else {
      const currentPath = window.location.pathname;
      if (currentPath.includes('/profile') || currentPath.includes('/chat') || currentPath.includes('/ion-form')) {
        navigate(`/${user.role}#${tabId}`);
      } else if (setActiveTab) {
        setActiveTab(tabId);
        window.history.replaceState(null, '', currentPath);
      }
    }
  };

  const renderDockItems = (isSideMode = false) => (
    <>
      {dockItems.map((item) => (
        <DockItem
          key={item.id}
          item={item}
          mouseX={mouseX}
          isActive={activeTab === item.id || (item.id === 'chat' && window.location.pathname === '/chat')}
          onClick={() => {
            handleDockClick(item.id);
            if (isSideMode) setIsHovered(false);
          }}
        />
      ))}

      {/* Separator */}
      <div className={isSideMode ? "w-[2px] h-10 bg-slate-900/10 dark:bg-white/10 rounded-full mx-1" : "w-[1px] h-8 bg-slate-900/20 dark:bg-white/20 mx-1 mb-2"} />

      {/* Profile / Logout Item */}
      {user?.role === 'admin' ? (
        <DockItem
          item={{ id: 'logout', label: 'Logout', icon: '🚪' }}
          mouseX={mouseX}
          isActive={false}
          onClick={() => {
            logout();
            if (isSideMode) setIsHovered(false);
          }}
        />
      ) : (
        <DockItem
          item={{ id: 'profile', label: 'Profile', icon: '👤' }}
          mouseX={mouseX}
          isActive={activeTab === 'profile'}
          onClick={() => {
            handleDockClick('profile');
            if (isSideMode) setIsHovered(false);
          }}
        />
      )}
    </>
  );

  const renderRadialItems = () => {
    const allItems = [...dockItems];
    if (user?.role === 'admin') {
      allItems.push({ id: 'logout', label: 'Logout', icon: '🚪' });
    } else {
      allItems.push({ id: 'profile', label: 'Profile', icon: '👤' });
    }

    const radius = 85; // Reduced radius, allowing slight overlap for a tighter grouping
    const startAngle = -Math.PI / 2.2; 
    const endAngle = Math.PI / 2.2;

    return allItems.map((item, index) => {
      const angle = startAngle + (index / (allItems.length - 1)) * (endAngle - startAngle);
      const x = -radius * Math.cos(angle);
      const y = radius * Math.sin(angle);

      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.2 }}
          animate={{ opacity: 1, x, y, scale: 1 }}
          exit={{ opacity: 0, x: 0, y: 0, scale: 0.2 }}
          transition={{ type: "spring", stiffness: 350, damping: 25, delay: index * 0.04 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
        >
          <DockItem
            item={item}
            mouseX={dummyMouseX}
            isRadial={true}
            isActive={activeTab === item.id || (item.id === 'chat' && window.location.pathname === '/chat')}
            onClick={() => {
              if (item.id === 'logout') logout();
              else handleDockClick(item.id);
              setIsHovered(false);
            }}
          />
        </motion.div>
      );
    });
  };

  if (!isChatPage) {
    return (
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
      >
        <div className="flex items-end gap-3 rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-100/60 dark:bg-slate-900/60 px-3 pb-2 pt-3 backdrop-blur-md shadow-2xl">
          {renderDockItems(false)}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 pointer-events-auto flex items-center justify-center w-14 h-14"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        mouseX.set(Infinity);
      }}
    >
      <AnimatePresence>
        {isHovered && (
          <motion.div
            key="radial-bg"
            initial={{ scale: 0.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.1, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full bg-slate-100/30 dark:bg-slate-900/30 backdrop-blur-md border border-white/10 shadow-xl pointer-events-auto z-0"
          />
        )}
        {isHovered && renderRadialItems()}
      </AnimatePresence>

      {/* Quick Assist Ball */}
      <motion.button
        className={`w-14 h-14 rounded-full backdrop-blur-xl flex items-center justify-center border shadow-2xl shrink-0 transition-all duration-300 ${
          isHovered 
            ? 'bg-primary-500 text-white border-primary-400 opacity-100 shadow-primary-500/50' 
            : 'bg-slate-900/50 dark:bg-white/20 text-white border-white/20 opacity-60 hover:opacity-100 hover:scale-105'
        }`}
        onClick={() => setIsHovered(!isHovered)}
        whileTap={{ scale: 0.9 }}
      >
        <motion.div animate={{ rotate: isHovered ? 135 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="w-6 h-6 flex items-center justify-center">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </motion.div>
      </motion.button>
    </div>
  );
};

const DockItem = ({ item, mouseX, isActive, onClick, isRadial = false }) => {
  const ref = React.useRef(null);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  // Calculate magnification based on distance from mouse
  const baseWidth = 64;
  const radialWidth = 52; // Reduced size for radial items without boxes
  const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, baseWidth * 1.3, baseWidth]);
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 150, damping: 12 });
  
  const scaleSync = useTransform(distance, [-150, 0, 150], [1, 1.3, 1]);
  const scale = useSpring(scaleSync, { mass: 0.1, stiffness: 150, damping: 12 });

  return (
    <motion.button
      ref={ref}
      style={{ width: isRadial ? radialWidth : width, height: isRadial ? radialWidth : width }}
      whileHover={isRadial ? { scale: 1.25 } : {}}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`group relative flex items-center justify-center transition-colors focus:outline-none ${
        isRadial 
          ? (isActive ? 'text-primary-600 drop-shadow-md' : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white drop-shadow-sm')
          : `rounded-xl border ${isActive ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/20' : 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/30'}`
      }`}
    >
      <motion.div style={{ scale: isRadial ? 1 : scale }} className="flex flex-col items-center justify-center gap-[2px]">
        <span className="text-xl leading-none">{item.icon}</span>
        <span className="text-[9px] font-semibold text-slate-700 dark:text-slate-300 leading-none whitespace-nowrap overflow-hidden text-ellipsis max-w-[60px] text-center">
          {item.label}
        </span>
      </motion.div>
      
      {/* Active dot indicator */}
      {isActive && (
        <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
      )}
    </motion.button>
  );
};

export default Dock;
