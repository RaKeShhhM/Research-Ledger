# Deployment Guide — Research Ledger

This guide provides step-by-step instructions for deploying the entire Research Ledger application (React frontend, Node/Express backend, Python/FastAPI AI Service, and MongoDB database) using free tier options.

```mermaid
flowchart TD
    client[React Client\nDeployed to Vercel/Render] -- Requests --> server[Node/Express Server\nDeployed to Render Web Service]
    server -- Database Operations --> mongo[(MongoDB Atlas\nCloud Database)]
    server -- Streaming Requests --> ai[FastAPI AI Service\nDeployed to Render with Docker]
    ai -- Embeddings API --> hf[(Hugging Face\nInference API)]
    ai -- LLM Calls --> groq[(Groq)]
    ai -- Searches --> tavily[(Tavily)]
```

---

## Prerequisites

Before starting, obtain your free accounts and API keys:
1. **Groq API Key:** [Groq Console](https://console.groq.com/) (Free fast inference)
2. **Tavily API Key:** [Tavily](https://tavily.com/) (Free 1,000 search queries/month)
3. **MongoDB Atlas URI:** [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (Free shared database)
4. **Hugging Face API Key (Highly Recommended for Render):** [Hugging Face](https://huggingface.co/) (Free Inference API token to prevent out-of-memory errors on Render)

---

## 1. Deploying the AI Service (Python/FastAPI)

Because this service utilizes ChromaDB, deploying via **Docker** on Render is the most reliable method. It automatically manages dependencies (such as C++ compilation for `hnswlib` and SQLite versions).

### Steps on Render:
1. Log in to [Render](https://render.com/).
2. Click **New +** and select **Web Service**.
3. Connect your Git repository.
4. Set the following details:
   - **Name:** `ai-service`
   - **Environment:** `Docker` (Render detects the `Dockerfile` we created in `ai-service/` directory)
   - **Root Directory:** `ai-service` *(Important: Point this to the python folder)*
5. Click **Advanced** to add Environment Variables:
   - `GROQ_API_KEY`: *[Your Groq API key]*
   - `TAVILY_API_KEY`: *[Your Tavily API key]*
   - `HUGGINGFACE_API_KEY`: *[Your Hugging Face API key]*
6. Click **Create Web Service**.

> [!TIP]
> **Preventing OOM (Out Of Memory) Crashes:**
> Render's free tier provides 512MB RAM. Running the local `sentence-transformers` model downloads PyTorch (~1GB) and loads it into memory, which typically causes crashes.
> Setting the `HUGGINGFACE_API_KEY` tells the application to offload the embedding generation to the free Hugging Face API instead of running it locally.
> To keep the Docker image size small and speed up the deployment, you can comment out `sentence-transformers` in `ai-service/requirements.txt` before pushing to Git.

---

## 2. Deploying the Express Server (Node/Express via Docker)

To run Puppeteer successfully on Render, the Express server must be deployed using **Docker** so that all system-level dependencies for Chromium are correctly installed.

### Steps on Render:
1. Click **New +** and select **Web Service**.
2. Connect your Git repository.
3. Set the following details:
   - **Name:** `research-ledger-server`
   - **Environment:** `Docker` (Render detects the `Dockerfile` we created in the `server/` directory)
   - **Root Directory:** `server` *(Important: Point this to the server folder)*
4. Click **Advanced** to add Environment Variables:
   - `PORT`: `5000` (Render will override this, but standard Express should accept `process.env.PORT`)
   - `MONGO_URI`: *[Your MongoDB Atlas Connection String]*
   - `JWT_SECRET`: *[Any long random string for securing tokens]*
   - `AI_SERVICE_URL`: *[URL of the deployed AI Service from Step 1, e.g., `https://ai-service.onrender.com`]*
5. Click **Create Web Service**.

---

## 3. Deploying the Frontend (React + Vite)

The client can be deployed easily on **Vercel** or **Render Static Sites**. Vercel is recommended for fast static hosting.

### Option A: Vercel (Recommended)
1. Go to [Vercel](https://vercel.com/) and click **Add New** > **Project**.
2. Select your repository.
3. Configure the project:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client` *(Important: Point this to the client folder)*
4. Under **Environment Variables**, add:
   - `VITE_API_URL`: *[URL of the deployed Node/Express server, e.g., `https://research-ledger-server.onrender.com`]*
5. Click **Deploy**.

### Option B: Render (Static Site)
1. Click **New +** on Render and select **Static Site**.
2. Connect your repository.
3. Set:
   - **Name:** `research-ledger-client`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
4. Add environment variables:
   - `VITE_API_URL`: *[URL of the deployed Node/Express server]*
5. Click **Create Static Site**.

---

## Local vs. Cloud Deployment Configuration Summary

| Environment Variable | Local Value | Cloud (Render/Vercel) Value |
|---|---|---|
| **AI_SERVICE_URL** (Server) | `http://localhost:8000` | Deployed FastAPI Service URL |
| **VITE_API_URL** (Client) | `http://localhost:5000` | Deployed Express Server URL |
| **HUGGINGFACE_API_KEY** (AI Service) | (Optional) | **Required** (highly recommended for Free Tier memory optimization) |
