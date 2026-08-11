import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Dock from '../components/Dock';
import { formatDate } from '../utils/date';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Profile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    currentPassword: '',
    newPassword: '',
  });
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const isOwnProfile = !id || id === user?._id;

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isOwnProfile) {
        setProfileUser(user);
      } else {
        const res = await api.get(`/auth/user/${id}`);
        setProfileUser(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch user');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id, isOwnProfile, user]);

  useEffect(() => {
    fetchProfile();
  }, [id, fetchProfile]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isOwnProfile) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('profilePicture', file);

      const res = await api.put('/auth/profile/picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setProfileUser(prev => ({
        ...prev,
        profilePicture: res.data.data.profilePicture
      }));
      toast.success('Profile picture updated successfully!');
      
      // Minor delay before reloading to allow toast to show
      setTimeout(() => {
        window.location.reload();
      }, 1000);
      
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload image');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleEditProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', editForm);
      toast.success('Profile updated successfully!');
      setShowEditModal(false);
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error || !profileUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] p-8">
        <div className="glass-card p-8 text-center max-w-md w-full">
          <div className="text-4xl mb-4">😕</div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Profile Not Found</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">{error || "The requested user profile doesn't exist."}</p>
          <button className="btn btn-primary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const joinDate = formatDate(profileUser.createdAt, {
    month: 'long',
    year: 'numeric'
  });

  const getInitial = (name) => name ? name.charAt(0).toUpperCase() : '?';

  return (
    <div className="dashboard pb-32">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto">
        <div className="glass-card overflow-hidden">
          {/* Banner */}
          <div className="h-32 w-full gradient-primary opacity-80" />

          <div className="px-8 pb-8">
            {/* Avatar pulled up into banner */}
            <div className="-mt-16 relative z-10">
              <div className="group inline-block relative">
                <div 
                className={`w-32 h-32 rounded-full border-4 border-[#0f172a] gradient-primary flex items-center justify-center text-5xl font-bold text-white shadow-xl shadow-black/50 overflow-hidden relative ${isOwnProfile ? 'cursor-pointer' : ''}`}
                onClick={() => isOwnProfile && fileInputRef.current?.click()}
              >
                {profileUser.profilePicture ? (
                  <img 
                    src={`${API_BASE}${profileUser.profilePicture}`} 
                    alt={profileUser.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getInitial(profileUser.name)
                )}
                
                {/* Upload Overlay */}
                {isOwnProfile && (
                  <div className={`absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ${uploading ? 'opacity-100' : ''}`}>
                    <Upload className="w-8 h-8 text-white" />
                    <span className="text-xs mt-1 font-medium">{uploading ? 'Uploading...' : 'Upload'}</span>
                  </div>
                )}
                </div>
                {/* Hidden file input */}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleImageUpload} 
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between relative z-10 gap-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{profileUser.name}</h1>
                <p className="text-primary-400 mt-1">{profileUser.email}</p>
                <div className="flex gap-2 mt-3">
                  <span className="px-3 py-1 bg-slate-900/80 dark:bg-white/80 dark:bg-slate-800/80 rounded-full text-xs font-medium border border-slate-900/5 dark:border-white/5 capitalize">
                    {profileUser.role}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${
                    profileUser.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                    'bg-amber-500/20 text-amber-400 border-amber-500/30'
                  }`}>
                    {profileUser.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-10 border-t border-slate-900/10 dark:border-white/10 pt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">About</h3>
                <div className="space-y-4">
                  <div>
                    <span className="text-sm text-slate-600 dark:text-slate-400 block mb-1">Status</span>
                    <p className="text-slate-900 dark:text-white capitalize">{profileUser.status}</p>
                  </div>
                  <div>
                    <span className="text-sm text-slate-600 dark:text-slate-400 block mb-1">Joined</span>
                    <p className="text-slate-900 dark:text-white">{joinDate}</p>
                  </div>
                </div>
              </div>

              <div>
                {isOwnProfile && (
                  <div className="bg-slate-900/5 dark:bg-white/5 rounded-xl p-5 border border-slate-900/10 dark:border-white/10">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Account Settings</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                      Manage your personal information and preferences.
                    </p>
                    <button 
                      className="btn btn-secondary w-full" 
                      onClick={() => {
                        setEditForm({ name: user.name, email: user.email, currentPassword: '', newPassword: '' });
                        setShowEditModal(true);
                      }}
                    >
                      ✏️ Edit Profile
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ===== EDIT PROFILE MODAL ===== */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="modal-content max-w-md w-full" 
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Edit Profile</h2>
              <button className="text-slate-600 dark:text-slate-400 hover:text-white" onClick={() => setShowEditModal(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleEditProfile}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                  <input 
                    className="input w-full" 
                    value={editForm.name} 
                    onChange={e => setEditForm({...editForm, name: e.target.value})} 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input 
                    type="email" 
                    className="input w-full" 
                    value={editForm.email} 
                    onChange={e => setEditForm({...editForm, email: e.target.value})} 
                    required 
                  />
                </div>
                <hr className="border-slate-900/10 dark:border-white/10 my-4" />
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">Leave passwords blank if you don't want to change them.</p>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Current Password</label>
                  <input 
                    type="password" 
                    className="input w-full" 
                    value={editForm.currentPassword} 
                    onChange={e => setEditForm({...editForm, currentPassword: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">New Password</label>
                  <input 
                    type="password" 
                    className="input w-full" 
                    value={editForm.newPassword} 
                    onChange={e => setEditForm({...editForm, newPassword: e.target.value})} 
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Keep Dock visible on Profile page */}
      <Dock activeTab="profile" setActiveTab={null} />
    </div>
  );
};

export default Profile;
