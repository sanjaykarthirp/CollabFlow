# CollabFlow - Phase 4 Rollback & Restoration Guide

Follow these steps to restore the codebase to the stable **Phase 4 (Advanced Task Management)** milestone.

---

## ↩️ Rollback Instructions

### Option A: Using Git Tags (Recommended)
If you are working inside the active repository directory:

1. Stash or discard any uncommitted files:
   ```bash
   git reset --hard HEAD
   git clean -df
   ```

2. Checkout the tagged release:
   ```bash
   git checkout phase4-stable
   ```

---

### Option B: Restoring from the ZIP Archive
If you need to deploy from the zip archive:

1. Create a clean workspace folder:
   ```bash
   mkdir CollabFlow_Restore
   cd CollabFlow_Restore
   ```

2. Extract `CollabFlow_Phase4_Backup.zip` into the folder:
   * **Windows (PowerShell)**:
     ```powershell
     Expand-Archive -Path ..\backup\CollabFlow_Phase4_Backup.zip -DestinationPath .
     ```
   * **Linux/macOS**:
     ```bash
     unzip ../backup/CollabFlow_Phase4_Backup.zip -d .
     ```

---

## 🗄️ Database Seeding & Reset

To align the MongoDB Atlas or local database tables with the clean Phase 4 seed data (re-creating the updated user credentials `@collabflow.com`, workspace layouts, and default projects):

1. Navigate to the project root and run:
   ```bash
   node server/resetDb.js
   ```
2. The database output should display:
   ```
   Connecting to database...
   MongoDB Connected: <cluster_address>
   Found 7 collections. Dropping...
   Database dropped successfully. Bootstrapping seed data...
   Users created: admin@collabflow.com, pm@collabflow.com, dev@collabflow.com (all password: "123456")
   Workspace created: "Global Engineering & Design"
   Projects created: "CollabFlow SaaS Platform", "Mobile App Redesign"
   Tasks successfully seeded.
   Reseed completed successfully!
   ```

---

## 🛠️ Dependency Installation

If you are restoring to a fresh system or a container instance, clean and reinstall package trees:

```bash
# Clean lockfiles and modules
rm -rf node_modules package-lock.json
rm -rf client/node_modules client/package-lock.json
rm -rf server/node_modules server/package-lock.json

# Trigger clean monorepo install
npm run install-all
```

---

## 🚀 Running the Servers

Create or copy `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/collabflow
JWT_SECRET=collabflow_secret_key_change_me_in_production
```

Concurrently run both servers from the root workspace:

```bash
npm run dev
```

* **Frontend**: http://localhost:5173
* **Backend API**: http://localhost:5000
* **API Health Check**: http://localhost:5000/api/health
