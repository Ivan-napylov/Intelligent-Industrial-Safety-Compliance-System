import logging
from django.conf import settings

logger = logging.getLogger(__name__)

# Global active detectors registry
_active_detectors = {}


def start_detection(camera_id):
    """Start PPE detection for a camera."""
    from apps.cameras.models import Camera
    from .detector import PPEDetector

    try:
        camera = Camera.objects.get(id=camera_id)
        if camera_id in _active_detectors:
            logger.info(f"Detection already running for camera {camera_id}")
            return

        detector = PPEDetector(
            model_path=settings.AI_MODEL_PATH,
            confidence_threshold=settings.AI_CONFIDENCE_THRESHOLD,
        )
        thread = detector.start_stream(camera)
        _active_detectors[camera_id] = {'detector': detector, 'thread': thread}
        logger.info(f"Started detection for camera {camera.name}")
    except Exception as e:
        logger.error(f"Error starting detection for camera {camera_id}: {e}")


def stop_detection(camera_id):
    """Stop PPE detection for a camera."""
    if camera_id in _active_detectors:
        detector_info = _active_detectors.pop(camera_id)
        detector_info['detector'].stop()
        logger.info(f"Stopped detection for camera {camera_id}")
    else:
        logger.warning(f"No active detection found for camera {camera_id}")
