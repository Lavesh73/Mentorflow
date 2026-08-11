import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { formatDate } from '../utils/date';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const KanbanBoard = ({ assignments, onAssignmentUpdate, isMentor, onSelectAssignment }) => {
  const [boardData, setBoardData] = useState({
    pending: [],
    'in-progress': [],
    submitted: [],
    reviewed: [],
  });

  useEffect(() => {
    const newBoard = {
      pending: [],
      'in-progress': [],
      submitted: [],
      reviewed: [],
    };
    assignments.forEach((a) => {
      if (newBoard[a.status]) {
        newBoard[a.status].push(a);
      } else {
        newBoard.pending.push(a);
      }
    });
    setBoardData(newBoard);
  }, [assignments]);

  const handleDragStart = (e, assignmentId, sourceCol) => {
    e.dataTransfer.setData('assignmentId', assignmentId);
    e.dataTransfer.setData('sourceCol', sourceCol);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, targetCol) => {
    e.preventDefault();
    const assignmentId = e.dataTransfer.getData('assignmentId');
    const sourceCol = e.dataTransfer.getData('sourceCol');

    if (sourceCol === targetCol || !assignmentId) return;

    // Students shouldn't be able to move to 'reviewed'
    if (!isMentor && targetCol === 'reviewed') {
      toast.error('Only mentors can mark tasks as reviewed.');
      return;
    }

    // Optimistic UI update
    const sourceItems = [...boardData[sourceCol]];
    const targetItems = [...boardData[targetCol]];
    const itemIndex = sourceItems.findIndex((i) => i._id === assignmentId);
    if (itemIndex === -1) return;
    const [item] = sourceItems.splice(itemIndex, 1);
    
    // Create new item reference with updated status for UI
    const updatedItem = { ...item, status: targetCol };
    targetItems.push(updatedItem);

    setBoardData({
      ...boardData,
      [sourceCol]: sourceItems,
      [targetCol]: targetItems,
    });

    try {
      await api.put(`/assignments/${assignmentId}`, { status: targetCol });
      if (onAssignmentUpdate) onAssignmentUpdate();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update task status');
      // Revert optimistic update
      if (onAssignmentUpdate) onAssignmentUpdate();
    }
  };

  const columns = [
    { id: 'pending', title: 'To Do', color: 'bg-slate-200 dark:bg-slate-700' },
    { id: 'in-progress', title: 'In Progress', color: 'bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' },
    { id: 'submitted', title: 'Submitted / Ready', color: 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800' },
    { id: 'reviewed', title: 'Done / Reviewed', color: 'bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800' },
  ];

  const formatTaskDate = (d) => {
    if (!d) return '';
    return formatDate(d, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 h-full min-h-[500px]">
      {columns?.map((col) => (
        <div
          key={col.id}
          className={`flex-1 min-w-[280px] max-w-[350px] rounded-2xl border flex flex-col ${col.color} border-slate-200 dark:border-white/10`}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, col.id)}
        >
          <div className="p-4 border-b border-black/5 dark:border-white/5 font-bold flex justify-between items-center text-slate-800 dark:text-slate-200">
            {col.title}
            <span className="bg-white/50 dark:bg-black/20 text-xs px-2 py-1 rounded-full">
              {boardData[col.id].length}
            </span>
          </div>
          
          <div className="flex-1 p-3 flex flex-col gap-3 overflow-y-auto custom-scrollbar">
            {boardData[col.id]?.map((task) => (
              <motion.div
                layout
                key={task._id}
                draggable
                onDragStart={(e) => handleDragStart(e, task._id, col.id)}
                className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-white/10 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
                onClick={() => onSelectAssignment && onSelectAssignment(task)}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm line-clamp-2">{task.title}</h4>
                </div>
                
                {task.dueDate && (
                  <div className="text-xs text-slate-500 flex items-center gap-1 mb-3">
                    📅 {formatDate(task.dueDate)}
                  </div>
                )}
                
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
                  <div className="flex -space-x-2">
                    {/* Avatars */}
                    <div className="w-6 h-6 rounded-full bg-blue-100 border border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-bold text-blue-700">
                      {task.assignedTo?.name?.charAt(0).toUpperCase() || '?'}
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    task.status === 'reviewed' ? 'bg-green-100 text-green-700' :
                    task.status === 'submitted' ? 'bg-yellow-100 text-yellow-700' :
                    task.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {task.status.replace('-', ' ')}
                  </span>
                </div>
              </motion.div>
            ))}
            
            {boardData[col.id].length === 0 && (
              <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm italic border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl py-6 opacity-50">
                Drop here
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default KanbanBoard;
