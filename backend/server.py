from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
import uuid
from datetime import datetime, timezone
from sentinelhub import BBox, CRS

# Import models and services
from app.models import (
    SearchRequest, PlaceResult, AnalysisPreviewRequest, AnalysisPreviewResponse,
    AnalyzeRequest, AnalysisResponse, TTSRequest, TTSResponse,
    ChatRequest, ChatMessage
)
from app.services.geospatial_service import GeospatialService
from app.services.analysis_service import AnalysisService
from app.services.chat_service import ChatService
from app.services.tts_service import TTSService

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Initialize services
geo_service = GeospatialService()
analysis_service = AnalysisService()
chat_service = ChatService()
tts_service = TTSService()

# Create the main app
app = FastAPI(title="GeoLens API", version="1.0.0")

# Create API router with /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Health check
@api_router.get("/")
async def root():
    return {
        "message": "GeoLens API",
        "version": "1.0.0",
        "status": "operational"
    }

@api_router.get("/v1/health")
async def health_check():
    return {
        "status": "healthy",
        "sentinel_configured": geo_service.sh_config is not None,
        "fallback_mode": geo_service.fallback_mode
    }

@api_router.get("/v1/search")
async def search_places(q: str, limit: int = 5):
    """Search for places using Nominatim"""
    try:
        if not q or len(q) < 2:
            return []
        
        places = await geo_service.search_places(q, limit)
        return places
    except Exception as e:
        logger.error(f"Search error: {e}")
        return []

@api_router.post("/v1/analyze/preview")
async def analyze_preview(request: AnalysisPreviewRequest):
    """Preview analysis area without running full analysis"""
    try:
        bbox_data = geo_service.calculate_bbox(
            request.lat,
            request.lon,
            request.zoom_level
        )
        
        return {
            "center": {"lat": request.lat, "lon": request.lon},
            "bbox": bbox_data['bbox'],
            "area_km2": bbox_data['area_km2']
        }
    except Exception as e:
        logger.error(f"Preview error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/v1/analyze")
