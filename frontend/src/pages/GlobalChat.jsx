import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Dock from '../components/Dock';
import { Search, Plus, Send, Paperclip, X, User as UserIcon } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const GlobalChat = () => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  
  // Data state
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  
  // Input state
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  
  // Search / filtering state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchingNew, setIsSearchingNew] = useState(false);
  const [suggestedUsers, setSuggestedUsers] = useState([]);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Initialize Socket
  useEffect(() => {
    const newSocket = io(API_BASE, { withCredentials: true });
    setSocket(newSocket);

    if (user?._id) {
      newSocket.emit('join_chat', user._id);
    }

    return () => newSocket.close();
  }, [user]);

  // Fetch all existing conversations
  const fetchConversations = async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConversations(res.data.data);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  const fetchSuggestedUsers = async () => {
    try {
      const res = await api.get('/chat/users/search?q=');
      setSuggestedUsers(res.data.data);
    } catch (err) {
      console.error('Failed to fetch suggested users:', err);
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchSuggestedUsers();
  }, []);

  // Fetch messages when conversation changes
  useEffect(() => {
    if (selectedConversation) {
      const fetchMessages = async () => {
        try {
          const res = await api.get(`/chat/messages/${selectedConversation._id}`);
          setMessages(res.data.data);
          messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
        } catch (err) {
          console.error('Failed to fetch messages:', err);
        }
      };
      fetchMessages();
      socket?.emit('join_conversation', selectedConversation._id);
    }
  }, [selectedConversation, socket]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleReceiveMsg = (message) => {
      if (selectedConversation && message.conversation === selectedConversation._id) {
        setMessages((prev) => [...prev, message]);
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    };

    socket.on('receive_message', handleReceiveMsg);
    socket.on('conversation_updated', fetchConversations);

    return () => {
      socket.off('receive_message', handleReceiveMsg);
      socket.off('conversation_updated', fetchConversations);
    };
  }, [socket, selectedConversation]);

  // Debounced Search for new users
  useEffect(() => {
    if (!isSearchingNew || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/chat/users/search?q=${searchQuery}`);
        setSearchResults(res.data.data);
      } catch (err) {
        console.error('Search failed', err);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, isSearchingNew]);

  const startConversation = async (targetUserId) => {
    try {
      const res = await api.post('/chat/conversations', { targetUserId });
      const newConv = res.data.data;
      setSearchQuery('');
      setIsSearchingNew(false);
      setSearchResults([]);
      await fetchConversations();
      setSelectedConversation(newConv);
    } catch (err) {
      console.error('Failed to start conversation', err);
      alert(err.response?.data?.message || 'Cannot start chat');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && files.length === 0) return;
    if (!selectedConversation) return;

    setSending(true);
    try {
      const formData = new FormData();
      if (text.trim()) formData.append('text', text.trim());
      files.forEach((f) => formData.append('files', f));

      await api.post(`/chat/messages/${selectedConversation._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setText('');
      setFiles([]);
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const getOtherUser = (conv) => {
    return conv.participants.find((p) => p._id !== user._id) || conv.participants[0];
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const filteredConversations = conversations.filter(conv => {
    if (isSearchingNew) return false;
    if (!searchQuery) return true;
    const other = getOtherUser(conv);
    return other.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="flex h-[calc(100vh-64px)] w-full overflow-hidden bg-slate-50 dark:bg-surface-950"
    >
      
      {/* Sidebar */}
      <div className="w-80 md:w-96 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-white/10 flex flex-col shrink-0 transition-colors">
        
        {/* Sidebar Header */}
        <div className="h-16 flex justify-between items-center px-4 shrink-0 border-b border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-bold overflow-hidden">
              {user?.profilePicture ? (
                <img src={`${API_BASE}${user.profilePicture}`} alt="My Profile" className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase()
              )}
            </div>
            <span className="font-bold text-lg text-slate-900 dark:text-white">Messages</span>
          </div>
          <div className="flex gap-2">
            <button 
              className={`p-2 rounded-full transition-colors ${isSearchingNew ? 'bg-primary-500/20 text-primary-600 dark:text-primary-400' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              onClick={() => {
                setIsSearchingNew(!isSearchingNew);
                setSearchQuery('');
              }}
              title="New Chat"
            >
              {isSearchingNew ? <X size={20} /> : <Plus size={20} />}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-white/5 shrink-0">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2 gap-3 transition-colors">
            <Search size={18} className="text-slate-400" />
            <input 
              type="text" 
              className="bg-transparent border-none text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none w-full"
              placeholder={isSearchingNew ? "Search directory for new chat..." : "Search or start new chat"}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Contact / Conversation List */}
        <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900/30 custom-scrollbar">
          {isSearchingNew ? (
            <>
              <div className="px-4 pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-primary-500">Global Directory</div>
              {searchResults.length === 0 && searchQuery && (
                <div className="p-6 text-center text-slate-500 text-sm">No users found.</div>
              )}
              {searchResults.length === 0 && !searchQuery && (
                <>
                  {suggestedUsers.map(u => (
                    <div key={u._id} className="flex items-center p-3 cursor-pointer hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors" onClick={() => startConversation(u._id)}>
                      <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center mr-4 shrink-0 overflow-hidden text-slate-500 dark:text-slate-400">
                        {u.profilePicture ? <img src={`${API_BASE}${u.profilePicture}`} alt={u.name} className="w-full h-full object-cover" /> : <UserIcon size={24} />}
                      </div>
                      <div className="flex-1 border-b border-slate-200 dark:border-white/5 pb-3 mt-3">
                        <div className="font-medium text-slate-900 dark:text-white">{u.name}</div>
                        <div className="text-xs text-slate-500 capitalize">{u.role}</div>
                      </div>
                    </div>
                  ))}
                </>
              )}
              {searchResults.map(u => (
                <div key={u._id} className="flex items-center p-3 cursor-pointer hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors" onClick={() => startConversation(u._id)}>
                  <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center mr-4 shrink-0 overflow-hidden text-slate-500 dark:text-slate-400">
                    {u.profilePicture ? <img src={`${API_BASE}${u.profilePicture}`} alt={u.name} className="w-full h-full object-cover" /> : <UserIcon size={24} />}
                  </div>
                  <div className="flex-1 border-b border-slate-200 dark:border-white/5 pb-3 mt-3">
                    <div className="font-medium text-slate-900 dark:text-white">{u.name}</div>
                    <div className="text-xs text-slate-500 capitalize">{u.role}</div>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              {filteredConversations.length === 0 && (
                <>
                  <div className="px-4 pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-primary-500">Suggested Contacts</div>
                  {suggestedUsers.map(u => (
                    <div key={u._id} className="flex items-center p-3 cursor-pointer hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors" onClick={() => startConversation(u._id)}>
                      <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center mr-4 shrink-0 overflow-hidden text-slate-500 dark:text-slate-400">
                        {u.profilePicture ? <img src={`${API_BASE}${u.profilePicture}`} alt={u.name} className="w-full h-full object-cover" /> : <UserIcon size={24} />}
                      </div>
                      <div className="flex-1 border-b border-slate-200 dark:border-white/5 pb-3 mt-3">
                        <div className="font-medium text-slate-900 dark:text-white">{u.name}</div>
                        <div className="text-xs text-slate-500 capitalize">{u.role}</div>
                      </div>
                    </div>
                  ))}
                  {suggestedUsers.length === 0 && (
                    <div className="p-6 text-center text-slate-500 text-sm">No contacts available.</div>
                  )}
                </>
              )}
              {filteredConversations.map((conv) => {
                const otherUser = getOtherUser(conv);
                const isSelected = selectedConversation?._id === conv._id;
                return (
                  <div 
                    key={conv._id} 
                    className={`flex items-center p-3 cursor-pointer transition-colors ${isSelected ? 'bg-slate-200 dark:bg-slate-800' : 'hover:bg-slate-100 dark:hover:bg-slate-800/50'}`}
                    onClick={() => setSelectedConversation(conv)}
                  >
                    <div className="w-12 h-12 rounded-full flex items-center justify-center mr-4 shrink-0 overflow-hidden bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 font-bold">
                      {otherUser.profilePicture ? (
                        <img src={`${API_BASE}${otherUser.profilePicture}`} alt={otherUser.name} className="w-full h-full object-cover" />
                      ) : (
                        otherUser.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden border-b border-slate-200 dark:border-white/5 pb-3 mt-3 last:border-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-slate-900 dark:text-white truncate">{otherUser.name}</span>
                        {conv.lastMessage && (
                          <span className="text-[10px] text-slate-500">{formatTime(conv.lastMessage.createdAt)}</span>
                        )}
                      </div>
                      <div className="text-sm text-slate-500 truncate">
                        {conv.lastMessage ? (
                          <>
                            {conv.lastMessage.sender?._id === user._id && <span className="font-semibold text-slate-700 dark:text-slate-400">You: </span>}
                            {conv.lastMessage.text || '📎 Attachment'}
                          </>
                        ) : (
                          <span className="italic text-slate-400">New Conversation</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white dark:bg-surface-950 relative">
        {/* Subtle background rays for chat area */}
        <div className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-[0.15] mix-blend-screen z-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
        </div>

        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="h-16 flex items-center px-6 border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shrink-0 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 font-bold">
                  {getOtherUser(selectedConversation).profilePicture ? (
                    <img src={`${API_BASE}${getOtherUser(selectedConversation).profilePicture}`} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    getOtherUser(selectedConversation).name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white leading-tight">{getOtherUser(selectedConversation).name}</div>
                  <div className="text-xs text-slate-500 capitalize">{getOtherUser(selectedConversation).role}</div>
                </div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col gap-3 custom-scrollbar relative z-10">
              {messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-500">
                  <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-xl text-sm">
                    This is the beginning of your chat history.
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isSent = msg.sender._id === user._id;
                  return (
                    <div key={msg._id} className={`flex w-full ${isSent ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] md:max-w-[60%] flex flex-col ${isSent ? 'items-end' : 'items-start'}`}>
                        <div className={`px-4 py-2.5 rounded-2xl shadow-sm ${
                          isSent 
                            ? 'bg-primary-500 text-white rounded-br-sm' 
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/5 text-slate-900 dark:text-white rounded-bl-sm'
                        }`}>
                          {msg.text && <div className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{msg.text}</div>}
                          
                          {msg.files?.length > 0 && (
                            <div className="flex flex-col gap-2 mt-2">
                              {msg.files.map((f, i) => (
                                <a key={i} href={`${API_BASE}${f.path}`} target="_blank" rel="noreferrer" 
                                  className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg transition-colors ${
                                    isSent 
                                      ? 'bg-primary-600/50 hover:bg-primary-600/70 text-white' 
                                      : 'bg-slate-100 dark:bg-slate-700/50 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  <Paperclip size={14} /> {f.originalName}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 px-1">
                          {formatTime(msg.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-t border-slate-200 dark:border-white/10 shrink-0 relative z-10">
              {files.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-3 py-1.5 rounded-lg text-xs">
                      <span className="text-slate-700 dark:text-slate-300 truncate max-w-[150px]">{f.name}</span>
                      <button type="button" onClick={() => removeFile(i)} className="text-slate-500 hover:text-red-500 transition-colors"><X size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
              
              <form className="flex items-center gap-2" onSubmit={handleSend}>
                <input 
                  type="file" 
                  multiple 
                  hidden 
                  ref={fileInputRef} 
                  onChange={(e) => {
                    setFiles((prev) => [...prev, ...Array.from(e.target.files)]);
                    e.target.value = '';
                  }} 
                />
                <button 
                  type="button" 
                  className="p-3 rounded-full text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors shrink-0"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach file"
                >
                  <Paperclip size={22} />
                </button>
                
                <div className="flex-1">
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message..."
                    disabled={sending}
                    className="w-full bg-slate-100 dark:bg-slate-800/50 border border-transparent dark:border-white/5 text-slate-900 dark:text-white rounded-full px-5 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all placeholder-slate-400 text-[15px]"
                  />
                </div>
                
                <button 
                  type="submit" 
                  className={`p-3 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    text.trim() || files.length > 0 
                      ? 'bg-primary-500 hover:bg-primary-600 text-white shadow-lg shadow-primary-500/25' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  }`}
                  disabled={sending || (!text.trim() && files.length === 0)}
                >
                  <Send size={20} className={text.trim() || files.length > 0 ? 'translate-x-[-1px]' : ''} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 relative z-10">
            <div className="w-24 h-24 bg-primary-500/10 dark:bg-primary-500/5 rounded-full flex items-center justify-center mb-6">
              <Send size={40} className="text-primary-500 opacity-80" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">MentorFlow Chat</h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-md">Select a contact from the left menu to start messaging.</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mt-6 bg-slate-100 dark:bg-slate-800/50 px-4 py-2 rounded-full">Fully end-to-end synchronized</p>
          </div>
        )}
      </div>
      
      {/* Show Dock */}
      <Dock activeTab="chat" />
    </motion.div>
  );
};

export default GlobalChat;
