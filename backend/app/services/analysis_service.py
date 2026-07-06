import numpy as np
import cv2
import base64
import logging
from typing import Dict, Optional, List
from PIL import Image
import io
from shapely.geometry import shape, mapping
from shapely import geometry
import json

logger = logging.getLogger(__name__)

class AnalysisService:
    def __init__(self):
        self.model_loaded = False
        # Note: U-Net model would be loaded here in production
        # For MVP, we'll use simple change detection
        
    def detect_changes_simple(self, img_before: np.ndarray, img_after: np.ndarray, threshold: float = 30) -> np.ndarray:
        """Simple change detection using absolute difference"""
        try:
            # Convert to grayscale
            if len(img_before.shape) == 3:
                gray_before = cv2.cvtColor(img_before, cv2.COLOR_RGB2GRAY)
            else:
                gray_before = img_before
                
            if len(img_after.shape) == 3:
                gray_after = cv2.cvtColor(img_after, cv2.COLOR_RGB2GRAY)
            else:
                gray_after = img_after
            
            # Calculate absolute difference
            diff = cv2.absdiff(gray_before, gray_after)
            
            # Apply threshold
            _, mask = cv2.threshold(diff, threshold, 255, cv2.THRESH_BINARY)
            
            # Apply morphological operations to clean up
            kernel = np.ones((5, 5), np.uint8)
            mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
            mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
            
            return mask
            
        except Exception as e:
            logger.error(f"Change detection error: {e}")
            # Return empty mask on error
            return np.zeros(img_before.shape[:2], dtype=np.uint8)

    def detect_changes_unet(self, img_before: np.ndarray, img_after: np.ndarray) -> np.ndarray:
        """U-Net based change detection (stub for now)"""
        # In production, this would use a trained U-Net model
        # For now, fall back to simple detection
        return self.detect_changes_simple(img_before, img_after)

    def array_to_base64(self, arr: np.ndarray, format: str = 'JPEG') -> str:
        """Convert numpy array to base64 string"""
        try:
            # Ensure uint8
            if arr.dtype != np.uint8:
                if arr.max() <= 1.0:
                    arr = (arr * 255).astype(np.uint8)
                else:
                    arr = arr.astype(np.uint8)
            
            # Resize if too large to reduce payload
            from PIL import Image as PILImage
            if len(arr.shape) == 2:
                img = PILImage.fromarray(arr, mode='L')
            else:
                img = PILImage.fromarray(arr, mode='RGB')
            
            # Resize to max 512x512 to reduce size
            max_size = 512
            if max(img.size) > max_size:
                ratio = max_size / max(img.size)
                new_size = tuple(int(dim * ratio) for dim in img.size)
                img = img.resize(new_size, PILImage.Resampling.LANCZOS)
            
            # Convert to base64 with compression
            buffer = io.BytesIO()
            if format == 'JPEG':
                img.save(buffer, format='JPEG', quality=70, optimize=True)
            else:
                img.save(buffer, format=format, optimize=True)
            buffer.seek(0)
            img_base64 = base64.b64encode(buffer.read()).decode('utf-8')
            
            return f"data:image/{format.lower()};base64,{img_base64}"
            
        except Exception as e:
            logger.error(f"Error converting array to base64: {e}")
            return ""

    def mask_to_polygons(self, mask: np.ndarray, bbox: Dict, min_area: int = 100) -> Dict:
        """Convert change mask to GeoJSON polygons"""
        try:
            # Find contours
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            features = []
            h, w = mask.shape
            
            for contour in contours:
                area = cv2.contourArea(contour)
                if area < min_area:
                    continue
                
                # Simplify contour
                epsilon = 0.01 * cv2.arcLength(contour, True)
                approx = cv2.approxPolyDP(contour, epsilon, True)
                
                # Convert pixel coordinates to lat/lon
                coords = []
                for point in approx:
                    x, y = point[0]
                    lon = bbox['west'] + (x / w) * (bbox['east'] - bbox['west'])
                    lat = bbox['north'] - (y / h) * (bbox['north'] - bbox['south'])
                    coords.append([lon, lat])
                
                # Close the polygon
                if len(coords) > 2:
                    coords.append(coords[0])
                    
                    feature = {
                        'type': 'Feature',
                        'geometry': {
                            'type': 'Polygon',
                            'coordinates': [coords]
                        },
                        'properties': {
                            'area_pixels': int(area),
                            'change_detected': True
                        }
                    }
                    features.append(feature)
            
            geojson = {
                'type': 'FeatureCollection',
                'features': features
            }
            
            return geojson
            
        except Exception as e:
            logger.error(f"Error converting mask to polygons: {e}")
            return {'type': 'FeatureCollection', 'features': []}

    def calculate_change_statistics(self, mask: np.ndarray) -> Dict:
        """Calculate statistics from change mask"""
        try:
            total_pixels = mask.size
            changed_pixels = np.count_nonzero(mask)
            change_percentage = (changed_pixels / total_pixels) * 100 if total_pixels > 0 else 0
            
            return {
                'total_pixels': int(total_pixels),
                'changed_pixels': int(changed_pixels),
                'change_percentage': round(change_percentage, 2),
                'unchanged_pixels': int(total_pixels - changed_pixels)
            }
        except Exception as e:
            logger.error(f"Error calculating statistics: {e}")
            return {
                'total_pixels': 0,
                'changed_pixels': 0,
                'change_percentage': 0,
                'unchanged_pixels': 0
            }

    def colorize_ndvi(self, ndvi_array: np.ndarray) -> np.ndarray:
        """Colorize NDVI array for visualization"""
        try:
            # Normalize to 0-255
            ndvi_normalized = ((ndvi_array + 1) / 2 * 255).astype(np.uint8)
            
            # Apply colormap - use JET which goes from red (low) to green/blue (high)
            colored = cv2.applyColorMap(ndvi_normalized, cv2.COLORMAP_JET)
            colored = cv2.cvtColor(colored, cv2.COLOR_BGR2RGB)
            
            return colored
        except Exception as e:
            logger.error(f"Error colorizing NDVI: {e}")
            # Return a fallback colored image
            h, w = ndvi_array.shape
            fallback = np.zeros((h, w, 3), dtype=np.uint8)
            fallback[:,:,1] = ndvi_normalized  # Green channel
            return fallback

    def create_ndvi_difference(self, ndvi_before: np.ndarray, ndvi_after: np.ndarray) -> np.ndarray:
        """Create NDVI difference visualization"""
        try:
            diff = ndvi_after - ndvi_before
            
            # Normalize to 0-255
            diff_normalized = ((diff + 1) / 2 * 255).astype(np.uint8)
            
            # Apply colormap - use JET
            colored = cv2.applyColorMap(diff_normalized, cv2.COLORMAP_JET)
            colored = cv2.cvtColor(colored, cv2.COLOR_BGR2RGB)
            
            return colored
        except Exception as e:
            logger.error(f"Error creating NDVI difference: {e}")
            h, w = ndvi_before.shape if len(ndvi_before.shape) == 2 else (256, 256)
            fallback = np.zeros((h, w, 3), dtype=np.uint8)
            return fallback

    def generate_fallback_data(self, bbox: Dict) -> Dict:
        """Generate synthetic fallback data for demo purposes"""
        logger.info("Generating fallback data")
        
        # Create synthetic images
        size = (512, 512, 3)
        img_before = np.random.randint(50, 150, size, dtype=np.uint8)
        img_after = np.random.randint(50, 150, size, dtype=np.uint8)
        
        # Add some "changes"
        for _ in range(5):
            x = np.random.randint(0, 400)
            y = np.random.randint(0, 400)
            img_after[y:y+100, x:x+100] = np.random.randint(180, 255)
        
        # Detect changes
        mask = self.detect_changes_simple(img_before, img_after, threshold=25)
        
        # Generate NDVI data
        ndvi_before = np.random.uniform(0.2, 0.7, (256, 256))
        ndvi_after = np.random.uniform(0.1, 0.6, (256, 256))
        
        return {
            'img_before': img_before,
            'img_after': img_after,
            'mask': mask,
            'ndvi_before': ndvi_before,
            'ndvi_after': ndvi_after
        }
