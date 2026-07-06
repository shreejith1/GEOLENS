import httpx
import logging
from typing import List, Dict, Optional, Tuple
from datetime import datetime, timedelta
import numpy as np
from sentinelhub import (
    SHConfig,
    CRS,
    BBox,
    DataCollection,
    SentinelHubRequest,
    MimeType,
    bbox_to_dimensions,
    SentinelHubCatalog
)
import os

logger = logging.getLogger(__name__)

class GeospatialService:
    def __init__(self):
        self.nominatim_url = "https://nominatim.openstreetmap.org/search"
        
        # Sentinel Hub configuration
        self.sh_client_id = os.getenv('SH_CLIENT_ID')
        self.sh_client_secret = os.getenv('SH_CLIENT_SECRET')
        self.fallback_mode = os.getenv('SENTINEL_FALLBACK', 'false').lower() == 'true'
        
        self.sh_config = None
        if self.sh_client_id and self.sh_client_secret:
            try:
                self.sh_config = SHConfig()
                self.sh_config.sh_client_id = self.sh_client_id
                self.sh_config.sh_client_secret = self.sh_client_secret
                logger.info("Sentinel Hub configured successfully")
            except Exception as e:
                logger.warning(f"Sentinel Hub configuration failed: {e}")
                self.sh_config = None
        else:
            logger.warning("Sentinel Hub credentials not found")

    async def geocode_location(self, query: str) -> Optional[Dict]:
        """Geocode a location using Nominatim"""
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(
                    self.nominatim_url,
                    params={
                        'q': query,
                        'format': 'json',
                        'limit': 1,
                        'addressdetails': 1
                    },
                    headers={'User-Agent': 'GeoLens/1.0'}
                )
                response.raise_for_status()
                results = response.json()
                
                if results:
                    result = results[0]
                    return {
                        'lat': float(result['lat']),
                        'lon': float(result['lon']),
                        'display_name': result['display_name'],
                        'boundingbox': [float(x) for x in result['boundingbox']]
                    }
                return None
        except Exception as e:
            logger.error(f"Geocoding error: {e}")
            return None

    async def search_places(self, query: str, limit: int = 5) -> List[Dict]:
        """Search for places using Nominatim"""
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(
                    self.nominatim_url,
                    params={
                        'q': query,
                        'format': 'json',
                        'limit': limit,
                        'addressdetails': 1
                    },
                    headers={'User-Agent': 'GeoLens/1.0'}
                )
                response.raise_for_status()
                results = response.json()
                
                places = []
                for result in results:
                    places.append({
                        'display_name': result['display_name'],
                        'lat': float(result['lat']),
                        'lon': float(result['lon']),
                        'importance': float(result.get('importance', 0.5)),
                        'type': result.get('type', 'unknown'),
                        'boundingbox': [float(x) for x in result['boundingbox']]
                    })
                
                return places
        except Exception as e:
            logger.error(f"Search error: {e}")
            return []

    def calculate_bbox(self, lat: float, lon: float, zoom_level: str = "city-wide") -> Dict:
        """Calculate bounding box based on zoom level"""
        # Buffer in degrees
        zoom_buffers = {
            "neighborhood": 0.01,
            "district": 0.03,
            "city-wide": 0.1,
            "regional": 0.3,
            "large-region": 0.5
        }
        
        buffer = zoom_buffers.get(zoom_level, 0.1)
        
        bbox = {
            'north': lat + buffer,
            'south': lat - buffer,
            'east': lon + buffer,
            'west': lon - buffer
        }
        
        # Calculate approximate area in km²
        lat_km = 111.0
        lon_km = 111.0 * np.cos(np.radians(lat))
        area_km2 = (2 * buffer * lat_km) * (2 * buffer * lon_km)
        
        return {
            'bbox': bbox,
            'area_km2': round(area_km2, 2),
            'buffer_deg': buffer
        }

    def find_cloud_free_dates(self, bbox: BBox, days_back: int = 90) -> Tuple[str, str]:
        """Find cloud-free dates using Sentinel Hub Catalog"""
        try:
            if not self.sh_config:
                # Return sample dates in fallback mode
                date_after = (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d')
                date_before = (datetime.now() - timedelta(days=365)).strftime('%Y-%m-%d')
                return date_before, date_after
            
            catalog = SentinelHubCatalog(config=self.sh_config)
            
            end_date = datetime.now()
            start_date = end_date - timedelta(days=days_back)
            
            # Search for images
            search_iterator = catalog.search(
                DataCollection.SENTINEL2_L2A,
                bbox=bbox,
                time=(start_date.strftime('%Y-%m-%d'), end_date.strftime('%Y-%m-%d')),
                filter="eo:cloud_cover < 20",
                fields={'include': ['id', 'properties.datetime', 'properties.eo:cloud_cover'], 'exclude': []}
            )
            
            results = list(search_iterator)
            
            if len(results) >= 2:
                # Get two dates with least cloud cover
                sorted_results = sorted(results, key=lambda x: x['properties']['eo:cloud_cover'])
                date_after = sorted_results[0]['properties']['datetime'][:10]
                date_before = sorted_results[-1]['properties']['datetime'][:10]
            else:
                # Fallback to default dates
                date_after = (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d')
                date_before = (datetime.now() - timedelta(days=365)).strftime('%Y-%m-%d')
            
            return date_before, date_after
            
        except Exception as e:
            logger.warning(f"Error finding cloud-free dates: {e}")
            # Return reasonable defaults
            date_after = (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d')
            date_before = (datetime.now() - timedelta(days=365)).strftime('%Y-%m-%d')
            return date_before, date_after

    def get_satellite_image(self, bbox: BBox, date: str, resolution: int = 10) -> Optional[np.ndarray]:
        """Fetch satellite imagery from Sentinel Hub"""
        try:
            if not self.sh_config or self.fallback_mode:
                # Return synthetic fallback image
                size = (512, 512, 3)
                return np.random.randint(0, 255, size, dtype=np.uint8)
            
            evalscript = """
            //VERSION=3
            function setup() {
                return {
                    input: ["B04", "B03", "B02"],
                    output: { bands: 3 }
                };
            }
            function evaluatePixel(sample) {
                return [2.5 * sample.B04, 2.5 * sample.B03, 2.5 * sample.B02];
            }
            """
            
            request = SentinelHubRequest(
                evalscript=evalscript,
                input_data=[
                    SentinelHubRequest.input_data(
                        data_collection=DataCollection.SENTINEL2_L2A,
                        time_interval=(date, date),
                    )
                ],
                responses=[SentinelHubRequest.output_response('default', MimeType.PNG)],
                bbox=bbox,
                size=bbox_to_dimensions(bbox, resolution=resolution),
                config=self.sh_config
            )
            
            images = request.get_data()
            if images and len(images) > 0:
                return images[0]
            
            return None
            
        except Exception as e:
            logger.error(f"Error fetching satellite image: {e}")
            return None

    def calculate_ndvi(self, red_band: np.ndarray, nir_band: np.ndarray) -> Dict:
        """Calculate NDVI from red and NIR bands"""
        try:
            # Avoid division by zero
            denominator = nir_band + red_band
            ndvi = np.where(
                denominator != 0,
                (nir_band - red_band) / denominator,
                0
            )
            
            # Calculate statistics
            stats = {
                'mean': float(np.mean(ndvi)),
                'std': float(np.std(ndvi)),
                'min': float(np.min(ndvi)),
                'max': float(np.max(ndvi)),
                'median': float(np.median(ndvi))
            }
            
            return {
                'ndvi_array': ndvi,
                'stats': stats
            }
        except Exception as e:
            logger.error(f"Error calculating NDVI: {e}")
            return None

    def get_ndvi_data(self, bbox: BBox, date: str, resolution: int = 10) -> Optional[Dict]:
        """Fetch NDVI data from Sentinel Hub"""
        try:
            if not self.sh_config or self.fallback_mode:
                # Return synthetic NDVI
                size = (256, 256)
                ndvi_array = np.random.uniform(-0.5, 0.8, size)
                return {
                    'ndvi_array': ndvi_array,
                    'stats': {
                        'mean': float(np.mean(ndvi_array)),
                        'std': float(np.std(ndvi_array)),
                        'min': float(np.min(ndvi_array)),
                        'max': float(np.max(ndvi_array)),
                        'median': float(np.median(ndvi_array))
                    }
                }
            
            evalscript = """
            //VERSION=3
            function setup() {
                return {
                    input: ["B04", "B08"],
                    output: { bands: 1, sampleType: "FLOAT32" }
                };
            }
            function evaluatePixel(sample) {
                let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
                return [ndvi];
            }
            """
            
            request = SentinelHubRequest(
                evalscript=evalscript,
                input_data=[
                    SentinelHubRequest.input_data(
                        data_collection=DataCollection.SENTINEL2_L2A,
                        time_interval=(date, date),
                    )
                ],
                responses=[SentinelHubRequest.output_response('default', MimeType.TIFF)],
                bbox=bbox,
                size=bbox_to_dimensions(bbox, resolution=resolution),
                config=self.sh_config
            )
            
            data = request.get_data()
            if data and len(data) > 0:
                ndvi_array = data[0][:, :, 0]
                return {
                    'ndvi_array': ndvi_array,
                    'stats': {
                        'mean': float(np.mean(ndvi_array)),
                        'std': float(np.std(ndvi_array)),
                        'min': float(np.min(ndvi_array)),
                        'max': float(np.max(ndvi_array)),
                        'median': float(np.median(ndvi_array))
                    }
                }
            
            return None
            
        except Exception as e:
            logger.error(f"Error fetching NDVI data: {e}")
            return None
