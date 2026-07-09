import React from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Users, CalendarDays, FileText, MessageCircle, Bell, User, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Dock = ({ activeTab, setActiveTab }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Mouse position for magnification effect
  const mouseX = useMotionValue(Infinity);

  // Role-based dock items
  const getDockItems = () => {
    if (user?.role === 'admin') {
      return [
        { id: 'mentors', label: 'Mentors', icon: Users },
        { id: 'students', label: 'Students', icon: Users },
        { id: 'internships', label: 'Internships', icon: FileText },
        { id: 'analytics', label: 'Analytics', icon: BarChart2 },
        { id: 'chat', label: 'Chat', icon: MessageCircle },
        { id: 'notifications', label: 'Alerts', icon: Bell },
      ];
    }
    
    // Mentor/Student items
    return [
      { id: 'students', label: user?.role === 'mentor' ? 'Students' : 'Internship', icon: Users },
      { id: 'records', label: 'Daily Records', icon: CalendarDays },
      { id: 'assignments', label: 'Assignments', icon: FileText },
      { id: 'chat', label: 'Chat', icon: MessageCircle },
      { id: 'analytics', label: 'Analytics', icon: BarChart2 },
      { id: 'notices', label: 'Notices', icon: Bell },
    ];
  };

  const dockItems = getDockItems();

  const handleDockClick = (tabId) => {
    if (tabId === 'profile') {
      navigate('/profile');
    } else if (tabId === 'chat') {
      navigate('/chat');
    } else {
      const currentPath = window.location.pathname;
      if (currentPath.includes('/profile') || currentPath.includes('/chat')) {
        navigate(`/${user.role}#${tabId}`);
      } else if (setActiveTab) {
        setActiveTab(tabId);
        window.history.replaceState(null, '', currentPath);
      }
    }
  };

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
    >
      <div className="flex items-end gap-3 rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-100/60 dark:bg-slate-900/60 px-3 pb-2 pt-3 backdrop-blur-md shadow-2xl">
        {dockItems.map((item) => (
          <DockItem
            key={item.id}
            item={item}
            mouseX={mouseX}
            isActive={activeTab === item.id || (item.id === 'chat' && window.location.pathname === '/chat')}
            onClick={() => handleDockClick(item.id)}
          />
        ))}

        {/* Separator */}
        <div className="w-[1px] h-6 bg-slate-900/20 dark:bg-white/20 mx-1 mb-2" />

        {/* Profile Item (redirects to /profile) */}
        <DockItem
          item={{ id: 'profile', label: 'Profile', icon: User }}
          mouseX={mouseX}
          isActive={activeTab === 'profile'}
          onClick={() => handleDockClick('profile')}
        />
      </div>
    </div>
  );
};

const DockItem = ({ item, mouseX, isActive, onClick }) => {
  const ref = React.useRef(null);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  // Calculate magnification based on distance from mouse
  const widthSync = useTransform(distance, [-150, 0, 150], [40, 64, 40]);
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 150, damping: 12 });

  const Icon = item.icon;

  return (
    <motion.button
      ref={ref}
      style={{ width, height: width }}
      onClick={onClick}
      className={`group relative flex items-center justify-center rounded-xl border transition-colors focus:outline-none ${
        isActive 
          ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/20' 
          : 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/30'
      }`}
    >
      <Icon className={`w-[55%] h-[55%] ${isActive ? 'text-primary-400' : 'text-slate-700 dark:text-slate-300'}`} strokeWidth={2.2} />
      
      {/* Tooltip */}
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-slate-900/10 dark:border-white/10 shadow-lg pointer-events-none">
        {item.label}
        {/* Tooltip triangle */}
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 dark:bg-white border-b border-r border-slate-900/10 dark:border-white/10 transform rotate-45" />
      </div>
      
      {/* Active dot indicator */}
      {isActive && (
        <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
      )}
    </motion.button>
  );
};

export default Dock;
