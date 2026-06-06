import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TaskBoard } from './TaskBoard';
import { TaskList } from './TaskList';

export const TaskDashboard = ({ onSelectTask }) => {
  const { activeProject, tasks, createTask, canModifyTask, currentUser, users } = useApp();

  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'list'
  
  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterBlocked, setFilterBlocked] = useState('all'); // 'all', 'blocked', 'unblocked'

  // Task creation state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [selectedDependencies, setSelectedDependencies] = useState([]);

  if (!activeProject) {
    return (
      <div style={styles.emptyState}>
        <span style={{ fontSize: '48px', marginBottom: '16px' }}>📁</span>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)' }}>No Active Project</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '8px' }}>
          Select an existing project from the sidebar, or create a new one to start tracking tasks.
        </p>
      </div>
    );
  }

  // Filter Tasks
  const filteredTasks = tasks.filter(task => {
    // 1. Search Query
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          task.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    // 2. Assignee
    const matchesAssignee = filterAssignee === 'all' || 
                            (task.assignee && String(task.assignee._id || task.assignee) === String(filterAssignee));
    
    // 3. Priority
    const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;

    // 4. Blocked Status
    // A task is blocked if any of its dependency tasks are NOT 'done'
    const hasUnresolvedDependencies = task.dependencies?.some(dep => {
      // Find the dependency task status in the full tasks list
      const depTask = tasks.find(t => t._id === (dep._id || dep));
      return depTask && depTask.status !== 'done';
    });
    
    let matchesBlocked = true;
    if (filterBlocked === 'blocked') {
      matchesBlocked = hasUnresolvedDependencies;
    } else if (filterBlocked === 'unblocked') {
      matchesBlocked = !hasUnresolvedDependencies;
    }

    return matchesSearch && matchesAssignee && matchesPriority && matchesBlocked;
  });

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    await createTask({
      title,
      description,
      priority,
      assignee: assigneeId || null,
      dependencies: selectedDependencies
    });

    // Reset Form
    setTitle('');
    setDescription('');
    setPriority('medium');
    setAssigneeId('');
    setSelectedDependencies([]);
    setShowCreateModal(false);
  };

  const handleToggleDependency = (taskId) => {
    setSelectedDependencies(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId) 
        : [...prev, taskId]
    );
  };

  // Get project members list (owner + members)
  const projectMembers = [
    activeProject.owner,
    ...(activeProject.members || [])
  ].filter(Boolean);

  return (
    <div className="content-body">
      {/* Project Banner Header */}
      <div style={styles.projectHeader}>
        <div>
          <div style={styles.projectMetaRow}>
            <h1 style={styles.projectTitle}>{activeProject.name}</h1>
            <span style={styles.badge}>
              Project Owner: <strong>{activeProject.owner?.name}</strong>
            </span>
          </div>
          <p style={styles.projectDesc}>{activeProject.description || 'No description provided.'}</p>
        </div>

        {canModifyTask(activeProject) && (
          <button 
            onClick={() => setShowCreateModal(true)} 
            className="btn btn-primary"
            style={styles.newTaskBtn}
          >
            ＋ Add Task
          </button>
        )}
      </div>

      {/* Control Panel (View Toggle + Filters) */}
      <div style={styles.filterBar}>
        {/* Toggle Tabs */}
        <div style={styles.toggleTabs}>
          <button 
            onClick={() => setViewMode('kanban')} 
            style={{
              ...styles.toggleBtn,
              borderBottomColor: viewMode === 'kanban' ? 'var(--color-accent)' : 'transparent',
              color: viewMode === 'kanban' ? 'var(--color-accent)' : 'var(--text-secondary)'
            }}
          >
            📋 Kanban Board
          </button>
          <button 
            onClick={() => setViewMode('list')} 
            style={{
              ...styles.toggleBtn,
              borderBottomColor: viewMode === 'list' ? 'var(--color-accent)' : 'transparent',
              color: viewMode === 'list' ? 'var(--color-accent)' : 'var(--text-secondary)'
            }}
          >
            ☰ List View
          </button>
        </div>

        {/* Filters */}
        <div style={styles.filtersRow}>
          <input 
            type="text" 
            placeholder="Search tasks..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="form-control"
            style={styles.searchInput}
          />
          
          <select 
            value={filterAssignee} 
            onChange={e => setFilterAssignee(e.target.value)}
            className="form-control"
            style={styles.filterSelect}
          >
            <option value="all">All Assignees</option>
            {projectMembers.map(m => (
              <option key={m._id} value={m._id}>{m.name}</option>
            ))}
          </select>

          <select 
            value={filterPriority} 
            onChange={e => setFilterPriority(e.target.value)}
            className="form-control"
            style={styles.filterSelect}
          >
            <option value="all">All Priorities</option>
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>

          <select 
            value={filterBlocked} 
            onChange={e => setFilterBlocked(e.target.value)}
            className="form-control"
            style={styles.filterSelect}
          >
            <option value="all">All Dependencies</option>
            <option value="blocked">Blocked Tasks</option>
            <option value="unblocked">Unblocked Tasks</option>
          </select>
        </div>
      </div>

      {/* Render Selected View */}
      <div style={styles.viewWrapper}>
        {viewMode === 'kanban' ? (
          <TaskBoard tasks={filteredTasks} onSelectTask={onSelectTask} />
        ) : (
          <TaskList tasks={filteredTasks} onSelectTask={onSelectTask} />
        )}
      </div>

      {/* Task Creation Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '550px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Add New Task</h3>
              <button onClick={() => setShowCreateModal(false)} style={styles.closeBtn}>✕</button>
            </div>
            
            <form onSubmit={handleCreateTask}>
              <div className="modal-body" style={styles.modalBodyScroll}>
                <div className="form-group">
                  <label>Task Title *</label>
                  <input 
                    type="text" 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    className="form-control"
                    placeholder="e.g. Design Database Schema"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    className="form-control"
                    placeholder="Provide detailed instructions..."
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label>Priority</label>
                  <select 
                    value={priority} 
                    onChange={e => setPriority(e.target.value)} 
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
                    onChange={e => setAssigneeId(e.target.value)} 
                    className="form-control"
                  >
                    <option value="">Unassigned</option>
                    {projectMembers.map(m => (
                      <option key={m._id} value={m._id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                {/* Dependencies Selection */}
                {tasks.length > 0 && (
                  <div className="form-group">
                    <label>Depends On (Blockers)</label>
                    <div style={styles.dependenciesList}>
                      {tasks.map(t => (
                        <label key={t._id} style={styles.dependencyItem}>
                          <input 
                            type="checkbox"
                            checked={selectedDependencies.includes(t._id)}
                            onChange={() => handleToggleDependency(t._id)}
                            style={{ marginRight: '8px' }}
                          />
                          <span>{t.title} ({t.status})</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)} 
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  emptyState: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    textAlign: 'center'
  },
  projectHeader: {
    padding: '24px 32px',
    backgroundColor: 'var(--bg-secondary)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0
  },
  projectMetaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap'
  },
  projectTitle: {
    fontSize: '20px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  badge: {
    fontSize: '12px',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '4px 8px',
    borderRadius: '4px',
    color: 'var(--text-secondary)'
  },
  projectDesc: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '6px',
    maxWidth: '650px',
    lineHeight: '1.5'
  },
  newTaskBtn: {
    height: '40px'
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 32px',
    backgroundColor: 'var(--bg-secondary)',
    borderBottom: '1px solid var(--border-color)',
    flexWrap: 'wrap',
    gap: '16px',
    flexShrink: 0
  },
  toggleTabs: {
    display: 'flex',
    gap: '4px'
  },
  toggleBtn: {
    background: 'none',
    border: 'none',
    padding: '8px 12px',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    transition: 'all 0.15s ease'
  },
  filtersRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    flexWrap: 'wrap'
  },
  searchInput: {
    width: '180px',
    fontSize: '13px',
    padding: '6px 10px'
  },
  filterSelect: {
    fontSize: '13px',
    padding: '6px 10px',
    cursor: 'pointer',
    backgroundColor: 'var(--bg-primary)'
  },
  viewWrapper: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px',
    color: 'var(--text-secondary)'
  },
  modalBodyScroll: {
    padding: '24px',
    maxHeight: '400px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  formRow: {
    display: 'flex',
    gap: '16px'
  },
  dependenciesList: {
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    maxHeight: '100px',
    overflowY: 'auto',
    padding: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  dependencyItem: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '12px',
    cursor: 'pointer'
  },
  modalFooter: {
    padding: '16px 24px',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px'
  }
};
