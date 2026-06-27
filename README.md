# CollabFlow

Enterprise Team Collaboration & Project Management Platform

CollabFlow is an enterprise-grade team collaboration and project management platform inspired by Jira, Monday.com, Linear, and Notion. It empowers organizations to manage workspaces, teams, projects, tasks, real-time communication, and detailed analytics with ease, augmented by AI-powered productivity insights.

---

## Resume Description (Professional SaaS-style)

**CollabFlow – Enterprise Team Collaboration & Project Management Platform**
* Developed a full-stack SaaS collaboration platform using React.js, Node.js, Express.js, and MongoDB.
* Implemented JWT authentication, role-based access control, workspace management, project tracking, and advanced task workflows.
* Built analytics dashboards, reporting modules, and AI-powered project insights using the Gemini API.
* Designed scalable REST APIs and MongoDB schemas supporting teams, projects, tasks, comments, notifications, and activity logs.

---

## Features

* **Secure Authentication & RBAC**: JWT-based session gates with secure token lifecycle management and Role-Based Access Control (Super Admin, Project Manager, Team Member).
* **Workspace Management**: Multi-tenant workspace partitions allowing users to create workspaces, invite members, assign roles, and handle workspace settings.
* **Project Tracking**: Comprehensive project tracking displaying statuses, priority levels, managers, team assignments, progress bars, and analytics charts.
* **Sprint & Task Workflows**: Full task lifecycle CRUD supporting subtask check-lists, comments, priority states, deadlines, and real-time Socket.io state synchronization.
* **Kanban Board**: Drag-and-drop workflow interfaces supporting instant status updates across backlog, to-do, in-progress, and completed columns.
* **Analytics Dashboard**: Rich analytics panels mapping project status distributions, priority levels, task throughput, and workload balances using Recharts components.
* **File Attachments**: File upload handlers powered by Multer with cloud persistence on Cloudinary.
* **Advanced Reporting**: On-demand exports generating CSV logs (via json2csv) and layout-styled PDF summaries (via PDFKit) of workspace metrics.
* **AI project insights**: Contextual sprint summaries, workload assessments, and automated task breakdowns powered by the Gemini API.

---

## Technology Stack

* **Frontend**: React.js (Vite), Tailwind CSS v3, Recharts, Lucide React, Socket.io-client, Axios
* **Backend**: Node.js, Express.js, MongoDB Atlas (Mongoose), Socket.io, PDFKit
* **Services**: Gemini API (AI Insights), Cloudinary (Attachment Hosting)

---

## Getting Started

### Prerequisites

* Node.js (v16+)
* MongoDB (Local instance or MongoDB Atlas cluster connection string)

### Installation

1. Clone or navigate to the repository:
   ```bash
   cd CollabFlow
   ```

2. Install all dependencies for root, client, and server workspaces:
   ```bash
   npm run install-all
   ```

### Configuration

Create a `.env` file in the `server` directory (you can copy from `server/.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/collabflow
JWT_SECRET=collabflow_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
GEMINI_API_KEY=your_gemini_api_key
```

### Running the Application

To run both the backend server and client dev servers concurrently:

```bash
npm run dev
```

* **Frontend Dev Server**: http://localhost:5173
* **Backend Server**: http://localhost:5000
* **API Health Check**: http://localhost:5000/api/health

---

## Seeding Sample Data

On server start, if the database is detected as empty, the application automatically bootstraps mock enterprise workspace records.
* **Admin Login**: `admin@collabflow.com` (Password: `123456`)
* **Manager Login**: `pm@collabflow.com` (Password: `123456`)
* **Developer Login**: `dev@collabflow.com` (Password: `123456`)