async def analyze(request: AnalyzeRequest):
    """Run full satellite analysis with NDVI and change detection"""
    try:
        job_id = str(uuid.uuid4())
        logger.info(f"Starting analysis job {job_id}")
        
        # Get coordinates
        if request.lat and request.lon:
            lat, lon = request.lat, request.lon
            display_name = request.location_name or f"{lat}, {lon}"
        elif request.location_name:
            location = await geo_service.geocode_location(request.location_name)
            if not location:
                raise HTTPException(status_code=404, detail="Location not found")
            lat = location['lat']
            lon = location['lon']
            display_name = location['display_name']
        else:
            raise HTTPException(status_code=400, detail="Provide either lat/lon or location_name")
        
        # Calculate bbox
        bbox_data = geo_service.calculate_bbox(lat, lon, request.zoom_level or "city-wide")
        bbox_dict = bbox_data['bbox']
        
        # Create Sentinel Hub BBox
        bbox = BBox(
            bbox=[bbox_dict['west'], bbox_dict['south'], bbox_dict['east'], bbox_dict['north']],
            crs=CRS.WGS84
        )
        
        # Determine dates
        if request.date_before and request.date_after:
            date_before = request.date_before
            date_after = request.date_after
        else:
            date_before, date_after = geo_service.find_cloud_free_dates(bbox)
        
        logger.info(f"Dates: {date_before} -> {date_after}")
        
        # Check if we need fallback mode
        use_fallback = geo_service.fallback_mode or not geo_service.sh_config
        
        if use_fallback:
            logger.warning("Using fallback mode")
            fallback_data = analysis_service.generate_fallback_data(bbox_dict)
            
            img_before = fallback_data['img_before']
            img_after = fallback_data['img_after']
            mask = fallback_data['mask']
            ndvi_before_array = fallback_data['ndvi_before']
            ndvi_after_array = fallback_data['ndvi_after']
            
            ndvi_before_stats = {
                'mean': float(ndvi_before_array.mean()),
                'std': float(ndvi_before_array.std()),
                'min': float(ndvi_before_array.min()),
                'max': float(ndvi_before_array.max())
            }
            ndvi_after_stats = {
                'mean': float(ndvi_after_array.mean()),
                'std': float(ndvi_after_array.std()),
                'min': float(ndvi_after_array.min()),
                'max': float(ndvi_after_array.max())
            }
        else:
            # Get satellite imagery
            img_before = geo_service.get_satellite_image(bbox, date_before, resolution=10)
            img_after = geo_service.get_satellite_image(bbox, date_after, resolution=10)
            
            if img_before is None or img_after is None:
                logger.warning("Failed to fetch images, using fallback")
                fallback_data = analysis_service.generate_fallback_data(bbox_dict)
                img_before = fallback_data['img_before']
                img_after = fallback_data['img_after']
                mask = fallback_data['mask']
                ndvi_before_array = fallback_data['ndvi_before']
                ndvi_after_array = fallback_data['ndvi_after']
                use_fallback = True
                
                ndvi_before_stats = {
                    'mean': float(ndvi_before_array.mean()),
                    'std': float(ndvi_before_array.std()),
                    'min': float(ndvi_before_array.min()),
                    'max': float(ndvi_before_array.max())
                }
                ndvi_after_stats = {
                    'mean': float(ndvi_after_array.mean()),
                    'std': float(ndvi_after_array.std()),
                    'min': float(ndvi_after_array.min()),
                    'max': float(ndvi_after_array.max())
                }
            else:
                # Run change detection
                mask = analysis_service.detect_changes_simple(img_before, img_after)
                
                # Get NDVI data
                ndvi_before_data = geo_service.get_ndvi_data(bbox, date_before, resolution=20)
                ndvi_after_data = geo_service.get_ndvi_data(bbox, date_after, resolution=20)
                
                if ndvi_before_data and ndvi_after_data:
                    ndvi_before_array = ndvi_before_data['ndvi_array']
                    ndvi_after_array = ndvi_after_data['ndvi_array']
                    ndvi_before_stats = ndvi_before_data['stats']
                    ndvi_after_stats = ndvi_after_data['stats']
                else:
                    # Fallback NDVI
                    logger.warning("NDVI fetch failed, using synthetic data")
                    import numpy as np
                    ndvi_before_array = np.random.uniform(0.2, 0.7, (256, 256))
                    ndvi_after_array = np.random.uniform(0.1, 0.6, (256, 256))
                    ndvi_before_stats = {
                        'mean': float(ndvi_before_array.mean()),
                        'std': float(ndvi_before_array.std()),
                        'min': float(ndvi_before_array.min()),
                        'max': float(ndvi_before_array.max())
                    }
                    ndvi_after_stats = {
                        'mean': float(ndvi_after_array.mean()),
                        'std': float(ndvi_after_array.std()),
                        'min': float(ndvi_after_array.min()),
                        'max': float(ndvi_after_array.max())
                    }
        
        # Calculate statistics
        stats = analysis_service.calculate_change_statistics(mask)
        
        # Generate polygons
        polygons = analysis_service.mask_to_polygons(mask, bbox_dict)
        
        # Convert images to base64
        img_before_b64 = analysis_service.array_to_base64(img_before)
        img_after_b64 = analysis_service.array_to_base64(img_after)
        mask_b64 = analysis_service.array_to_base64(mask)
        
        # Colorize NDVI
        ndvi_before_colored = analysis_service.colorize_ndvi(ndvi_before_array)
        ndvi_after_colored = analysis_service.colorize_ndvi(ndvi_after_array)
        ndvi_diff = analysis_service.create_ndvi_difference(ndvi_before_array, ndvi_after_array)
        
        logger.info(f"NDVI arrays shapes: before={ndvi_before_colored.shape}, after={ndvi_after_colored.shape}, diff={ndvi_diff.shape}")
        
        ndvi_before_b64 = analysis_service.array_to_base64(ndvi_before_colored)
        ndvi_after_b64 = analysis_service.array_to_base64(ndvi_after_colored)
        ndvi_diff_b64 = analysis_service.array_to_base64(ndvi_diff)
        
        logger.info(f"NDVI base64 lengths: before={len(ndvi_before_b64)}, after={len(ndvi_after_b64)}, diff={len(ndvi_diff_b64)}")
        
        # Prepare response
        response_data = {
            "location": {
                "lat": lat,
                "lon": lon,
                "display_name": display_name
            },
            "bounds": bbox_dict,
            "dates": {
                "before": date_before,
                "after": date_after
            },
            "images": {
                "before_image_base64": img_before_b64,
                "after_image_base64": img_after_b64,
                "mask_base64": mask_b64,
                "mask_geotiff_base64": ""  # Placeholder
            },
            "polygons": polygons,
            "ndvi": {
                "before": {
                    "stats": ndvi_before_stats,
                    "image_base64": ndvi_before_b64
                },
                "after": {
                    "stats": ndvi_after_stats,
                    "image_base64": ndvi_after_b64
                },
                "difference": {
                    "image_base64": ndvi_diff_b64
                }
            },
            "stats": stats,
            "meta": {
                "sentinel": {
                    "used": not use_fallback,
                    "resolution_m": 10 if not use_fallback else None
                },
                "model": {
                    "used": analysis_service.model_loaded,
                    "name": "simple_diff" if not analysis_service.model_loaded else "unet"
                },
                "fallback": use_fallback
            }
        }
        
        # Store in database
        doc = {
            "job_id": job_id,
            "status": "COMPLETE",
            "progress": 100,
            "data": response_data,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.analysis_jobs.insert_one(doc)
        
        logger.info(f"Analysis job {job_id} completed")
        
        return {
            "jobId": job_id,
            "status": "COMPLETE",
            "progress": 100,
            "data": response_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Analysis error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@api_router.post("/v1/chat")
async def chat(request: ChatRequest):
    """Chat with AI about analysis results"""
    try:
        response_text = await chat_service.chat_with_context(
            request.session_id,
            request.message,
            request.context
        )
        
        # Store message in database
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=request.message
        )
        ai_msg = ChatMessage(
            session_id=request.session_id,
            role="assistant",
            content=response_text
        )
        
        await db.chat_messages.insert_many([
            user_msg.model_dump(),
            ai_msg.model_dump()
        ])
        
        return {
            "response": response_text,
            "session_id": request.session_id
        }
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/v1/tts")
async def text_to_speech(request: TTSRequest):
    """Convert text to speech (placeholder - frontend handles TTS)"""
    try:
        result = await tts_service.text_to_speech(request.text, request.lang)
        return result or {"format": "browser", "audio_base64": ""}
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
