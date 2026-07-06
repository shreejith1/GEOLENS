import axios from 'axios';

const API_BASE = process.env.REACT_APP_BACKEND_URL + '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000, // 2 minutes for analysis
  headers: {
    'Content-Type': 'application/json',
  },
});

export const searchPlaces = async (query, limit = 5) => {
  const response = await api.get('/v1/search', {
    params: { q: query, limit }
  });
  return response.data;
};

export const getAnalysisPreview = async (lat, lon, zoomLevel = 'city-wide') => {
  const response = await api.post('/v1/analyze/preview', {
    lat,
    lon,
    zoom_level: zoomLevel
  });
  return response.data;
};

export const runAnalysis = async (params) => {
  const response = await api.post('/v1/analyze', params);
  return response.data;
};

export const sendChatMessage = async (sessionId, message, context = null) => {
  const response = await api.post('/v1/chat', {
    session_id: sessionId,
    message,
    context
  });
  return response.data;
};

export const checkHealth = async () => {
  const response = await api.get('/v1/health');
  return response.data;
};

export default api;
