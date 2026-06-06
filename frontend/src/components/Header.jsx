import React from 'react';
import { useApp } from '../context/AppContext';

export const Header = ({ onToggleReminders, showReminders, currentView, onChangeView }) => {
  const { 
    users, 
    currentUser, 
    logout, 
    activeTimerTask, 
    activeTimerSeconds, 
    pauseTimer, 
    discardTimer,
    activeReminders 
  } = useApp();

  // Format active timer seconds into MM:SS
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };


  const handlePauseTimer = () => {
    const description = prompt('Enter a short description of the work done:', 'Working on task');
    if (description !== null) {
      pauseTimer(description);
    }
  };

  return (
    <header style={styles.header}>
      <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
        {/* Brand Logo */}
        <div style={styles.logoContainer}>
          <div style={styles.logoIcon}>✓</div>
          <span style={styles.logoText}>PMS</span>
          <span style={styles.logoSubText}>PROTOTYPE</span>
        </div>

        {/* View Toggle tabs */}
        <div style={styles.navTabs}>
          <button 
            onClick={() => onChangeView('projects')}
            style={{
              ...styles.navTab,
              color: currentView === 'projects' ? 'var(--color-accent)' : 'var(--text-secondary)',
              borderBottomColor: currentView === 'projects' ? 'var(--color-accent)' : 'transparent',
              fontWeight: currentView === 'projects' ? '600' : '500'
            }}
          >
            📂 Projects
          </button>
          <button 
            onClick={() => onChangeView('engagement')}
            style={{
              ...styles.navTab,
              color: currentView === 'engagement' ? 'var(--color-accent)' : 'var(--text-secondary)',
              borderBottomColor: currentView === 'engagement' ? 'var(--color-accent)' : 'transparent',
              fontWeight: currentView === 'engagement' ? '600' : '500'
            }}
          >
            📈 Engagement
          </button>
        </div>
      </div>

      {/* Live Active Timer Bar */}
      {activeTimerTask && (
        <div style={styles.timerBar}>
          <div className="pulsing-dot"></div>
          <span style={styles.timerText}>
            Timing: <strong>{activeTimerTask.title}</strong> ({formatTime(activeTimerSeconds)})
          </span>
          <button 
            onClick={handlePauseTimer} 
            className="btn btn-primary" 
            style={styles.timerBtn}
            title="Pause and Log Time"
          >
            ❚❚ Pause
          </button>
          <button 
            onClick={discardTimer} 
            className="btn btn-secondary" 
            style={{ ...styles.timerBtn, color: '#dc2626' }}
            title="Discard Timer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Right Controls */}
      <div style={styles.controls}>
        {/* Simulated Tenant Selector */}
        <div style={styles.userProfile}>
          <div className="avatar" style={{ marginRight: '8px' }}>
            {currentUser?.avatar}
          </div>
          <span style={styles.userName}>{currentUser?.name}</span>
          <button 
            onClick={logout} 
            className="btn btn-secondary" 
            style={styles.logoutBtn}
          >
            Logout
          </button>
        </div>

        {/* Notifications Icon */}
        <button 
          onClick={onToggleReminders} 
          style={{
            ...styles.bellBtn,
            backgroundColor: showReminders ? 'var(--color-accent-light)' : 'transparent',
            borderColor: showReminders ? 'var(--color-accent)' : 'var(--border-color)'
          }}
        >
          <span style={{ fontSize: '18px' }}>🔔</span>
          {activeReminders.length > 0 && (
            <span style={styles.badge}>{activeReminders.length}</span>
          )}
        </button>
      </div>
    </header>
  );
};

const styles = {
  header: {
    height: '64px',
    backgroundColor: 'var(--bg-secondary)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    flexShrink: 0,
    zIndex: 10
  },
  logoContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  logoIcon: {
    width: '24px',
    height: '24px',
    borderRadius: '4px',
    backgroundColor: 'var(--color-accent)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '14px'
  },
  logoText: {
    fontWeight: 700,
    fontSize: '16px',
    letterSpacing: '0.05em'
  },
  logoSubText: {
    fontSize: '10px',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-secondary)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontWeight: 600
  },
  timerBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    backgroundColor: 'var(--color-danger-light)',
    border: '1px solid #fee2e2',
    padding: '6px 12px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '13px'
  },
  timerText: {
    color: 'var(--color-danger)'
  },
  timerBtn: {
    padding: '4px 8px',
    fontSize: '11px',
    height: 'auto'
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  userProfile: {
    display: 'flex',
    alignItems: 'center',
    marginRight: '8px'
  },
  userName: {
    fontSize: '13px',
    fontWeight: 600,
    marginRight: '12px'
  },
  logoutBtn: {
    padding: '4px 8px',
    fontSize: '11px',
    height: 'auto'
  },
  select: {
    padding: '6px 10px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-primary)',
    outline: 'none',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer'
  },
  bellBtn: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    border: '1px solid var(--border-color)',
    cursor: 'pointer',
    background: 'none',
    transition: 'all 0.15s ease'
  },
  badge: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    backgroundColor: 'var(--color-danger)',
    color: '#ffffff',
    fontSize: '10px',
    fontWeight: 'bold',
    borderRadius: '10px',
    padding: '1px 5px',
    minWidth: '16px',
    textAlign: 'center'
  },
  navTabs: {
    display: 'flex',
    gap: '8px',
    height: '100%',
    alignItems: 'center',
    marginLeft: '32px'
  },
  navTab: {
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    padding: '0 16px',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'all 0.15s ease'
  }
};
