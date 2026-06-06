import express from 'express';
import { User, Project, Task, TimeLog, Note, Reminder, TaskHistory } from './models.js';

const router = express.Router();

// Helper middleware to check if user header is present
const requireAuth = (req, res, next) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: 'Authentication required. x-user-id header is missing.' });
  }
  req.userId = userId;
  next();
};

// ==========================================
// USER ROUTES & SEEDING
// ==========================================


// Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}).select('-password'); // Exclude password from general listings
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth: Sign Up
router.post('/auth/signup', async (req, res) => {
  try {
    const { name, email, password, avatar } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password, // Direct storage for prototype simplicity
      avatar: avatar || initials || 'US'
    });

    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth: Login
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// PROJECT ROUTES
// ==========================================

// Get all visible projects (where user is owner or member)
router.get('/projects', requireAuth, async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [
        { owner: req.userId },
        { members: req.userId }
      ]
    }).populate('owner members');
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a Project
router.post('/projects', requireAuth, async (req, res) => {
  try {
    const { name, description, members, type } = req.body;
    const project = await Project.create({
      name,
      description,
      type: type || 'Personal',
      owner: req.userId,
      members: members || []
    });
    const populated = await Project.findById(project._id).populate('owner members');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a Project (Only owner can delete)
router.delete('/projects/:id', requireAuth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Authorization Check: Must be project owner
    if (project.owner.toString() !== req.userId) {
      return res.status(403).json({ error: 'Forbidden. Only the project owner can delete this project.' });
    }

    // Delete tasks, history, notes, timelogs, reminders associated with this project
    const tasks = await Task.find({ project: project._id });
    const taskIds = tasks.map(t => t._id);
    
    await Task.deleteMany({ project: project._id });
    await TimeLog.deleteMany({ task: { $in: taskIds } });
    await Note.deleteMany({ task: { $in: taskIds } });
    await Reminder.deleteMany({ task: { $in: taskIds } });
    await TaskHistory.deleteMany({ task: { $in: taskIds } });
    await Project.findByIdAndDelete(project._id);

    res.json({ message: 'Project and all associated items deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// TASK ROUTES
// ==========================================

// Get tasks for a project
router.get('/tasks', requireAuth, async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json({ error: 'projectId is required' });
    }

    // Verify user is owner or member of project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (project.owner.toString() !== req.userId && !project.members.includes(req.userId)) {
      return res.status(403).json({ error: 'Forbidden. You do not have access to this project.' });
    }

    const tasks = await Task.find({ project: projectId }).populate('assignee dependencies');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a Task
router.post('/tasks', requireAuth, async (req, res) => {
  try {
    const { project: projectId, title, description, status, priority, assignee, dependencies } = req.body;
    
    // Verify user is owner or member of project
    const projectObj = await Project.findById(projectId);
    if (!projectObj) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (projectObj.owner.toString() !== req.userId && !projectObj.members.includes(req.userId)) {
      return res.status(403).json({ error: 'Forbidden. You do not have permission to add tasks to this project.' });
    }

    const task = await Task.create({
      project: projectId,
      title,
      description: description || '',
      status: status || 'todo',
      priority: priority || 'medium',
      assignee: assignee || null,
      dependencies: dependencies || []
    });

    const creator = await User.findById(req.userId);
    const creatorName = creator ? creator.name : 'Unknown User';

    // Log History
    await TaskHistory.create({
      task: task._id,
      user: req.userId,
      action: 'create',
      details: `Task created by ${creatorName}`
    });

    const populated = await Task.findById(task._id).populate('assignee dependencies');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update a Task details (with history logging)
router.put('/tasks/:id', requireAuth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Verify user belongs to the project
    const projectObj = await Project.findById(task.project);
    if (!projectObj) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (projectObj.owner.toString() !== req.userId && !projectObj.members.includes(req.userId)) {
      return res.status(403).json({ error: 'Forbidden. You do not have permission to modify tasks in this project.' });
    }

    const { title, description, status, priority, assignee, dependencies } = req.body;
    const modifier = await User.findById(req.userId);
    const modifierName = modifier ? modifier.name : 'Unknown User';

    const historyLogs = [];

    // Track status change
    if (status !== undefined && status !== task.status) {
      historyLogs.push(`Status changed from '${task.status}' to '${status}'`);
      task.status = status;
    }

    // Track title change
    if (title !== undefined && title !== task.title) {
      historyLogs.push(`Title renamed to "${title}"`);
      task.title = title;
    }

    // Track description change
    if (description !== undefined && description !== task.description) {
      historyLogs.push(`Description updated`);
      task.description = description;
    }

    // Track priority change
    if (priority !== undefined && priority !== task.priority) {
      historyLogs.push(`Priority changed from '${task.priority}' to '${priority}'`);
      task.priority = priority;
    }

    // Track assignee change
    if (assignee !== undefined && String(assignee) !== String(task.assignee)) {
      if (assignee) {
        const newUser = await User.findById(assignee);
        const newUserName = newUser ? newUser.name : 'Unknown User';
        historyLogs.push(`Assigned to ${newUserName}`);
      } else {
        historyLogs.push(`Assignee removed`);
      }
      task.assignee = assignee || null;
    }

    // Track dependencies change
    if (dependencies !== undefined) {
      const oldDeps = task.dependencies.map(d => d.toString());
      const newDeps = dependencies.map(d => d.toString());
      
      const added = newDeps.filter(d => !oldDeps.includes(d));
      const removed = oldDeps.filter(d => !newDeps.includes(d));

      for (const addId of added) {
        const addedTask = await Task.findById(addId);
        const addedTitle = addedTask ? addedTask.title : 'Unknown Task';
        historyLogs.push(`Added dependency on task: "${addedTitle}"`);
      }

      for (const rmId of removed) {
        const removedTask = await Task.findById(rmId);
        const removedTitle = removedTask ? removedTask.title : 'Unknown Task';
        historyLogs.push(`Removed dependency on task: "${removedTitle}"`);
      }
      task.dependencies = dependencies;
    }

    await task.save();

    // Write all tracked changes to TaskHistory
    for (const detail of historyLogs) {
      await TaskHistory.create({
        task: task._id,
        user: req.userId,
        action: 'update',
        details: `${detail} (by ${modifierName})`
      });
    }

    const populated = await Task.findById(task._id).populate('assignee dependencies');
    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a Task (Only Project Owner can delete)
router.delete('/tasks/:id', requireAuth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const projectObj = await Project.findById(task.project);
    if (!projectObj) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Auth check: Only owner of the project can delete tasks
    if (projectObj.owner.toString() !== req.userId) {
      return res.status(403).json({ error: 'Forbidden. Only the project owner can delete tasks.' });
    }

    // Remove this task from any other tasks' dependency list
    await Task.updateMany(
      { dependencies: task._id },
      { $pull: { dependencies: task._id } }
    );

    // Delete associated timelogs, comments, reminders, and history
    await TimeLog.deleteMany({ task: task._id });
    await Note.deleteMany({ task: task._id });
    await Reminder.deleteMany({ task: task._id });
    await TaskHistory.deleteMany({ task: task._id });
    
    await Task.findByIdAndDelete(task._id);

    res.json({ message: 'Task and related items deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// AUDIT LOG HISTORY ROUTE
// ==========================================

// Get history logs for a task
router.get('/tasks/:id/history', requireAuth, async (req, res) => {
  try {
    const history = await TaskHistory.find({ task: req.params.id })
      .populate('user')
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// TIME LOG ROUTES
// ==========================================

// Get task time logs
router.get('/tasks/:id/timelogs', requireAuth, async (req, res) => {
  try {
    const logs = await TimeLog.find({ task: req.params.id }).populate('user').sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a time log
router.post('/tasks/:id/timelogs', requireAuth, async (req, res) => {
  try {
    const { durationMinutes, description } = req.body;
    if (!durationMinutes || durationMinutes <= 0) {
      return res.status(400).json({ error: 'Valid durationMinutes is required' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const log = await TimeLog.create({
      task: req.params.id,
      user: req.userId,
      durationMinutes,
      description: description || ''
    });

    const logger = await User.findById(req.userId);
    const loggerName = logger ? logger.name : 'Unknown User';

    const hours = Math.floor(durationMinutes / 60);
    const mins = durationMinutes % 60;
    const durStr = `${hours > 0 ? `${hours}h ` : ''}${mins}m`;

    // Log History
    await TaskHistory.create({
      task: req.params.id,
      user: req.userId,
      action: 'timelog',
      details: `Logged ${durStr} of work: "${description || 'No description'}" (by ${loggerName})`
    });

    const populated = await TimeLog.findById(log._id).populate('user');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// NOTE (COMMENT) ROUTES
// ==========================================

// Get task notes
router.get('/tasks/:id/notes', requireAuth, async (req, res) => {
  try {
    const notes = await Note.find({ task: req.params.id }).populate('user').sort({ createdAt: 1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a note
router.post('/tasks/:id/notes', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const note = await Note.create({
      task: req.params.id,
      user: req.userId,
      content
    });

    const author = await User.findById(req.userId);
    const authorName = author ? author.name : 'Unknown User';

    // Log History
    await TaskHistory.create({
      task: req.params.id,
      user: req.userId,
      action: 'note',
      details: `Added note: "${content.length > 30 ? content.substring(0, 30) + '...' : content}" (by ${authorName})`
    });

    const populated = await Note.findById(note._id).populate('user');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// REMINDER ROUTES
// ==========================================

// Get active (unresolved) reminders for the current user
router.get('/reminders', requireAuth, async (req, res) => {
  try {
    const reminders = await Reminder.find({
      user: req.userId,
      isResolved: false
    }).populate({
      path: 'task',
      populate: { path: 'project' }
    }).sort({ triggerTime: 1 });

    res.json(reminders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get reminders for a task
router.get('/tasks/:id/reminders', requireAuth, async (req, res) => {
  try {
    const reminders = await Reminder.find({ task: req.params.id }).populate('user').sort({ triggerTime: 1 });
    res.json(reminders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a reminder to a task
router.post('/tasks/:id/reminders', requireAuth, async (req, res) => {
  try {
    const { message, triggerTime, type } = req.body;
    if (!message || !triggerTime) {
      return res.status(400).json({ error: 'Message and triggerTime are required' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const reminder = await Reminder.create({
      task: req.params.id,
      user: req.userId,
      message,
      triggerTime: new Date(triggerTime),
      type: type || 'general'
    });

    const creator = await User.findById(req.userId);
    const creatorName = creator ? creator.name : 'Unknown User';

    // Log History
    await TaskHistory.create({
      task: req.params.id,
      user: req.userId,
      action: 'reminder',
      details: `Scheduled a reminder for ${new Date(triggerTime).toLocaleString()}: "${message}" (by ${creatorName})`
    });

    const populated = await Reminder.findById(reminder._id).populate('user');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resolve a reminder
router.put('/reminders/:id/resolve', requireAuth, async (req, res) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    reminder.isResolved = true;
    await reminder.save();

    const resolver = await User.findById(req.userId);
    const resolverName = resolver ? resolver.name : 'Unknown User';

    // Log History on the task
    await TaskHistory.create({
      task: reminder.task,
      user: req.userId,
      action: 'reminder_resolve',
      details: `Reminder resolved: "${reminder.message}" (by ${resolverName})`
    });

    res.json(reminder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// USER ENGAGEMENT ROUTE
// ==========================================

// Get user engagements for a specific date (filtered by projects visible to requester)
router.get('/users/:id/engagement', requireAuth, async (req, res) => {
  try {
    const { date } = req.query; // YYYY-MM-DD format
    if (!date) {
      return res.status(400).json({ error: 'date query parameter is required (YYYY-MM-DD)' });
    }
    const targetUserId = req.params.id;

    // Boundary range: start of that day (00:00:00) to end of day (23:59:59.999)
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch history, notes, and timelogs for this user within the date range
    const [history, notes, timelogs] = await Promise.all([
      TaskHistory.find({ user: targetUserId, createdAt: { $gte: startOfDay, $lte: endOfDay } })
        .populate({ path: 'task', populate: { path: 'project' } })
        .lean(),
      Note.find({ user: targetUserId, createdAt: { $gte: startOfDay, $lte: endOfDay } })
        .populate({ path: 'task', populate: { path: 'project' } })
        .lean(),
      TimeLog.find({ user: targetUserId, createdAt: { $gte: startOfDay, $lte: endOfDay } })
        .populate({ path: 'task', populate: { path: 'project' } })
        .lean(),
    ]);

    // Process and group by task
    const engagementsByTask = {};

    const getOrCreateTaskGroup = (taskObj) => {
      if (!taskObj) return null;
      const taskId = taskObj._id.toString();
      if (!engagementsByTask[taskId]) {
        engagementsByTask[taskId] = {
          task: {
            _id: taskObj._id,
            title: taskObj.title,
            status: taskObj.status,
            project: taskObj.project ? {
              _id: taskObj.project._id,
              name: taskObj.project.name,
            } : null,
          },
          history: [],
          notes: [],
          timelogs: [],
        };
      }
      return engagementsByTask[taskId];
    };

    history.forEach(item => {
      const group = getOrCreateTaskGroup(item.task);
      if (group) {
        group.history.push({
          _id: item._id,
          action: item.action,
          details: item.details,
          createdAt: item.createdAt,
        });
      }
    });

    notes.forEach(item => {
      const group = getOrCreateTaskGroup(item.task);
      if (group) {
        group.notes.push({
          _id: item._id,
          content: item.content,
          createdAt: item.createdAt,
        });
      }
    });

    timelogs.forEach(item => {
      const group = getOrCreateTaskGroup(item.task);
      if (group) {
        group.timelogs.push({
          _id: item._id,
          durationMinutes: item.durationMinutes,
          description: item.description,
          createdAt: item.createdAt,
        });
      }
    });

    // Multi-tenant permission guard: Filter visible projects
    const visibleProjects = await Project.find({
      $or: [
        { owner: req.userId },
        { members: req.userId }
      ]
    }).select('_id');
    const visibleProjectIds = visibleProjects.map(p => p._id.toString());

    // Filter grouped results
    const filteredResult = Object.values(engagementsByTask).filter(group => {
      const project = group.task.project;
      if (!project) return false;
      return visibleProjectIds.includes(project._id.toString());
    });

    res.json(filteredResult);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
