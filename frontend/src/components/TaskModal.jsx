import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export const TaskModal = ({ task, onClose }) => {
  const { 
    activeProject, 
    tasks, 
    updateTask, 
    deleteTask,
    canDeleteTask, 
    canModifyTask,
    currentUser,
    users,
    
    // Timer
    activeTimerTask,
    activeTimerSeconds,
    startTimer,
    pauseTimer,
    discardTimer,
    
    // API actions
    fetchTimeLogs,
    addTimeLog,
    fetchNotes,
    addNote,
    fetchTaskReminders,
    addReminder,
    resolveReminder,
    fetchTaskHistory
  } = useApp();

  // Task details local state (synced with task prop updates)
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [assigneeId, setAssigneeId] = useState(task.assignee?._id || task.assignee || '');
  const [dependencies, setDependencies] = useState(task.dependencies || []);

  // Split-pane items state
  const [timeLogs, setTimeLogs] = useState([]);
  const [comments, setComments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [history, setHistory] = useState([]);
  
  // Right sidebar tab state
  const [rightTab, setRightTab] = useState('history'); // 'history' | 'reminders'

  // Input states
  const [newComment, setNewComment] = useState('');
  
  // Manual time log inputs
  const [manualHours, setManualHours] = useState('');
  const [manualMins, setManualMins] = useState('');
  const [manualDesc, setManualDesc] = useState('');

  // Reminder scheduler inputs
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [reminderType, setReminderType] = useState('general');

  const projectMembers = [
    activeProject.owner,
    ...(activeProject.members || [])
  ].filter(Boolean);

  // Load associated task data
  const loadTaskData = async () => {
    const logs = await fetchTimeLogs(task._id);
    setTimeLogs(logs);
    
    const notes = await fetchNotes(task._id);
    setComments(notes);
    
    const rems = await fetchTaskReminders(task._id);
    setReminders(rems);

    const hist = await fetchTaskHistory(task._id);
    setHistory(hist);
  };

  useEffect(() => {
    loadTaskData();
    // Sync inputs when task changes
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assignee?._id || task.assignee || '');
    setDependencies(task.dependencies || []);
  }, [task._id]);

  const handleFieldChange = async (fieldName, val) => {
    if (!canModifyTask(activeProject)) return;
    
    const updates = { [fieldName]: val };
    const updatedTask = await updateTask(task._id, updates);
    if (updatedTask) {
      // Refresh local logs and history
      const hist = await fetchTaskHistory(task._id);
      setHistory(hist);
    }
  };

  const handleDeleteTask = async () => {
    if (confirm('Are you sure you want to delete this task? This cannot be undone.')) {
      await deleteTask(task._id);
      onClose();
    }
  };

  // Comments
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const note = await addNote(task._id, newComment);
      setComments(prev => [...prev, note]);
      setNewComment('');
      
      // Refresh audit logs
      const hist = await fetchTaskHistory(task._id);
      setHistory(hist);
    } catch (err) {
      console.error(err);
    }
  };

  // Manual Time Log
  const handleManualTimeLog = async (e) => {
    e.preventDefault();
    const hrs = Number(manualHours) || 0;
    const mins = Number(manualMins) || 0;
    const totalMins = (hrs * 60) + mins;

    if (totalMins <= 0) {
      alert('Please enter a valid duration.');
      return;
    }

    try {
      const log = await addTimeLog(task._id, totalMins, manualDesc || 'Manually logged');
      setTimeLogs(prev => [log, ...prev]);
      setManualHours('');
      setManualMins('');
      setManualDesc('');
      
      // Refresh audit logs
      const hist = await fetchTaskHistory(task._id);
      setHistory(hist);
    } catch (err) {
      console.error(err);
    }
  };

  // Reminders
  const handleAddReminder = async (e) => {
    e.preventDefault();
    if (!reminderMessage.trim() || !reminderTime) {
      alert('Please provide a reminder message and date.');
      return;
    }

    try {
      const rem = await addReminder(task._id, reminderMessage, reminderTime, reminderType);
      setReminders(prev => [...prev, rem]);
      setReminderMessage('');
      setReminderTime('');
      setReminderType('general');

      // Refresh audit logs
      const hist = await fetchTaskHistory(task._id);
      setHistory(hist);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveReminder = async (remId) => {
    await resolveReminder(remId);
    setReminders(prev => prev.map(r => r._id === remId ? { ...r, isResolved: true } : r));
    
    // Refresh history
    const hist = await fetchTaskHistory(task._id);
    setHistory(hist);
  };

  // Dependencies
  const handleToggleDependency = async (depId) => {
    const isChecked = dependencies.some(d => (d._id || d) === depId);
    let newDeps = [];
    if (isChecked) {
      newDeps = dependencies.filter(d => (d._id || d) !== depId);
    } else {
      newDeps = [...dependencies, depId];
    }
    
    setDependencies(newDeps);
    await handleFieldChange('dependencies', newDeps);
  };

  // Check blocker status
  const getBlockers = () => {
    return dependencies.map(dep => {
      const depId = dep._id || dep;
      return tasks.find(t => t._id === depId);
    }).filter(Boolean);
  };

  const activeBlockers = getBlockers().filter(b => b.status !== 'done');

  // Format stopwatch seconds
  const formatStopwatch = (secs) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const rSecs = secs % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${String(mins).padStart(2, '0')}:${String(rSecs).padStart(2, '0')}`;
  };

  // Sum total logged time
  const totalLoggedMins = timeLogs.reduce((acc, log) => acc + log.durationMinutes, 0);
  const totalLoggedHours = Math.floor(totalLoggedMins / 60);
  const totalLoggedRemainingMins = totalLoggedMins % 60;

  const isTimerRunning = activeTimerTask && activeTimerTask._id === task._id;
  const isEditable = canModifyTask(activeProject);

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={styles.modalContent}>
        {/* Modal Header */}
        <div className="modal-header">
          <div style={styles.headerInfo}>
            <span style={styles.headerSubtitle}>PMS / TASK DETAIL</span>
            <h2 style={styles.headerTitle}>{task.title}</h2>
          </div>
          <div style={styles.headerActions}>
            {/* Delete button (Owner only) */}
            {canDeleteTask(activeProject) && (
              <button 
                onClick={handleDeleteTask} 
                className="btn btn-danger" 
                style={styles.headerBtn}
              >
                🗑 Delete Task
              </button>
            )}
            <button onClick={onClose} style={styles.closeBtn}>✕</button>
          </div>
        </div>

        {/* Modal Body with Split Pane */}
        <div style={styles.splitPane}>
          
          {/* Left Main Content */}
          <div style={styles.leftPane}>
            
            {/* Title & Description Fields */}
            <div style={styles.section}>
              <div className="form-group">
                <label>Task Title</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  onBlur={() => handleFieldChange('title', title)}
                  disabled={!isEditable}
                  className="form-control"
                  style={{ fontWeight: 600, fontSize: '15px' }}
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  value={description} 
                  onChange={e => setDescription(e.target.value)} 
                  onBlur={() => handleFieldChange('description', description)}
                  disabled={!isEditable}
                  className="form-control"
                  rows="3"
                  placeholder="Provide instructions, goals, and specs..."
                />
              </div>
            </div>

            {/* Task Controls Row */}
            <div style={styles.controlsGrid}>
              <div className="form-group">
                <label>Status</label>
                <select 
                  value={status} 
                  onChange={e => {
                    setStatus(e.target.value);
                    handleFieldChange('status', e.target.value);
                  }}
                  disabled={!isEditable}
                  className="form-control"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Under Review</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div className="form-group">
                <label>Priority</label>
                <select 
                  value={priority} 
                  onChange={e => {
                    setPriority(e.target.value);
                    handleFieldChange('priority', e.target.value);
                  }}
                  disabled={!isEditable}
                  className="form-control"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>


              <div className="form-group">
                <label>Assignee</label>
                <select 
                  value={assigneeId} 
                  onChange={e => {
                    setAssigneeId(e.target.value);
                    handleFieldChange('assignee', e.target.value || null);
                  }}
                  disabled={!isEditable}
                  className="form-control"
                >
                  <option value="">Unassigned</option>
                  {projectMembers.map(m => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Blockers & Dependencies */}
            <div style={styles.sectionBorder}>
              <h4 style={styles.sectionTitle}>Task Dependencies & Blockers</h4>
              
              {/* Alert if blocked */}
              {activeBlockers.length > 0 && (
                <div style={styles.blockedAlert}>
                  <strong>⚠️ Blocked task:</strong> This task cannot be finalized. It is blocked by:
                  <ul style={{ marginLeft: '16px', marginTop: '6px' }}>
                    {activeBlockers.map(b => (
                      <li key={b._id}>
                        "{b.title}" - <span style={{ fontWeight: 600 }}>{b.status}</span>
                      </li>
                    ))}
                  </ul>
                  
                  {/* Shortcut helper to schedule follow-up */}
                  <button 
                    type="button"
                    onClick={() => {
                      setRightTab('reminders');
                      setReminderType('dependency_followup');
                      setReminderMessage(`Follow up on blocker dependency: "${activeBlockers[0].title}"`);
                    }}
                    style={styles.shortcutBtn}
                  >
                    📅 Set Follow-up Reminder
                  </button>
                </div>
              )}

              {/* Dependencies editor (select checkboxes) */}
              {isEditable && (
                <div className="form-group" style={{ marginTop: '12px' }}>
                  <label>Edit Blockers (select tasks this task depends on):</label>
                  <div style={styles.depsCheckboxContainer}>
                    {tasks
                      .filter(t => t._id !== task._id)
                      .map(t => {
                        const isDep = dependencies.some(d => (d._id || d) === t._id);
                        return (
                          <label key={t._id} style={styles.depItem}>
                            <input 
                              type="checkbox"
                              checked={isDep}
                              onChange={() => handleToggleDependency(t._id)}
                              style={{ marginRight: '6px' }}
                            />
                            <span>{t.title} ({t.status})</span>
                          </label>
                        );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Time Tracking & Stopwatch */}
            <div style={styles.sectionBorder}>
              <div style={styles.flexTitleRow}>
                <h4 style={styles.sectionTitle}>Work Timings Logger</h4>
                <span style={styles.loggedTimeSummary}>
                  Total Logged: <strong>{totalLoggedHours}h {totalLoggedRemainingMins}m</strong>
                </span>
              </div>

              {/* Stopwatch Timer Box */}
              {status !== 'done' && isEditable && (
                <div style={styles.stopwatchBox}>
                  {isTimerRunning ? (
                    <div style={styles.stopwatchActiveRow}>
                      <div className="pulsing-dot"></div>
                      <span style={styles.stopwatchDigits}>
                        {formatStopwatch(activeTimerSeconds)}
                      </span>
                      <button 
                        onClick={() => {
                          const desc = prompt('Log description:');
                          if (desc !== null) {
                            pauseTimer(desc);
                            loadTaskData();
                          }
                        }} 
                        className="btn btn-primary"
                      >
                        ❚❚ Pause & Log
                      </button>
                      <button onClick={discardTimer} className="btn btn-secondary" style={{ color: 'var(--color-danger)' }}>
                        Discard
                      </button>
                    </div>
                  ) : (
                    <div style={styles.stopwatchIdleRow}>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Start logging work on this task with the live stopwatch:
                      </span>
                      <button onClick={() => startTimer(task)} className="btn btn-primary" style={styles.playBtn}>
                        ▶ Start Stopwatch
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Manual Time Logging Form */}
              {isEditable && (
                <form onSubmit={handleManualTimeLog} style={styles.manualTimeForm}>
                  <span style={styles.formMiniHeader}>Or Log Time Manually:</span>
                  <div style={styles.manualTimeInputs}>
                    <input 
                      type="number" 
                      placeholder="Hours" 
                      min="0"
                      value={manualHours}
                      onChange={e => setManualHours(e.target.value)}
                      className="form-control"
                      style={styles.timeInput}
                    />
                    <input 
                      type="number" 
                      placeholder="Mins" 
                      min="0"
                      max="59"
                      value={manualMins}
                      onChange={e => setManualMins(e.target.value)}
                      className="form-control"
                      style={styles.timeInput}
                    />
                    <input 
                      type="text" 
                      placeholder="What did you do?" 
                      value={manualDesc}
                      onChange={e => setManualDesc(e.target.value)}
                      className="form-control"
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="btn btn-secondary" style={{ padding: '6px 12px' }}>
                      Log Time
                    </button>
                  </div>
                </form>
              )}

              {/* Time Logs List */}
              <div style={styles.logsList}>
                <span style={styles.formMiniHeader}>Time Log Entries:</span>
                {timeLogs.length === 0 ? (
                  <div style={styles.emptyFeed}>No time has been logged on this task yet.</div>
                ) : (
                  timeLogs.map(log => {
                    const h = Math.floor(log.durationMinutes / 60);
                    const m = log.durationMinutes % 60;
                    return (
                      <div key={log._id} style={styles.logItem}>
                        <div style={styles.logItemHeader}>
                          <span style={styles.logUser}>{log.user?.name}</span>
                          <span style={styles.logDate}>{new Date(log.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p style={styles.logDetails}>
                          Logged <strong>{h > 0 ? `${h}h ` : ''}${m}m</strong>: {log.description || 'No details'}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Comments Section */}
            <div style={styles.sectionBorder}>
              <h4 style={styles.sectionTitle}>Notes & Feedback Comments</h4>
              
              {/* Comment Thread */}
              <div style={styles.commentsList}>
                {comments.length === 0 ? (
                  <div style={styles.emptyFeed}>No notes posted. Leave a comment below.</div>
                ) : (
                  comments.map(note => (
                    <div key={note._id} style={styles.commentItem}>
                      <div style={styles.commentMeta}>
                        <span style={styles.commentAuthor}>{note.user?.name}</span>
                        <span style={styles.commentDate}>
                          {new Date(note.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p style={styles.commentContent}>{note.content}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Input */}
              {isEditable && (
                <form onSubmit={handleAddComment} style={styles.commentForm}>
                  <input 
                    type="text" 
                    placeholder="Write a note or post a update..." 
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    className="form-control"
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }}>
                    Post
                  </button>
                </form>
              )}
            </div>

          </div>

          {/* Right Sidebar - History & Reminders */}
          <div style={styles.rightPane}>
            {/* Tabs Selector */}
            <div className="tab-container" style={styles.tabContainer}>
              <button 
                onClick={() => setRightTab('history')}
                className={`tab-btn ${rightTab === 'history' ? 'active' : ''}`}
                style={{ fontSize: '13px' }}
              >
                Activity History
              </button>
              <button 
                onClick={() => setRightTab('reminders')}
                className={`tab-btn ${rightTab === 'reminders' ? 'active' : ''}`}
                style={{ fontSize: '13px' }}
              >
                Task Reminders
              </button>
            </div>

            {/* Tab: Activity History */}
            {rightTab === 'history' && (
              <div style={styles.historyList}>
                {history.length === 0 ? (
                  <div style={styles.emptyFeed}>No actions recorded yet.</div>
                ) : (
                  history.map(item => (
                    <div key={item._id} style={styles.historyItem}>
                      <div style={styles.historyDot}></div>
                      <div style={styles.historyContent}>
                        <p style={styles.historyText}>{item.details}</p>
                        <span style={styles.historyTime}>
                          {new Date(item.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab: Task Reminders */}
            {rightTab === 'reminders' && (
              <div style={styles.remindersTabContent}>
                {/* Add Reminder Form */}
                {isEditable && (
                  <form onSubmit={handleAddReminder} style={styles.reminderForm}>
                    <span style={styles.sidebarSectionTitle}>Schedule Reminder</span>
                    
                    <div className="form-group">
                      <label>Message *</label>
                      <input 
                        type="text"
                        placeholder="e.g. Check if John solved the blocker"
                        value={reminderMessage}
                        onChange={e => setReminderMessage(e.target.value)}
                        className="form-control"
                        style={{ fontSize: '12px' }}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Trigger Date & Time *</label>
                      <input 
                        type="datetime-local"
                        value={reminderTime}
                        onChange={e => setReminderTime(e.target.value)}
                        className="form-control"
                        style={{ fontSize: '12px', cursor: 'pointer' }}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Reminder Category</label>
                      <select 
                        value={reminderType} 
                        onChange={e => setReminderType(e.target.value)}
                        className="form-control"
                        style={{ fontSize: '12px' }}
                      >
                        <option value="general">General Follow-up</option>
                        <option value="dependency_followup">Dependency Blocked Follow-up</option>
                      </select>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '6px 10px', fontSize: '12px' }}>
                      Schedule Reminder
                    </button>
                  </form>
                )}

                {/* Scheduled Reminders List */}
                <div style={styles.reminderFeed}>
                  <span style={styles.sidebarSectionTitle}>Active Reminders ({reminders.filter(r => !r.isResolved).length})</span>
                  {reminders.length === 0 ? (
                    <div style={styles.emptyFeed}>No reminders scheduled for this task.</div>
                  ) : (
                    reminders.map(rem => (
                      <div 
                        key={rem._id} 
                        style={{
                          ...styles.reminderItem,
                          opacity: rem.isResolved ? 0.6 : 1,
                          borderLeftColor: rem.type === 'dependency_followup' ? 'var(--color-warning)' : 'var(--color-accent)'
                        }}
                      >
                        <div style={styles.reminderItemHeader}>
                          <span style={styles.reminderTypeTag}>
                            {rem.type === 'dependency_followup' ? '⚠️ Blocker Followup' : 'General'}
                          </span>
                          {!rem.isResolved && (
                            <button 
                              onClick={() => handleResolveReminder(rem._id)}
                              style={styles.resolveCheck}
                              title="Resolve"
                            >
                              Resolve ✓
                            </button>
                          )}
                        </div>
                        <p style={styles.reminderMsgText}>{rem.message}</p>
                        <span style={styles.reminderTimeText}>
                          Due: {new Date(rem.triggerTime).toLocaleString()} {rem.isResolved && '(RESOLVED)'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  modalContent: {
    maxWidth: '960px',
    height: '85vh'
  },
  headerInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  headerSubtitle: {
    fontSize: '10px',
    color: 'var(--text-tertiary)',
    fontWeight: 600,
    letterSpacing: '0.05em'
  },
  headerTitle: {
    fontSize: '16px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  headerBtn: {
    padding: '6px 12px',
    fontSize: '12px',
    height: '32px'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '18px',
    color: 'var(--text-secondary)'
  },
  splitPane: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },
  leftPane: {
    flex: 1.6,
    padding: '24px',
    overflowY: 'auto',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  rightPane: {
    flex: 1,
    padding: '24px',
    backgroundColor: 'var(--bg-primary)',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto'
  },
  tabContainer: {
    marginBottom: '16px'
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  sectionBorder: {
    borderTop: '1px solid var(--border-color)',
    paddingTop: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  sectionTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  flexTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  controlsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '16px'
  },
  blockedAlert: {
    backgroundColor: 'var(--color-warning-light)',
    border: '1px solid #fde68a',
    borderRadius: 'var(--radius-sm)',
    padding: '14px',
    color: 'var(--color-warning)',
    fontSize: '13px',
    lineHeight: '1.4'
  },
  shortcutBtn: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--color-warning)',
    borderRadius: 'var(--radius-sm)',
    padding: '6px 12px',
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--color-warning)',
    cursor: 'pointer',
    marginTop: '10px',
    display: 'block',
    transition: 'all 0.15s ease'
  },
  depsCheckboxContainer: {
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    maxHeight: '120px',
    overflowY: 'auto',
    padding: '8px',
    backgroundColor: 'var(--bg-primary)',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  depItem: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '12px',
    cursor: 'pointer'
  },
  loggedTimeSummary: {
    fontSize: '12px',
    color: 'var(--text-secondary)'
  },
  stopwatchBox: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px dashed var(--border-color)',
    padding: '16px',
    borderRadius: 'var(--radius-sm)'
  },
  stopwatchIdleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px'
  },
  stopwatchActiveRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    backgroundColor: 'var(--color-danger-light)',
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid #fee2e2'
  },
  stopwatchDigits: {
    fontSize: '18px',
    fontFamily: 'monospace',
    fontWeight: 'bold',
    color: 'var(--color-danger)',
    flex: 1
  },
  playBtn: {
    padding: '6px 14px',
    fontSize: '12px'
  },
  manualTimeForm: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '12px'
  },
  formMiniHeader: {
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    marginBottom: '8px',
    display: 'block'
  },
  manualTimeInputs: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center'
  },
  timeInput: {
    width: '70px',
    padding: '6px',
    fontSize: '12px',
    textAlign: 'center'
  },
  logsList: {
    marginTop: '6px'
  },
  logItem: {
    backgroundColor: 'var(--bg-primary)',
    borderBottom: '1px solid var(--border-color)',
    padding: '10px 0',
    fontSize: '13px'
  },
  logItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '4px'
  },
  logUser: {
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  logDate: {
    color: 'var(--text-tertiary)',
    fontSize: '11px'
  },
  logDetails: {
    color: 'var(--text-secondary)',
    lineHeight: '1.4'
  },
  commentsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    maxHeight: '200px',
    overflowY: 'auto'
  },
  commentItem: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '12px',
    fontSize: '13px'
  },
  commentMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '6px'
  },
  commentAuthor: {
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  commentDate: {
    color: 'var(--text-tertiary)',
    fontSize: '11px'
  },
  commentContent: {
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    wordBreak: 'break-word'
  },
  commentForm: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    marginTop: '12px'
  },
  sidebarSectionTitle: {
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '10px',
    display: 'block'
  },
  historyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  historyItem: {
    display: 'flex',
    gap: '12px',
    position: 'relative'
  },
  historyDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: 'var(--color-accent)',
    marginTop: '5px',
    flexShrink: 0
  },
  historyContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  historyText: {
    fontSize: '12px',
    color: 'var(--text-primary)',
    lineHeight: '1.4'
  },
  historyTime: {
    fontSize: '10px',
    color: 'var(--text-tertiary)'
  },
  remindersTabContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  reminderForm: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '16px'
  },
  reminderFeed: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  reminderItem: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderLeftWidth: '3px',
    borderRadius: 'var(--radius-sm)',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  reminderItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  reminderTypeTag: {
    fontSize: '9px',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-secondary)'
  },
  resolveCheck: {
    background: 'none',
    border: 'none',
    color: 'var(--color-success)',
    fontSize: '10px',
    fontWeight: 600,
    cursor: 'pointer',
    padding: 0
  },
  reminderMsgText: {
    fontSize: '12px',
    fontWeight: 500,
    lineHeight: '1.4'
  },
  reminderTimeText: {
    fontSize: '9px',
    color: 'var(--text-tertiary)',
    textAlign: 'right'
  },
  emptyFeed: {
    textAlign: 'center',
    color: 'var(--text-tertiary)',
    fontSize: '12px',
    padding: '16px 0'
  }
};
export default TaskModal;
