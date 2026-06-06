import React, { createContext, useState, useEffect, useContext } from 'react';

const AppContext = createContext();

const API_BASE = 'http://localhost:5001/api';

export const AppProvider = ({ children }) => {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activeReminders, setActiveReminders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Timer state (running client-side, saved to backend)
  const [activeTimerTask, setActiveTimerTask] = useState(null);
  const [activeTimerSeconds, setActiveTimerSeconds] = useState(0);

  // Common headers builder
  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (currentUser) {
      headers['x-user-id'] = currentUser._id;
    }
    return headers;
  };

  // 1. Initial Load: Fetch Users and read persisted session
  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_BASE}/users`);
      const data = await res.json();
      setUsers(data);
      
      // Load session from localStorage if exists
      const savedUser = localStorage.getItem('pms_user');
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser);
          // Verify user still exists in seeded users
          const exists = data.find(u => u._id === parsed._id);
          if (exists) {
            setCurrentUser(exists);
          } else {
            localStorage.removeItem('pms_user');
          }
        } catch (e) {
          localStorage.removeItem('pms_user');
        }
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to fetch users');
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Login failed');
      }
      const user = await res.json();
      setCurrentUser(user);
      localStorage.setItem('pms_user', JSON.stringify(user));
      setLoading(false);
      return user;
    } catch (err) {
      setLoading(false);
      alert(err.message);
      throw err;
    }
  };

  const signup = async (name, email, password, avatar) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, avatar })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Signup failed');
      }
      const user = await res.json();
      setCurrentUser(user);
      localStorage.setItem('pms_user', JSON.stringify(user));
      fetchUsers(); // Refresh listing
      setLoading(false);
      return user;
    } catch (err) {
      setLoading(false);
      alert(err.message);
      throw err;
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('pms_user');
    setProjects([]);
    setActiveProject(null);
    setTasks([]);
    setActiveReminders([]);
    setActiveTimerTask(null);
    setActiveTimerSeconds(0);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // 2. Fetch Projects and Reminders when Current User changes
  const fetchProjects = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/projects`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error('Failed to fetch projects');
      const data = await res.json();
      setProjects(data);
      
      // If active project is not in new projects list, clear or reset
      if (activeProject) {
        const stillExists = data.some(p => p._id === activeProject._id);
        if (!stillExists) {
          setActiveProject(data[0] || null);
          setTasks([]);
        }
      } else if (data.length > 0) {
        setActiveProject(data[0]);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError('Failed to load projects');
      setLoading(false);
    }
  };

  const fetchActiveReminders = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/reminders`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setActiveReminders(data);
      }
    } catch (err) {
      console.error('Error fetching reminders:', err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchProjects();
      fetchActiveReminders();
    }
  }, [currentUser]);

  // 3. Fetch Tasks when activeProject changes
  const fetchTasks = async () => {
    if (!activeProject || !currentUser) {
      setTasks([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/tasks?projectId=${activeProject._id}`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setTasks([]);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [activeProject, currentUser]);

  // 4. Timer interval tick
  useEffect(() => {
    let interval = null;
    if (activeTimerTask) {
      interval = setInterval(() => {
        setActiveTimerSeconds(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [activeTimerTask]);

  // ==========================================
  // PROJECT OPERATIONS
  // ==========================================

  const createProject = async (name, description, memberIds, type) => {
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name, description, members: memberIds, type })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create project');
      }
      const newProj = await res.json();
      setProjects(prev => [...prev, newProj]);
      setActiveProject(newProj);
      return newProj;
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteProject = async (projectId) => {
    try {
      const res = await fetch(`${API_BASE}/projects/${projectId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete project');
      }
      setProjects(prev => prev.filter(p => p._id !== projectId));
      if (activeProject && activeProject._id === projectId) {
        setActiveProject(null);
        setTasks([]);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // ==========================================
  // TASK OPERATIONS
  // ==========================================

  const createTask = async (taskData) => {
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ ...taskData, project: activeProject._id })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create task');
      }
      const newTask = await res.json();
      setTasks(prev => [...prev, newTask]);
      return newTask;
    } catch (err) {
      alert(err.message);
    }
  };

  const updateTask = async (taskId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update task');
      }
      const updated = await res.json();
      setTasks(prev => prev.map(t => t._id === taskId ? updated : t));
      return updated;
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete task');
      }
      setTasks(prev => prev.filter(t => t._id !== taskId));
      
      // If the deleted task was being timed, cancel timer
      if (activeTimerTask && activeTimerTask._id === taskId) {
        setActiveTimerTask(null);
        setActiveTimerSeconds(0);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // ==========================================
  // TIME LOGS
  // ==========================================

  const fetchTimeLogs = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/timelogs`, {
        headers: getHeaders()
      });
      if (res.ok) return await res.json();
      return [];
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  const addTimeLog = async (taskId, durationMinutes, description) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/timelogs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ durationMinutes, description })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to save time log');
      }
      const newLog = await res.json();
      return newLog;
    } catch (err) {
      alert(err.message);
      throw err;
    }
  };

  // ==========================================
  // NOTES (COMMENTS)
  // ==========================================

  const fetchNotes = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/notes`, {
        headers: getHeaders()
      });
      if (res.ok) return await res.json();
      return [];
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  const addNote = async (taskId, content) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/notes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ content })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to add note');
      }
      return await res.json();
    } catch (err) {
      alert(err.message);
      throw err;
    }
  };

  // ==========================================
  // REMINDER OPERATIONS
  // ==========================================

  const fetchTaskReminders = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/reminders`, {
        headers: getHeaders()
      });
      if (res.ok) return await res.json();
      return [];
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  const addReminder = async (taskId, message, triggerTime, type = 'general') => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/reminders`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ message, triggerTime, type })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create reminder');
      }
      const newReminder = await res.json();
      fetchActiveReminders(); // Refresh active in-app list
      return newReminder;
    } catch (err) {
      alert(err.message);
      throw err;
    }
  };

  const resolveReminder = async (reminderId) => {
    try {
      const res = await fetch(`${API_BASE}/reminders/${reminderId}/resolve`, {
        method: 'PUT',
        headers: getHeaders()
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to resolve reminder');
      }
      setActiveReminders(prev => prev.filter(r => r._id !== reminderId));
    } catch (err) {
      alert(err.message);
    }
  };

  // ==========================================
  // AUDIT LOG HISTORY
  // ==========================================

  const fetchTaskHistory = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/history`, {
        headers: getHeaders()
      });
      if (res.ok) return await res.json();
      return [];
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  const fetchUserEngagement = async (userId, dateStr) => {
    try {
      const res = await fetch(`${API_BASE}/users/${userId}/engagement?date=${dateStr}`, {
        headers: getHeaders()
      });
      if (res.ok) return await res.json();
      return [];
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  // ==========================================
  // TIMING CONTROL (PLAY / PAUSE TIMER)
  // ==========================================
  
  const startTimer = (task) => {
    if (activeTimerTask) {
      // Pause current task timer first
      pauseTimer();
    }
    setActiveTimerTask(task);
    setActiveTimerSeconds(0);
  };

  const pauseTimer = async (description = 'Timer paused') => {
    if (!activeTimerTask) return;
    
    const elapsedMinutes = Math.max(1, Math.round(activeTimerSeconds / 60)); // minimum 1 min logged
    
    try {
      await addTimeLog(activeTimerTask._id, elapsedMinutes, description);
      // Reload task list to sync time-logs updates in details
      fetchTasks();
    } catch (err) {
      console.error('Failed to save paused timer log:', err);
    } finally {
      setActiveTimerTask(null);
      setActiveTimerSeconds(0);
    }
  };

  const discardTimer = () => {
    setActiveTimerTask(null);
    setActiveTimerSeconds(0);
  };

  // ==========================================
  // PERMISSION CHECK HELPERS
  // ==========================================

  const isOwner = (projectObj) => {
    if (!projectObj || !currentUser) return false;
    const ownerId = projectObj.owner?._id || projectObj.owner;
    return String(ownerId) === String(currentUser._id);
  };

  const isMember = (projectObj) => {
    if (!projectObj || !currentUser) return false;
    if (isOwner(projectObj)) return true;
    const memberIds = projectObj.members?.map(m => m._id || m) || [];
    return memberIds.some(id => String(id) === String(currentUser._id));
  };

  const canDeleteProject = (projectObj) => {
    return isOwner(projectObj);
  };

  const canDeleteTask = (projectObj) => {
    return isOwner(projectObj);
  };

  const canModifyTask = (projectObj) => {
    return isMember(projectObj);
  };

  return (
    <AppContext.Provider value={{
      users,
      currentUser,
      login,
      signup,
      logout,
      projects,
      activeProject,
      setActiveProject,
      tasks,
      activeReminders,
      loading,
      error,
      fetchProjects,
      fetchActiveReminders,
      fetchTasks,
      createProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      fetchTimeLogs,
      addTimeLog,
      fetchNotes,
      addNote,
      fetchTaskReminders,
      addReminder,
      resolveReminder,
      fetchTaskHistory,
      fetchUserEngagement,
      
      // Timer
      activeTimerTask,
      activeTimerSeconds,
      startTimer,
      pauseTimer,
      discardTimer,
      
      // Permissions
      isOwner,
      isMember,
      canDeleteProject,
      canDeleteTask,
      canModifyTask
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
