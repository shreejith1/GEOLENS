# 🌍 GeoLens — A Multi-Modal Earth Analyst

<div align="center">

![GeoLens](https://img.shields.io/badge/GeoLens-Earth%20Intelligence-purple?style=for-the-badge)
[![Python](https://img.shields.io/badge/Python-3.9+-blue?logo=python&logoColor=white)](https://python.org)
[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=black)](https://reactjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

**AI-powered satellite imagery analysis, NDVI vegetation monitoring & land change detection**

</div>

---

## 🚀 Overview

GeoLens is a full-stack geospatial intelligence platform that enables:

- 🛰 Analyze any global location using real satellite imagery  
- 🌱 Compute NDVI for vegetation health monitoring  
- 🔍 Detect land-use changes using computer vision  
- 🗺 Visualize results on interactive maps with overlays  
- 💬 Generate AI-powered explanations of environmental changes  

Built for environmental monitoring, agriculture, urban planning, disaster response, and climate research.

---

## 🏗 Tech Stack

### Frontend
- React 18
- TailwindCSS
- MapLibre GL
- Recharts
- Zustand

### Backend
- FastAPI
- Sentinel Hub SDK
- OpenCV
- NumPy
- Shapely
- MongoDB

### AI Layer
- Gemini 2.5 Pro (via API)

---

## 🔄 How It Works

1. Location search using OpenStreetMap (Nominatim)
2. Fetch Sentinel-2 satellite imagery
3. Compute NDVI:

```
NDVI = (NIR - Red) / (NIR + Red)
```

4. Perform change detection using image differencing
5. Extract change regions as GeoJSON polygons
6. Present analytics + AI summary in a chat interface

---

## 📊 Key Features

- Interactive satellite + hybrid map
- Before / After comparison
- Change mask overlays
- NDVI visualizations with statistics
- AI-powered contextual insights
- Voice input & text-to-speech
- Fallback mode for demo/testing

---

## ⚙️ Environment Setup

### Backend `.env`

```bash
MONGO_URL=mongodb://localhost:27017
DB_NAME=geolens_db
CORS_ORIGINS=*
SH_CLIENT_ID=your_sentinel_client_id
SH_CLIENT_SECRET=your_sentinel_client_secret
EMERGENT_LLM_KEY=your_ai_key
SENTINEL_FALLBACK=false
```

### Frontend `.env`

```bash
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## ▶ Running Locally

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn server:app --reload --port 8001
```

Backend runs at:
http://localhost:8001

API Docs:
http://localhost:8001/docs

---

### Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs at:
http://localhost:3000

---

## 📡 Core API Endpoints

| Method | Endpoint | Description |
|--------|----------|------------|
| GET | /api/v1/health | Health check |
| GET | /api/v1/search | Location search |
| POST | /api/v1/analyze | Full satellite analysis |
| POST | /api/v1/analyze/preview | Bounding box preview |
| POST | /api/v1/chat | AI conversation |

---

## 🌱 NDVI Interpretation

| Range | Meaning |
|-------|---------|
| < 0 | Water / barren land |
| 0.2 – 0.5 | Moderate vegetation |
| > 0.5 | Healthy dense vegetation |

---

## 🚀 Deployment

Frontend:
- Vercel (recommended)

Backend:
- Render
- Docker
- AWS / GCP

Ensure:
- HTTPS enabled
- Proper CORS configuration
- Valid Sentinel Hub credentials

---

## 🛣 Roadmap

- Deep learning (U-Net) change detection
- Multi-date NDVI time-series analysis
- Flood & wildfire detection modules
- Batch regional analysis
- PDF report export
- User authentication & dashboards

---

## 📜 License

MIT License  

Contains modified Copernicus Sentinel data.  
© OpenStreetMap contributors (Nominatim geocoding)

---

<div align="center">

Built for Earth Intelligence 🌍  
Satellite Vision × AI Insight

</div>
