# Quick Start Guide

Get GatiSutra running in 5 minutes.

## Backend

### Step 1: Setup (2 minutes)

```bash
# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
```

### Step 2: Run (1 minute)

```bash
uvicorn main:app --reload --port 8000
```

✅ Backend running at `http://localhost:8000`

Test it:
```bash
curl http://localhost:8000/api/v1/health
# Should return: {"status": "healthy", "model_loaded": true, ...}
```

---

## Frontend

### Step 1: Setup (1 minute)

```bash
cd GatiSutra_frontend

npm install
# or: bun install

cp .env.example .env.local
```

### Step 2: Run (1 minute)

```bash
npm run dev
# or: bun run dev
```

✅ Frontend running at `http://localhost:5173`

---

## Try It Out

1. **Open browser:** `http://localhost:5173`
2. **Navigate:** Click "Live Stream" in sidebar
3. **Start Camera:** Click "Start Camera" button
4. **Automatic Detection:** Vehicle counting starts automatically once the camera is live
5. **Watch Results:** Real-time traffic analysis appears on the right

---

## Port Issues?

**Backend:**
```bash
# If 8000 is busy, use another port
uvicorn main:app --reload --port 8001

# Update frontend .env.local
VITE_API_BASE_URL=http://localhost:8001
```

**Frontend:**
```bash
# If 5173 is busy, Vite will auto-increment
# Just use the URL shown in terminal
```

---

## Common Issues

| Problem | Solution |
|---------|----------|
| "Module not found" | Run `pip install -r requirements.txt` |
| "Camera permission denied" | Check browser and system permissions |
| "Can't connect to backend" | Check backend is running and .env.local has correct URL |
| "CORS error" | Update `FRONTEND_URL` in backend `.env` |

---

## Next

Read [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) for:
- Full architecture explanation
- API documentation
- Configuration details
- Deployment instructions
- Troubleshooting guide
