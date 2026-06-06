import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export const EngagementDashboard = ({ onSelectTask }) => {
  const { users, currentUser, fetchUserEngagement } = useApp();

  const [selectedUserId, setSelectedUserId] = useState(currentUser?._id || '');
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    // Offset timezone to get YYYY-MM-DD in local time
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - offset * 60 * 1000);
    return localToday.toISOString().split('T')[0];
  });
  const [engagements, setEngagements] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadEngagement = async () => {
    if (!selectedUserId || !selectedDate) return;
    setLoading(true);
    const data = await fetchUserEngagement(selectedUserId, selectedDate);
    setEngagements(data);
    setLoading(false);
  };

  useEffect(() => {
    loadEngagement();
  }, [selectedUserId, selectedDate]);

  // Calculations for summary stats
  const totalComments = engagements.reduce((sum, item) => sum + item.notes.length, 0);
  const totalUpdates = engagements.reduce((sum, item) => sum + item.history.length, 0);
  const totalTimeMinutes = engagements.reduce((sum, item) => {
    const taskTime = item.timelogs.reduce((tSum, log) => tSum + log.durationMinutes, 0);
    return sum + taskTime;
  }, 0);

  const formatHoursMinutes = (totalMins) => {
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return `${hrs > 0 ? `${hrs}h ` : ''}${mins}m`;
  };

  return (
    <div style={styles.container}>
      {/* Dashboard Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>User Engagement Dashboard</h1>
          <p style={styles.subtitle}>Track daily updates, time logs, and notes for team members</p>
        </div>
      </div>

      {/* Filter Selector Panel */}
      <div style={styles.filterBar}>
        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>Team Member</label>
          <select 
            value={selectedUserId} 
            onChange={e => setSelectedUserId(e.target.value)} 
            style={styles.select}
          >
            <option value="" disabled>Select a user...</option>
            {users.map(u => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>

        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>Engagement Date</label>
          <input 
            type="date" 
            value={selectedDate} 
            onChange={e => setSelectedDate(e.target.value)} 
            style={styles.dateInput}
          />
        </div>
      </div>

      {/* Analytics Summary Row */}
      {!loading && engagements.length > 0 && (
        <div style={styles.statsRow}>
          <div style={styles.statCard}>
            <span style={{ fontSize: '20px' }}>⏱️</span>
            <div>
              <div style={styles.statVal}>{formatHoursMinutes(totalTimeMinutes)}</div>
              <div style={styles.statLabel}>Total Time Logged</div>
            </div>
          </div>
          <div style={styles.statCard}>
            <span style={{ fontSize: '20px' }}>💬</span>
            <div>
              <div style={styles.statVal}>{totalComments}</div>
              <div style={styles.statLabel}>Notes & Comments</div>
            </div>
          </div>
          <div style={styles.statCard}>
            <span style={{ fontSize: '20px' }}>🔄</span>
            <div>
              <div style={styles.statVal}>{totalUpdates}</div>
              <div style={styles.statLabel}>Task Updates</div>
            </div>
          </div>
        </div>
      )}

      {/* Engagement Timeline Feed */}
      <div style={styles.contentArea}>
        {loading ? (
          <div style={styles.emptyState}>
            <div style={styles.spinner}></div>
            <p>Loading engagement details...</p>
          </div>
        ) : engagements.length === 0 ? (
          <div style={styles.emptyState}>
            <span style={{ fontSize: '48px', marginBottom: '16px' }}>🗓️</span>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>No Engagements Found</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '8px' }}>
              No comments, time logs, or status updates were registered by this user on this day.
            </p>
          </div>
        ) : (
          <div style={styles.tasksFeed}>
            {engagements.map(item => (
              <div key={item.task._id} style={styles.taskCard}>
                {/* Task Card Header */}
                <div style={styles.cardHeader}>
                  <div style={styles.taskInfo}>
                    {item.task.project && (
                      <span style={styles.projectTag}>
                        📁 {item.task.project.name}
                      </span>
                    )}
                    <h3 
                      onClick={() => onSelectTask(item.task)} 
                      style={styles.taskTitle}
                      title="Click to view details"
                    >
                      {item.task.title}
                    </h3>
                  </div>
                  <span style={styles.statusLabel}>
                    Status: <strong style={{ textTransform: 'capitalize' }}>{item.task.status.replace('_', ' ')}</strong>
                  </span>
                </div>

                {/* Engagement Timeline Entries */}
                <div style={styles.activityList}>
                  {/* Time logs */}
                  {item.timelogs.map(log => (
                    <div key={log._id} style={styles.activityItem}>
                      <span style={styles.iconCircle}>⏱️</span>
                      <div style={styles.activityDetails}>
                        <div style={styles.activityHeader}>
                          <span style={styles.activityAction}>Logged Work Time</span>
                          <span style={styles.activityTime}>
                            {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p style={styles.activityBody}>
                          <strong>{formatHoursMinutes(log.durationMinutes)}</strong> - {log.description || 'No description provided.'}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Notes & Comments */}
                  {item.notes.map(note => (
                    <div key={note._id} style={styles.activityItem}>
                      <span style={styles.iconCircle}>💬</span>
                      <div style={styles.activityDetails}>
                        <div style={styles.activityHeader}>
                          <span style={styles.activityAction}>Added a note</span>
                          <span style={styles.activityTime}>
                            {new Date(note.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p style={styles.activityBody}>
                          "{note.content}"
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* History Updates */}
                  {item.history.map(hist => (
                    <div key={hist._id} style={styles.activityItem}>
                      <span style={styles.iconCircle}>🔄</span>
                      <div style={styles.activityDetails}>
                        <div style={styles.activityHeader}>
                          <span style={styles.activityAction}>Updated Task</span>
                          <span style={styles.activityTime}>
                            {new Date(hist.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p style={styles.activityBody}>
                          {hist.details}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
    backgroundColor: 'var(--bg-primary)',
    padding: '24px'
  },
  header: {
    marginBottom: '20px'
  },
  title: {
    fontSize: '18px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  subtitle: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '4px'
  },
  filterBar: {
    display: 'flex',
    gap: '20px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    padding: '16px 20px',
    borderRadius: 'var(--radius-md)',
    marginBottom: '20px',
    boxShadow: 'var(--shadow-sm)'
  },
  filterGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1
  },
  filterLabel: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-secondary)'
  },
  select: {
    padding: '8px 12px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-primary)',
    outline: 'none',
    fontSize: '13px',
    cursor: 'pointer'
  },
  dateInput: {
    padding: '8px 12px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-primary)',
    outline: 'none',
    fontSize: '13px',
    cursor: 'pointer'
  },
  statsRow: {
    display: 'flex',
    gap: '16px',
    marginBottom: '20px'
  },
  statCard: {
    flex: 1,
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '12px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    boxShadow: 'var(--shadow-sm)'
  },
  statVal: {
    fontSize: '16px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  statLabel: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    marginTop: '2px'
  },
  contentArea: {
    flex: 1,
    overflowY: 'auto'
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px 24px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px dashed var(--border-color)',
    borderRadius: 'var(--radius-md)'
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid var(--border-color)',
    borderTopColor: 'var(--color-accent)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '16px'
  },
  tasksFeed: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  taskCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '16px 20px',
    boxShadow: 'var(--shadow-sm)'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px',
    marginBottom: '16px'
  },
  taskInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  projectTag: {
    fontSize: '10px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  taskTitle: {
    fontSize: '15px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    cursor: 'pointer',
    transition: 'color var(--transition-fast)'
  },
  taskTitleHover: {
    color: 'var(--color-accent)'
  },
  statusLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)'
  },
  activityList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  activityItem: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start'
  },
  iconCircle: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    flexShrink: 0
  },
  activityDetails: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  activityHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline'
  },
  activityAction: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  activityTime: {
    fontSize: '11px',
    color: 'var(--text-tertiary)'
  },
  activityBody: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: '1.4'
  }
};
