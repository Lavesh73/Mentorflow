import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCircle2, UserCircle, FileText, MessageCircle, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import ApplicationModal from './ApplicationModal';
import { safeDate } from '../utils/date';

const NotificationsTab = ({ _unreadCount, setUnreadCount }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplicationId, setSelectedApplicationId] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data);
      if (setUnreadCount) {
        setUnreadCount(res.data.data.filter(n => !n.isRead).length);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, isRead: true } : n))
      );
      if (setUnreadCount) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      if (setUnreadCount) setUnreadCount(0);
      toast.success('All marked as read');
    } catch (err) {
      console.error(err);
    }
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'profile_update': return <UserCircle className="w-5 h-5 text-blue-400" />;
      case 'assignment': return <FileText className="w-5 h-5 text-green-400" />;
      case 'chat': return <MessageCircle className="w-5 h-5 text-purple-400" />;
      case 'student_application': return <FileText className="w-5 h-5 text-amber-400" />;
      default: return <Info className="w-5 h-5 text-slate-600 dark:text-slate-400" />;
    }
  };

  const getTimeAgo = (dateString) => {
    const date = safeDate(dateString);
    if (!date) return 'N/A';
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // seconds
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  if (loading) {
    return <div className="text-center py-10 text-slate-600 dark:text-slate-400">Loading notifications...</div>;
  }

  return (
    <div className="glass-card p-6 max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Bell className="w-6 h-6 text-primary-400" />
          Notifications
        </h2>
        {notifications.some(n => !n.isRead) && (
          <button className="btn btn-secondary btn-sm" onClick={handleMarkAllAsRead}>
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state py-12">
          <div style={{ fontSize: '48px' }}>📭</div>
          <p>You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {notifications?.map((notif) => (
              <motion.div
                key={notif._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={() => {
                  if (notif.type === 'student_application') {
                    setSelectedApplicationId(notif.referenceId);
                    if (!notif.isRead) handleMarkAsRead(notif._id);
                  }
                }}
                className={`p-4 rounded-xl border flex gap-4 transition-colors ${notif.type === 'student_application' ? 'cursor-pointer hover:bg-white dark:bg-slate-800' : ''} ${
                  notif.isRead 
                    ? 'bg-slate-100/40 dark:bg-slate-900/40 border-slate-900/5 dark:border-white/5 opacity-70' 
                    : 'bg-slate-900/80 dark:bg-white/80 dark:bg-slate-800/80 border-primary-500/30 shadow-[0_4px_20px_-5px_rgba(59,130,246,0.2)]'
                }`}
              >
                <div className="mt-1 flex-shrink-0">
                  {getIconForType(notif.type)}
                </div>
                
                <div className="flex-1">
                  <p className={`text-sm ${notif.isRead ? 'text-slate-700 dark:text-slate-300' : 'text-white font-medium'}`}>
                    {notif.message}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {getTimeAgo(notif.createdAt)}
                  </p>
                </div>

                {!notif.isRead && (
                  <button 
                    className="flex-shrink-0 text-slate-600 dark:text-slate-400 hover:text-green-400 transition-colors"
                    onClick={() => handleMarkAsRead(notif._id)}
                    title="Mark as read"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      
      {selectedApplicationId && (
        <ApplicationModal 
          applicationId={selectedApplicationId} 
          onClose={() => setSelectedApplicationId(null)}
          onActionComplete={() => {
            // Option to remove the notification or mark it differently
            // We can just fetch notifications again
            fetchNotifications();
          }}
        />
      )}
    </div>
  );
};

export default NotificationsTab;
