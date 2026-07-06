from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime

class SearchRequest(BaseModel):
    q: str
    limit: Optional[int] = 5

class PlaceResult(BaseModel):
    display_name: str
    lat: float
    lon: float
    importance: float
    type: str
    boundingbox: List[float]

class AnalysisPreviewRequest(BaseModel):
    lat: float
    lon: float
    zoom_level: Optional[str] = "city-wide"

class AnalysisPreviewResponse(BaseModel):
    center: Dict[str, float]
    bbox: Dict[str, float]
    area_km2: float

class AnalyzeRequest(BaseModel):
    lat: Optional[float] = None
    lon: Optional[float] = None
    location_name: Optional[str] = None
    zoom_level: Optional[str] = "city-wide"
    date_before: Optional[str] = None
    date_after: Optional[str] = None

class AnalysisResponse(BaseModel):
    jobId: str
    status: str
    progress: int
    data: Optional[Dict[str, Any]] = None

class TTSRequest(BaseModel):
    text: str
    lang: Optional[str] = "en"

class TTSResponse(BaseModel):
    format: str
    audio_base64: str

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(__import__('uuid').uuid4()))
    session_id: str
    role: str
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ChatRequest(BaseModel):
    session_id: str
    message: str
    context: Optional[Dict[str, Any]] = None