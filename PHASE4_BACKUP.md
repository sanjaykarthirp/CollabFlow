# CollabFlow - Phase 4 Release Backup Documentation

This document logs the codebase status, active configurations, schemas, and endpoints at the completion of **Phase 4 (Advanced Task Management)**.

---

## 🎯 Completed Features

* **JWT User Authentication**: Secure password hashing with `bcryptjs` and session tokens issued using `jsonwebtoken`.
* **Workspace Isolation**: Multi-tenant workspace separation. Each workspace has members with distinct roles.
* **Project Management Boards**: Projects mapped to specific workspaces, detailing description, deadlines, priority levels, and manager roles.
* **Advanced Task Workflows**: Full task management supporting title, description, status columns, priorities (Low, Medium, High, Critical), assignee bindings, and subtask checklists.
* **Activity Timeline Tracking**: Automated logging inside the task document to track changes such as task creation, status transitions, priority shifts, assignments, deletions, and restorations.
* **Task Comments**: Inside-card conversations enabling team members to add, view, and delete their own messages.
* **Soft Deletions**: Restorable deleted states using `deleted: true`.
* **Dynamic KPIs Grid**: 5-column dashboard indicators calculating Total, Completed, Pending, Overdue, and Critical task counts.
* **Gemini AI Integration**: Project summary and status reports generated directly from project boards using the Gemini API.

---

## 🏗️ Current Schemas

### User Schema (`server/models/User.js`)
* `name`: String (Required)
* `email`: String (Required, Unique)
* `password`: String (Required, Hashed)
* `role`: String (Enum: `['Super Admin', 'Project Manager', 'Team Member']`, Default: `'Team Member'`)
* `avatar`: String
* `verified`: Boolean (Default: `false`)

### Workspace Schema (`server/models/Workspace.js`)
* `name`: String (Required)
* `description`: String
* `owner`: ObjectId (Ref: User)
* `members`: Array of `{ user: ObjectId, role: String }`

### Project Schema (`server/models/Project.js`)
* `name`: String (Required)
* `description`: String
* `priority`: String (Enum: `['Low', 'Medium', 'High']`, Default: `'Medium'`)
* `status`: String (Enum: `['Planning', 'Active', 'Paused', 'Completed', 'Archived']`, Default: `'Planning'`)
* `startDate`: Date
* `endDate`: Date
* `workspace`: ObjectId (Ref: Workspace, Required)
* `manager`: ObjectId (Ref: User, Required)

### Task Schema (`server/models/Task.js`)
* `title`: String (Required)
* `description`: String
* `status`: String (Enum: `['Backlog', 'To Do', 'In Progress', 'Review', 'Completed']`, Default: `'Backlog'`)
* `priority`: String (Enum: `['Low', 'Medium', 'High', 'Critical']`, Default: `'Medium'`)
* `dueDate`: Date
* `assignee`: ObjectId (Ref: User)
* `creator`: ObjectId (Ref: User, Required)
* `project`: ObjectId (Ref: Project, Required)
* `workspace`: ObjectId (Ref: Workspace, Required)
* `subtasks`: Array of `{ title: String, completed: Boolean }`
* `comments`: Array of `{ user: ObjectId, comment: String, timestamp: Date }`
* `activityLogs`: Array of `{ action: String, user: ObjectId, timestamp: Date }`
* `deleted`: Boolean (Default: `false`)

---

## 🌐 Current Routes & Existing APIs

### Authentication (`/api/auth`)
* `POST /api/auth/register` — Create new credentials
* `POST /api/auth/login` — Log in and receive JWT token
* `GET /api/auth/me` — Retrieve active session profile
* `PUT /api/auth/profile` — Update user name, email, or password

### Workspace (`/api/workspaces`)
* `POST /api/workspaces` — Initialize workspace
* `GET /api/workspaces` — Fetch user memberships list
* `GET /api/workspaces/:id` — Load settings details
* `PUT /api/workspaces/:id` — Edit workspace description/parameters
* `POST /api/workspaces/:id/members` — Invite user email to workspace roster
* `DELETE /api/workspaces/:id/members/:userId` — Revoke user membership
* `GET /api/workspaces/:id/metrics` — Aggregate project and task statuses

### Projects (`/api/projects`)
* `POST /api/projects` — Create project board
* `GET /api/projects` — Get projects list in active workspace
* `GET /api/projects/:id` — Load detailed settings
* `PUT /api/projects/:id` — Update status, priority, dates, or manager
* `DELETE /api/projects/:id` — Soft-delete project board and its tasks

### Tasks (`/api/tasks`)
* `POST /api/tasks` — Create task card (saves initial log)
* `GET /api/tasks` — Search, filter, and paginate tasks
* `GET /api/tasks/:id` — Fetch task details with comments & timelines
* `PUT /api/tasks/:id` — Update task details and log events
* `DELETE /api/tasks/:id` — Soft delete task (`deleted: true`)
* `PATCH /api/tasks/:id/restore` — Restore task (`deleted: false`)
* `POST /api/tasks/:id/comments` — Post comment subdocument
* `DELETE /api/tasks/:id/comments/:commentId` — Delete comment (author check)

### Gemini AI Assistant (`/api/ai`)
* `POST /api/ai/project-summary/:projectId` — Generate AI status report

---

## ⚠️ Known Issues

* **Socket.io Real-Time Synchronization**: Sockets are configured in server settings, but frontend sync components will be fully styled and activated during Phase 6. Currently, components use standard state updates and manual polling handles refreshes.
* **Local Storage Fallback for File Uploads**: If Cloudinary credentials are not defined in `.env`, uploaded file links default to local uploads directory (`/server/uploads`), which is not persistent in ephemeral containers.

---

## 🗺️ Future Roadmap

1. **Phase 5: Kanban Board**: Implement interactive drag-and-drop dashboard routing, status boards, and global filtering.
2. **Phase 6: Real-Time Collaboration**: Deploy Socket.io rooms to broadcast live cursor indicators, task movements, and chat replies.
3. **Phase 7: Advanced Analytics**: Aggregate workload tracking and velocity trends using Recharts.
4. **Phase 8: File Management System**: Configure Cloudinary attachment previews.
5. **Phase 9: PDF & CSV Reports**: Style custom workspace summaries.
6. **Phase 10: Admin Control Panel**: Super Admin panel to oversee workspace limits and user rosters.
7. **Phase 11: AI Productivity Engine**: Predictive risk indicators and auto-sprint planning models.
