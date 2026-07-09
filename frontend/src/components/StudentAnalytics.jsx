import React, { useState, useEffect } from 'react';
import { 
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer 
} from 'recharts';
import api from '../services/api';
import toast from 'react-hot-toast';
import './student-analytics.css';

const TASK_COLORS = ['#10b981', '#f59e0b']; // Green (Completed), Yellow (Pending)

const StudentAnalytics = ({ internshipId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!internshipId) return;

    const fetchAnalytics = async () => {
      try {
        const res = await api.get(`/internships/${internshipId}/analytics`);
        setData(res.data.data);
      } catch (error) {
        toast.error('Failed to load student analytics');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [internshipId]);

  if (loading) {
    return <div className="analytics-loading">Loading analytics...</div>;
  }

  if (!data) return <div className="analytics-empty">No analytics data available.</div>;

  return (
    <div className="student-analytics-container">
      <h2 className="analytics-title">My Progress</h2>
      
      <div className="stats-row">
        <div className="stat-card">
          <h3>Total Tasks</h3>
          <p className="stat-value">{data.totalTasks}</p>
        </div>
        <div className="stat-card">
          <h3>Daily Reports</h3>
          <p className="stat-value">{data.totalDailyRecords}</p>
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-card">
          <h3>Task Completion</h3>
          {data.totalTasks === 0 ? (
             <p className="no-data-text">No tasks assigned yet.</p>
          ) : (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={data.taskCompletion}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {data.taskCompletion.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={TASK_COLORS[index % TASK_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="chart-card">
          <h3>Time Remaining</h3>
          <div className="time-progress-container">
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${data.timeProgress}%`, backgroundColor: data.timeProgress > 80 ? '#ef4444' : '#3b82f6' }}
              ></div>
            </div>
            <p className="time-text">
              {data.timeProgress === 100 
                ? 'Internship Completed' 
                : `${data.timeProgress}% of time elapsed`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentAnalytics;
