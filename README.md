# Productivity Management System (PMS)

A lightweight, minimalist, multi-tenant productivity application built to track projects, manage tasks, log work timings, and schedule dependency reminders.

---

## 🚀 Architecture & Tech Stack

The system is structured as a full-stack architecture:
1. **Frontend**: Vite + React client styled with clean, custom Vanilla CSS focusing on a premium, light & minimalist aesthetic.
2. **Backend**: Express + Node.js REST API handling controllers, permission guards, and audit trail records.
3. **Database**: MongoDB containerized via Docker with persistent volume mounting.

```
+-------------------------------------------------------------+
|                     Vite + React Client                     |
+-------------------------------------------------------------+
                               |
                               | (HTTP requests + x-user-id)
                               v
+-------------------------------------------------------------+
|                     Express API Server                      |
+-------------------------------------------------------------+
                               |
                               | (Mongoose ODM)
                               v
+-------------------------------------------------------------+
|                     MongoDB Container                       |
+-------------------------------------------------------------+
```

---

## ✨ Core Features

*   **Credentials Authentication**: Email & password authentication with login and registration screens. Sessions persist using `localStorage`.
*   **Scoped Projects & Permissions**: Assign team members during project creation. Multi-tenant guards restrict project views and task actions (only the project owner can delete tasks/projects).
*   **Color-Coded Project Types**: Categorize projects into `Personal`, `Office`, `Freelance`, `Open Source`, `Community`, or `Others` with colored badges displaying on the sidebar.
*   **Dual Dashboard Views**: Toggle between a drag-and-drop **Kanban Board** and a structured spreadsheet-style **List View**.
*   **Task Engagement Dashboard**: Select a team member and a date to view a chronological timeline of their updates (⏱️ work time logs, 💬 comments, 🔄 audit logs) with quick-access modal links.
*   **Split-Pane Task Modals**:
    *   *Left Pane (Task Control)*: Edit details, manage task blocker dependencies, log time with a live stopwatch or manual inputs, and post comment notes.
    *   *Right Pane (Audit & Reminders)*: Browse task audit logs and schedule follow-up or blocker alarm reminders.

---

## 🛠️ How to Run Locally

### Option 1: Unified Docker Compose (Recommended)
You can boot the entire stack (Database, API, and Client) with a single command:
```bash
docker-compose up --build -d
```
Access the services:
*   **Frontend Client**: [http://localhost](http://localhost) (port 80)
*   **Backend API**: [http://localhost:5001](http://localhost:5001)
*   **MongoDB**: `mongodb://localhost:27017`

To shut down the stack:
```bash
docker-compose down
```

### Option 2: Local Development Setup (Manual)
For local development with hot-reloading:

1.  **Launch Database**:
    ```bash
    docker-compose up -d mongodb
    ```
2.  **Start Backend API**:
    ```bash
    cd backend
    npm install
    npm run dev
    ```
3.  **Start Frontend Client**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

---

## 📦 Docker Hub Automation (`Makefile`)

A root `Makefile` is configured to build, tag, and publish images to Docker Hub under the username `supermario64bit`.

Ensure you are logged into Docker Hub locally:
```bash
docker login -u supermario64bit
```

Run automation targets:
*   **Build, tag, and push everything**: `make`
*   **Build images**: `make build`
*   **Tag images**: `make tag`
*   **Push images to Docker Hub**: `make push`
*   **Clear local Docker images**: `make clean`

---

## 🌐 Production Deployment

For remote deployments, use the production compose configuration which pulls pre-built images from Docker Hub and references configuration values from a `.env` file:

1.  **Setup Environment Variables**:
    ```bash
    cp .env.example .env
    ```
    Open `.env` and adjust the production ports (e.g. `FRONTEND_PORT`, `BACKEND_PORT`, `MONGO_PORT`) and specify your image release `TAG`.
2.  **Launch Containers**:
    ```bash
    docker-compose -f docker-compose.prod.yml up -d
    ```
3.  **Stop Containers**:
    ```bash
    docker-compose -f docker-compose.prod.yml down
    ```
