import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { ProjectList } from './components/ProjectList';
import { TaskDashboard } from './components/TaskDashboard';
import { ReminderPane } from './components/ReminderPane';
import { TaskModal } from './components/TaskModal';
import { Login } from './components/Login';
import { EngagementDashboard } from './components/EngagementDashboard';

// Clear out boilerplate App.css styling clashes
import './App.css';

const MainAppContent = () => {
  const { currentUser } = useApp();
  const [showReminders, setShowReminders] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [currentView, setCurrentView] = useState('projects'); // 'projects' or 'engagement'

  const handleSelectTask = (task) => {
    setSelectedTask(task);
  };

  if (!currentUser) {
    return <Login />;
  }

  return (
    <div className="app-container">
      {/* Header Bar */}
      <Header 
        currentView={currentView}
        onChangeView={setCurrentView}
        onToggleReminders={() => setShowReminders(!showReminders)} 
        showReminders={showReminders} 
      />

      {/* Main layout */}
      <div className="main-content">
        {currentView === 'projects' ? (
          <>
            {/* Sidebar project explorer */}
            <ProjectList />

            {/* Workspace task panels */}
            <TaskDashboard onSelectTask={handleSelectTask} />
          </>
        ) : (
          <EngagementDashboard onSelectTask={handleSelectTask} />
        )}

        {/* Drawer for reminders */}
        {showReminders && (
          <ReminderPane 
            onClose={() => setShowReminders(false)} 
            onSelectTask={handleSelectTask}
          />
        )}
      </div>

      {/* Popups & Modals */}
      {selectedTask && (
        <TaskModal 
          task={selectedTask} 
          onClose={() => setSelectedTask(null)} 
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
