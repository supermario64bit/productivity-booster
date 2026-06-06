import React from 'react';
import { useApp } from '../context/AppContext';

export const ReminderPane = ({ onClose, onSelectTask }) => {
  const { activeReminders, resolveReminder } = useApp();

  return (
    <div style={styles.pane}>
      <div style={styles.header}>
        <h3 style={styles.title}>Active Reminders</h3>
        <button onClick={onClose} style={styles.closeBtn}>✕</button>
      </div>

      <div style={styles.list}>
        {activeReminders.length === 0 ? (
          <div style={styles.empty}>
            <span style={{ fontSize: '24px', marginBottom: '8px', display: 'block' }}>🍃</span>
            No active reminders. You are all caught up!
          </div>
        ) : (
          activeReminders.map(rem => {
            const isDependency = rem.type === 'dependency_followup';
            return (
              <div 
                key={rem._id} 
                style={{
                  ...styles.card,
                  borderLeftColor: isDependency ? 'var(--color-warning)' : 'var(--color-accent)'
                }}
              >
                <div style={styles.cardHeader}>
                  <span 
                    style={{
                      ...styles.typeBadge,
                      backgroundColor: isDependency ? 'var(--color-warning-light)' : 'var(--color-accent-light)',
                      color: isDependency ? 'var(--color-warning)' : 'var(--color-accent)'
                    }}
                  >
                    {isDependency ? 'Dependency Blocked' : 'General'}
                  </span>
                  <button 
                    onClick={() => resolveReminder(rem._id)} 
                    style={styles.resolveBtn}
                    title="Mark as Resolved"
                  >
                    ✓ Resolve
                  </button>
                </div>
                
                <p style={styles.message}>{rem.message}</p>
                
                {rem.task && (
                  <div style={styles.taskInfo}>
                    Project: <span style={styles.metaValue}>{rem.task.project?.name || 'Unknown'}</span>
                    <br />
                    Task:{' '}
                    <button 
                      onClick={() => onSelectTask(rem.task)}
                      style={styles.taskLink}
                    >
                      {rem.task.title}
                    </button>
                  </div>
                )}

                <div style={styles.time}>
                  Trigger: {new Date(rem.triggerTime).toLocaleString()}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const styles = {
  pane: {
    width: '320px',
    backgroundColor: 'var(--bg-secondary)',
    borderLeft: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    flexShrink: 0,
    boxShadow: 'var(--shadow-lg)',
    zIndex: 9
  },
  header: {
    padding: '18px 20px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    fontSize: '15px',
    fontWeight: 600
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px',
    color: 'var(--text-secondary)'
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  empty: {
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '13px',
    padding: '40px 0'
  },
  card: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    borderLeftWidth: '4px',
    borderRadius: 'var(--radius-sm)',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    transition: 'all 0.15s ease'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  typeBadge: {
    fontSize: '10px',
    fontWeight: 600,
    padding: '2px 6px',
    borderRadius: '4px'
  },
  resolveBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-success)',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    padding: '2px 4px'
  },
  message: {
    fontSize: '13px',
    fontWeight: 500,
    lineHeight: '1.4'
  },
  taskInfo: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    backgroundColor: 'var(--bg-secondary)',
    padding: '6px 8px',
    borderRadius: '4px',
    border: '1px solid var(--border-color)'
  },
  taskLink: {
    background: 'none',
    border: 'none',
    color: 'var(--color-accent)',
    fontWeight: 600,
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline',
    textAlign: 'left'
  },
  metaValue: {
    fontWeight: 500,
    color: 'var(--text-primary)'
  },
  time: {
    fontSize: '10px',
    color: 'var(--text-tertiary)',
    textAlign: 'right'
  }
};
