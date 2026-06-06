import React from 'react';
import { useApp } from '../context/AppContext';

const COLUMNS = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'review', title: 'Under Review' },
  { id: 'done', title: 'Done' }
];

export const TaskBoard = ({ tasks, onSelectTask }) => {
  const { 
    updateTask, 
    activeProject, 
    canModifyTask,
    activeTimerTask,
    startTimer,
    pauseTimer,
    activeTimerSeconds,
    tasks: allTasks // Access complete tasks to evaluate dependency states
  } = useApp();

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;

    if (!canModifyTask(activeProject)) {
      alert('Forbidden. You do not have permission to modify tasks in this project.');
      return;
    }

    await updateTask(taskId, { status: targetStatus });
  };

  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  // Helper to check if a task is blocked
  const isTaskBlocked = (task) => {
    return task.dependencies?.some(dep => {
      // Find the dependency task status in the full list
      const depId = dep._id || dep;
      const depTask = allTasks.find(t => t._id === depId);
      return depTask && depTask.status !== 'done';
    });
  };

  // Format active timer seconds into MM:SS
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  return (
    <div className="board-container">
      {COLUMNS.map(col => {
        const columnTasks = tasks.filter(t => t.status === col.id);
        
        return (
          <div 
            key={col.id} 
            className="board-column"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className="column-header">
              <span className="column-title">{col.title}</span>
              <span className="column-count">{columnTasks.length}</span>
            </div>

            <div className="task-list">
              {columnTasks.length === 0 ? (
                <div style={styles.emptyColumn}>Drop tasks here</div>
              ) : (
                columnTasks.map(task => {
                  const blocked = isTaskBlocked(task);
                  const isTimerRunning = activeTimerTask && activeTimerTask._id === task._id;

                  return (
                    <div 
                      key={task._id} 
                      className={`task-card ${blocked ? 'blocked' : ''}`}
                      draggable={canModifyTask(activeProject)}
                      onDragStart={(e) => handleDragStart(e, task._id)}
                      onClick={() => onSelectTask(task)}
                    >
                      <div className="task-card-meta">
                        <span className={`badge badge-${task.priority}`}>
                          {task.priority}
                        </span>

                        {blocked && (
                          <span className="badge badge-blocked">
                            ⚠️ Blocked
                          </span>
                        )}
                      </div>

                      <div className="task-card-title">
                        {task.title}
                      </div>

                      <div style={styles.cardFooter}>
                        {/* Assignee Avatar */}
                        {task.assignee ? (
                          <div 
                            className="avatar" 
                            title={`Assigned to ${task.assignee.name}`}
                            style={{ width: '26px', height: '26px', fontSize: '10px' }}
                          >
                            {task.assignee.avatar}
                          </div>
                        ) : (
                          <div 
                            className="avatar" 
                            title="Unassigned"
                            style={{ 
                              width: '26px', 
                              height: '26px', 
                              fontSize: '10px',
                              backgroundColor: 'var(--bg-tertiary)',
                              color: 'var(--text-tertiary)',
                              borderStyle: 'dashed'
                            }}
                          >
                            👤
                          </div>
                        )}

                        {/* Quick Timer controls */}
                        {task.status !== 'done' && canModifyTask(activeProject) && (
                          <div onClick={(e) => e.stopPropagation()} style={styles.timerControl}>
                            {isTimerRunning ? (
                              <button 
                                onClick={() => {
                                  const desc = prompt('Log time comment:');
                                  if (desc !== null) pauseTimer(desc);
                                }} 
                                className="badge badge-timer-active"
                                style={styles.timerBtn}
                              >
                                <span className="pulsing-dot"></span>
                                {formatTime(activeTimerSeconds)}
                              </button>
                            ) : (
                              <button 
                                onClick={() => startTimer(task)} 
                                style={styles.playBtn}
                                title="Start work timer"
                              >
                                ▶ Start
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const styles = {
  emptyColumn: {
    padding: '24px 10px',
    textAlign: 'center',
    fontSize: '12px',
    color: 'var(--text-tertiary)',
    border: '2px dashed var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)'
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '6px'
  },
  timerControl: {
    display: 'flex',
    alignItems: 'center'
  },
  timerBtn: {
    border: 'none',
    cursor: 'pointer',
    fontSize: '11px',
    padding: '3px 8px',
    borderRadius: '12px'
  },
  playBtn: {
    background: 'none',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    fontSize: '11px',
    padding: '2px 8px',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  }
};
export default TaskBoard;
