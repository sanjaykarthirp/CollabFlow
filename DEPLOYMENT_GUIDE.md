# CollabFlow Production Deployment Guide

This document outlines the step-by-step procedure to deploy the CollabFlow team collaboration platform to production environments.

---

## 🏗️ Deployment Architecture

CollabFlow is structured as a decoupled full-stack application:
1. **Frontend**: React.js (Vite) client, optimized as a static asset bundle. Recommended hosts: **Vercel**, **Netlify**, or **AWS S3/CloudFront**.
2. **Backend**: Node.js & Express server. Recommended hosts: **Render**, **Railway**, **Heroku**, or **AWS ECS/App Runner**.
3. **Database**: Managed **MongoDB Atlas** shared cluster.
4. **Real-time Channel**: **Socket.io** web sockets. Ensure server settings support WebSocket transport bindings without routing issues.

---

## 🗄️ Step 1: Database Setup (MongoDB Atlas)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free shared cluster (e.g., M0 Tier).
3. Under **Database Access**, create a user account with read/write privileges.
4. Under **Network Access**, allow access from all IPs (`0.0.0.0/0`) or whitelist your hosting provider's IP range.
5. Copy your connection string from **Connect > Drivers** (select Node.js). It looks like:
   `mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/collabflow?retryWrites=true&w=majority`

---

## 🌐 Step 2: Backend Environment Variables

In your hosting dashboard (Render, Railway, Heroku), configure the following environment settings:

| Variable Name | Description | Value Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Production tag | `production` |
| `PORT` | Listening API port | `5000` (automatically set by most hosts) |
| `MONGODB_URI` | MongoDB Connection String | `mongodb+srv://...` |
| `JWT_SECRET` | Secret token encryption key | `your_cryptographic_secure_hash` |
| `GEMINI_API_KEY` | Google Gemini API Key | `AIzaSy...` (optional fallback simulation triggers if empty) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Cloud Identifier | `collabflow-cloud` (optional local disk fallback if empty) |
| `CLOUDINARY_API_KEY` | Cloudinary API Key | `1234567890` |
| `CLOUDINARY_API_SECRET` | Cloudinary Secure Hash | `abcde12345...` |

---

## 🚀 Step 3: Backend Production Build

Most platforms auto-detect Node.js entry coordinates. If configuring manually:

1. **Build Command**: `npm install`
2. **Start Command**: `node server.js` inside the `server/` directory.

### Express Static Uploads Folder
If Cloudinary is not configured, uploads are stored locally inside `server/uploads`. In containerized environments (like Heroku), local storage is ephemeral. In production, **always configure Cloudinary** to guarantee file persistence.

---

## 💻 Step 4: Frontend Static Bundle Build

Configure the following environment variables in your frontend host dashboard prior to compiling the assets:

| Variable Name | Description | Value Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Route coordinates pointing to backend API | `https://collabflow-api.onrender.com/api` |
| `VITE_SOCKET_URL` | Coordinates pointing to socket server | `https://collabflow-api.onrender.com` |

Compile the static bundle:

1. Navigate to the client folder and run:
   ```bash
   npm install
   npm run build
   ```
2. The compilation generates the static assets inside `client/dist/`.
3. Deploy the contents of the `dist/` directory to Vercel/Netlify. Ensure **URL rewriting rules** are configured to support SPA client routing.
   * **Vercel (`vercel.json`)**:
     ```json
     {
       "rewrites": [
         { "source": "/(.*)", "destination": "/index.html" }
       ]
     }
     ```
   * **Netlify (`_redirects`)**:
     ```text
     /*   /index.html   200
     ```

---

## ⚡ Step 5: Socket.io Production Considerations

1. **WebSocket Transports**: The client is configured to initialize sockets using WebSockets exclusively:
   ```javascript
   const newSocket = io(socketUrl, {
     transports: ['websocket'],
     upgrade: false
   });
   ```
   Ensure your API server hosting does not block WebSocket handshakes or load-balance sessions without sticky sessions activated.
2. **CORS Configuration**: The server has CORS wildcard origins configured:
   ```javascript
   app.use(cors({
     origin: '*',
     methods: ['GET', 'POST', 'PUT', 'DELETE'],
     credentials: true
   }));
   ```
   In strict production environments, update the origin inside `server.js` to whitelist your frontend URL exclusively.
