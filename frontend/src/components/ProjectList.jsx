import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const typeColors = {
  Personal: { bg: '#eff6ff', text: '#2563eb' },
  Office: { bg: '#f1f5f9', text: '#475569' },
  Freelance: { bg: '#ecfdf5', text: '#059669' },
  'Open Source': { bg: '#faf5ff', text: '#7c3aed' },
  Community: { bg: '#fff7ed', text: '#ea580c' },
  Others: { bg: '#f0fdfa', text: '#0d9488' }
};

export const ProjectList = () => {
  const { 
    projects, 
    activeProject, 
    setActiveProject, 
    createProject, 
    deleteProject, 
    canDeleteProject,
    currentUser,
    users 
  } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [type, setType] = useState('Personal');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    await createProject(name, description, selectedMembers, type);
    setName('');
    setDescription('');
    setSelectedMembers([]);
    setType('Personal');
    setShowModal(false);
  };

  const handleToggleMember = (userId) => {
    setSelectedMembers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId) 
        : [...prev, userId]
    );
  };

  const handleDelete = (e, project) => {
    e.stopPropagation(); // prevent setting active project
    if (confirm(`Are you sure you want to delete project "${project.name}" and all its tasks?`)) {
      deleteProject(project._id);
    }
  };

  return (
    <div className="sidebar" style={styles.sidebar}>
      {/* Sidebar Header */}
      <div style={styles.header}>
        <h2 style={styles.headerTitle}>My Projects</h2>
        <button 
          onClick={() => setShowModal(true)} 
          style={styles.addBtn}
          title="New Project"
        >
          ＋
        </button>
      </div>

      {/* Projects List */}
      <div style={styles.list}>
        {projects.length === 0 ? (
          <div style={styles.empty}>
            No projects found. Create a project to get started!
          </div>
        ) : (
          projects.map(proj => {
            const isActive = activeProject && activeProject._id === proj._id;
            const isOwnerUser = proj.owner?._id === currentUser?._id;
            
            return (
              <div 
                key={proj._id} 
                onClick={() => setActiveProject(proj)}
                style={{
                  ...styles.projectItem,
                  backgroundColor: isActive ? 'var(--color-accent-light)' : 'transparent',
                  borderColor: isActive ? 'var(--color-accent)' : 'transparent'
                }}
              >
                <div style={styles.projMeta}>
                  <span 
                    style={{
                      ...styles.projName,
                      color: isActive ? 'var(--color-accent)' : 'var(--text-primary)'
                    }}
                  >
                    {proj.name}
                  </span>
                  
                  {/* Delete Button (Scoped to Owner) */}
                  {canDeleteProject(proj) && (
                    <button 
                      onClick={(e) => handleDelete(e, proj)}
                      style={styles.deleteBtn}
                      title="Delete Project (Owner only)"
                    >
                      🗑️
                    </button>
                  )}
                </div>

                {/* Display Type Badge */}
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span style={{
                    ...styles.typeBadge,
                    backgroundColor: typeColors[proj.type || 'Personal']?.bg || '#eff6ff',
                    color: typeColors[proj.type || 'Personal']?.text || '#2563eb'
                  }}>
                    {proj.type || 'Personal'}
                  </span>
                </div>

                <p style={styles.desc}>
                  {proj.description || 'No description provided.'}
                </p>

                {/* Member avatars list */}
                <div style={styles.membersRow}>
                  <span style={styles.ownerBadge}>
                    👑 {proj.owner?.name.split(' ')[0]}
                  </span>
                  <div className="avatar-group">
                    {proj.members?.map(m => (
                      <div 
                        key={m._id} 
                        className="avatar" 
                        title={`${m.name} (Member)`}
                        style={{ width: '22px', height: '22px', fontSize: '9px' }}
                      >
                        {m.avatar}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Create New Project</h3>
              <button onClick={() => setShowModal(false)} style={styles.closeBtn}>✕</button>
            </div>
            
            <form onSubmit={handleCreate}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Project Name *</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="form-control"
                    placeholder="e.g., Q2 Deliverables"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    className="form-control"
                    placeholder="Brief description of project goals"
                    rows="3"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <div className="form-group">
                  <label>Project Type *</label>
                  <select 
                    value={type} 
                    onChange={e => setType(e.target.value)} 
                    className="form-control"
                    required
                  >
                    <option value="Personal">Personal</option>
                    <option value="Office">Office</option>
                    <option value="Freelance">Freelance</option>
                    <option value="Open Source">Open Source</option>
                    <option value="Community">Community</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Assign Members</label>
                  <div style={styles.membersSelector}>
                    {users
                      .filter(u => u._id !== currentUser?._id)
                      .map(u => (
                        <label key={u._id} style={styles.memberCheckbox}>
                          <input 
                            type="checkbox"
                            checked={selectedMembers.includes(u._id)}
                            onChange={() => handleToggleMember(u._id)}
                            style={{ marginRight: '8px' }}
                          />
                          <span>{u.name} ({u.avatar})</span>
                        </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Project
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
  sidebar: {
    padding: '20px 0',
    overflowY: 'auto'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 20px 16px 20px',
    borderBottom: '1px solid var(--border-color)'
  },
  headerTitle: {
    fontSize: '15px',
    fontWeight: 600,
    color: 'var(--text-secondary)'
  },
  addBtn: {
    background: 'none',
    border: 'none',
    fontSize: '18px',
    cursor: 'pointer',
    color: 'var(--color-accent)',
    fontWeight: 'bold',
    transition: 'opacity 0.15s ease'
  },
  list: {
    padding: '16px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    flex: 1,
    overflowY: 'auto'
  },
  empty: {
    textAlign: 'center',
    fontSize: '13px',
    color: 'var(--text-secondary)',
    padding: '24px 10px'
  },
  projectItem: {
    padding: '14px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid transparent',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    transition: 'all var(--transition-fast)'
  },
  projMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  projName: {
    fontSize: '14px',
    fontWeight: 600,
    wordBreak: 'break-all'
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '12px',
    padding: '2px 4px',
    opacity: 0.7,
    transition: 'opacity 0.15s ease'
  },
  desc: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical'
  },
  membersRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '4px'
  },
  ownerBadge: {
    fontSize: '10px',
    fontWeight: 500,
    color: 'var(--text-secondary)'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px',
    color: 'var(--text-secondary)'
  },
  membersSelector: {
    maxHeight: '120px',
    overflowY: 'auto',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  memberCheckbox: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '13px',
    cursor: 'pointer'
  },
  modalFooter: {
    padding: '16px 24px',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px'
  },
  typeBadge: {
    display: 'inline-block',
    fontSize: '10px',
    fontWeight: '600',
    padding: '2px 8px',
    borderRadius: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  }
};
