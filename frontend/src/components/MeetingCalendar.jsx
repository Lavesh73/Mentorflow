import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, Clock, Link as LinkIcon, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { safeDate } from '../utils/date';
import { createPortal } from 'react-dom';

const MeetingCalendar = ({ internshipId, isMentor }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [meetings, setMeetings] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [time, setTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [meetingLink, setMeetingLink] = useState('');

  const fetchMeetings = async () => {
    if (!internshipId) return;
    try {
      const res = await api.get(`/meetings/internship/${internshipId}`);
      setMeetings(res.data.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load schedule');
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, [internshipId]);

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  const getMeetingsForDay = (date) => {
    return meetings?.filter((m) => { const sd = safeDate(m.date); return sd && isSameDay(sd, date); });
  };

  const handleDayClick = (date) => {
    setSelectedDate(date);
    if (isMentor) {
      setShowModal(true);
    }
  };

  const handleScheduleMeeting = async (e) => {
    e.preventDefault();
    try {
      const [hours, minutes] = time.split(':');
      const meetingDate = new Date(selectedDate);
      meetingDate.setHours(parseInt(hours), parseInt(minutes));

      const payload = {
        internship: internshipId,
        title,
        description,
        date: meetingDate.toISOString(),
        durationMinutes,
        meetingLink,
      };

      await api.post('/meetings', payload);
      toast.success('Meeting scheduled!');
      setShowModal(false);
      fetchMeetings();
      // Reset form
      setTitle('');
      setDescription('');
      setMeetingLink('');
      setTime('10:00');
    } catch (err) {
      console.error(err);
      toast.error('Failed to schedule meeting');
    }
  };

  const handleDeleteMeeting = async (e, id) => {
    e.stopPropagation();
    if (!confirm('Cancel this meeting?')) return;
    try {
      await api.delete(`/meetings/${id}`);
      toast.success('Meeting cancelled');
      fetchMeetings();
    } catch (err) {
      console.error(err);
      toast.error('Failed to cancel meeting');
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Calendar View */}
      <div className="flex-1 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2 text-slate-800 dark:text-white">
            <CalendarIcon className="text-primary-500 w-6 h-6" />
            {format(currentDate, 'MMMM yyyy')}
          </h3>
          <div className="flex gap-2">
            <button
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg text-sm font-semibold transition-colors"
              onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}
            >
              Prev
            </button>
            <button
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg text-sm font-semibold transition-colors"
              onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}
            >
              Next
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-xs font-semibold text-slate-500 uppercase">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: startOfMonth(currentDate).getDay() }).map((_, i) => (
            <div key={`empty-${i}`} className="p-2" />
          ))}

          {daysInMonth.map((date, i) => {
            const dayMeetings = getMeetingsForDay(date);
            const today = isToday(date);
            const isSelected = isSameDay(date, selectedDate);

            return (
              <div
                key={i}
                onClick={() => handleDayClick(date)}
                className={`aspect-square flex flex-col p-1 rounded-xl relative border cursor-pointer transition-all ${
                  isSelected ? 'ring-2 ring-primary-500 border-transparent' : 'border-slate-200 dark:border-white/10 hover:border-primary-300'
                } ${today ? 'bg-primary-50 dark:bg-primary-900/20' : 'bg-transparent'}`}
              >
                <span className={`text-sm font-medium ml-1 ${today ? 'text-primary-600 font-bold' : 'text-slate-700 dark:text-slate-300'}`}>
                  {format(date, 'd')}
                </span>
                
                <div className="flex-1 flex flex-col gap-1 mt-1 overflow-hidden">
                  {dayMeetings?.slice(0, 2).map((m, idx) => (
                    <div key={idx} className="bg-primary-500 text-white text-[9px] px-1.5 py-0.5 rounded truncate font-medium">
                      {format(safeDate(m.date) || new Date(), 'HH:mm')} {m.title}
                    </div>
                  ))}
                  {dayMeetings.length > 2 && (
                    <div className="text-[10px] text-slate-500 text-center">+{dayMeetings.length - 2} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule Panel */}
      <div className="w-full md:w-80 flex flex-col gap-4">
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-white/10 p-5 shadow-sm flex-1 max-h-[500px] overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-center mb-4 sticky top-0 bg-white dark:bg-slate-800 pb-2 z-10 border-b border-slate-100 dark:border-white/5">
            <h4 className="font-bold text-lg text-slate-800 dark:text-white">
              {format(selectedDate, 'MMM d, yyyy')}
            </h4>
            {isMentor && (
              <button 
                onClick={() => setShowModal(true)}
                className="w-8 h-8 flex items-center justify-center bg-primary-100 hover:bg-primary-200 text-primary-600 rounded-full transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
          
          {getMeetingsForDay(selectedDate).length === 0 ? (
            <div className="text-center text-slate-500 mt-10 italic text-sm">
              No meetings scheduled.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {getMeetingsForDay(selectedDate)?.map((m) => (
                <div key={m._id} className="bg-slate-50 dark:bg-slate-700/30 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="flex justify-between items-start mb-1">
                    <h5 className="font-semibold text-slate-800 dark:text-white text-sm">{m.title}</h5>
                    {isMentor && (
                      <button onClick={(e) => handleDeleteMeeting(e, m._id)} className="text-red-400 hover:text-red-500">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                    <Clock className="w-3 h-3" />
                    <span>{format(safeDate(m.date) || new Date(), 'h:mm a')} • {m.durationMinutes} min</span>
                  </div>
                  {m.description && <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{m.description}</p>}
                  {m.meetingLink && (
                    <a href={m.meetingLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium">
                      <LinkIcon className="w-3 h-3" /> Join Meeting
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Schedule Modal */}
      {createPortal(
        <AnimatePresence>
          {showModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl p-6 border border-slate-200 dark:border-white/10"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold">Schedule for {format(selectedDate, 'MMM d')}</h3>
                  <button className="text-slate-500 hover:text-slate-700" onClick={() => setShowModal(false)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleScheduleMeeting} className="flex flex-col gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1">Title</label>
                    <input required type="text" className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekly Review" />
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-semibold mb-1">Time</label>
                      <input required type="time" className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent" value={time} onChange={(e) => setTime(e.target.value)} />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-semibold mb-1">Duration (min)</label>
                      <input required type="number" min="15" step="15" className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent" value={durationMinutes} onChange={(e) => setDurationMinutes(parseInt(e.target.value))} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-1">Meeting Link (Optional)</label>
                    <input type="url" className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent" value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="https://zoom.us/..." />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-1">Description (Optional)</label>
                    <textarea className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent resize-none h-20" value={description} onChange={(e) => setDescription(e.target.value)}></textarea>
                  </div>

                  <div className="flex gap-3 mt-2">
                    <button type="button" className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors" onClick={() => setShowModal(false)}>Cancel</button>
                    <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/30 transition-all">Schedule</button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export default MeetingCalendar;
