import React from 'react';
import { useApp } from '../context/AppContext';

export const TaskList = ({ tasks, onSelectTask }) => {
  const { tasks: allTasks } = useApp();

  // Helper to check if a task is blocked
  const isTaskBlocked = (task) => {
    return task.dependencies?.some(dep => {
      const depId = dep._id || dep;
      const depTask = allTasks.find(t => t._id === depId);
      return depTask && depTask.status !== 'done';
    });
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'todo': return 'To Do';
      case 'in_progress': return 'In Progress';
      case 'review': return 'Under Review';
      case 'done': return 'Done';
      default: return status;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'todo': return { bg: 'var(--bg-tertiary)', text: 'var(--text-secondary)' };
      case 'in_progress': return { bg: 'var(--color-accent-light)', text: 'var(--color-accent)' };
      case 'review': return { bg: 'var(--color-warning-light)', text: 'var(--color-warning)' };
      case 'done': return { bg: 'var(--color-success-light)', text: 'var(--color-success)' };
      default: return { bg: 'var(--bg-tertiary)', text: 'var(--text-primary)' };
    }
  };

  return (
    <div style={styles.container}>
      {tasks.length === 0 ? (
        <div style={styles.empty}>No tasks match your search filters.</div>
      ) : (
        <table style={styles.table}>
          <thead>
            <tr style={styles.headerRow}>
              <th style={styles.th}>Task Title</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Priority</th>
              <th style={styles.th}>Assignee</th>
              <th style={styles.th}>Blockers</th>
              <th style={styles.th}>Created</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(task => {
              const blocked = isTaskBlocked(task);
              const statusColors = getStatusColor(task.status);
              
              // Count blocking tasks
              const unresolvedBlockers = task.dependencies?.filter(dep => {
                const depId = dep._id || dep;
                const depTask = allTasks.find(t => t._id === depId);
                return depTask && depTask.status !== 'done';
              }) || [];

              return (
                <tr 
                  key={task._id} 
                  onClick={() => onSelectTask(task)}
                  style={styles.row}
                >
                  {/* Title */}
                  <td style={styles.td}>
                    <div style={styles.titleWrapper}>
                      {blocked && <span style={{ marginRight: '6px' }} title="Blocked">⚠️</span>}
                      <span style={{ fontWeight: 600 }}>{task.title}</span>
                    </div>
                  </td>

                  {/* Status */}
                  <td style={styles.td}>
                    <span 
                      className="badge"
                      style={{
                        backgroundColor: statusColors.bg,
                        color: statusColors.text,
                        fontSize: '12px'
                      }}
                    >
                      {getStatusLabel(task.status)}
                    </span>
                  </td>

                  {/* Priority */}
                  <td style={styles.td}>
                    <span className={`badge badge-${task.priority}`}>
                      {task.priority}
                    </span>
                  </td>


                  {/* Assignee */}
                  <td style={styles.td}>
                    {task.assignee ? (
                      <div style={styles.assigneeRow}>
                        <div className="avatar" style={{ width: '22px', height: '22px', fontSize: '9px', marginRight: '6px' }}>
                          {task.assignee.avatar}
                        </div>
                        <span style={{ fontSize: '13px' }}>{task.assignee.name}</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>Unassigned</span>
                    )}
                  </td>

                  {/* Blockers */}
                  <td style={styles.td}>
                    {unresolvedBlockers.length > 0 ? (
                      <span 
                        className="badge badge-blocked" 
                        title={`Blocked by: ${unresolvedBlockers.map(b => b.title).join(', ')}`}
                      >
                        Blocked ({unresolvedBlockers.length})
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>-</span>
                    )}
                  </td>

                  {/* Created At */}
                  <td style={styles.td}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                      {new Date(task.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};

const styles = {
  container: {
    flex: 1,
    padding: '24px 32px',
    overflowY: 'auto',
    backgroundColor: 'var(--bg-primary)'
  },
  empty: {
    textAlign: 'center',
    color: 'var(--text-secondary)',
    padding: '40px 0',
    fontSize: '14px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid var(--border-color)'
  },
  headerRow: {
    borderBottom: '2px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    textAlign: 'left'
  },
  th: {
    padding: '14px 18px',
    fontSize: '12px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--text-secondary)'
  },
  row: {
    borderBottom: '1px solid var(--border-color)',
    cursor: 'pointer',
    transition: 'background-color var(--transition-fast)'
  },
  td: {
    padding: '14px 18px',
    fontSize: '14px',
    verticalAlign: 'middle'
  },
  titleWrapper: {
    display: 'flex',
    alignItems: 'center'
  },
  assigneeRow: {
    display: 'flex',
    alignItems: 'center'
  }
};

// Add hover styles using typical inline styling tricks
styles.row[':hover'] = {
  backgroundColor: 'var(--bg-primary)'
};
export default TaskList;
