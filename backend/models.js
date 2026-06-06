import mongoose from 'mongoose';

const { Schema } = mongoose;

// User Schema
const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String }
}, { timestamps: true });

// Project Schema
const projectSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  type: { 
    type: String, 
    enum: ['Personal', 'Office', 'Freelance', 'Open Source', 'Community', 'Others'], 
    default: 'Personal' 
  },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

// Task Schema
const taskSchema = new Schema({
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['todo', 'in_progress', 'review', 'done'], 
    default: 'todo' 
  },
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high'], 
    default: 'medium' 
  },
  assignee: { type: Schema.Types.ObjectId, ref: 'User' },
  dependencies: [{ type: Schema.Types.ObjectId, ref: 'Task' }]
}, { timestamps: true });

// TimeLog Schema
const timeLogSchema = new Schema({
  task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  durationMinutes: { type: Number, required: true },
  description: { type: String, default: '' }
}, { timestamps: true });

// Note Schema (Comments)
const noteSchema = new Schema({
  task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true }
}, { timestamps: true });

// Reminder Schema
const reminderSchema = new Schema({
  task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  triggerTime: { type: Date, required: true },
  isResolved: { type: Boolean, default: false },
  type: { 
    type: String, 
    enum: ['general', 'dependency_followup'], 
    default: 'general' 
  }
}, { timestamps: true });

// TaskHistory Schema
const taskHistorySchema = new Schema({
  task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true }, // e.g., 'create', 'update_status', 'update_assignee', etc.
  details: { type: String, required: true }
}, { timestamps: true });

// Export Models
export const User = mongoose.model('User', userSchema);
export const Project = mongoose.model('Project', projectSchema);
export const Task = mongoose.model('Task', taskSchema);
export const TimeLog = mongoose.model('TimeLog', timeLogSchema);
export const Note = mongoose.model('Note', noteSchema);
export const Reminder = mongoose.model('Reminder', reminderSchema);
export const TaskHistory = mongoose.model('TaskHistory', taskHistorySchema);
