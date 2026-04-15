import logging
from datetime import datetime
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from django.core.files.base import ContentFile

try:
    import cv2
    import numpy as np
    _CV2_AVAILABLE = True
except ImportError:
    _CV2_AVAILABLE = False
    cv2 = None
    np = None

logger = logging.getLogger(__name__)

# Global registry for active detection sessions
_active_detectors = {}


class PPEDetector:
    # Exact class names from the trained PPE model
    PPE_CLASSES = {
        0: 'Fall-Detected',
        1: 'Gloves',
        2: 'Goggles',
        3: 'Hardhat',
        4: 'Ladder',
        5: 'Mask',
        6: 'NO-Gloves',
        7: 'NO-Goggles',
        8: 'NO-Hardhat',
        9: 'NO-Mask',
        10: 'NO-Safety Vest',
        11: 'Person',
        12: 'Safety Cone',
        13: 'Safety Vest',
    }
    VIOLATION_CLASSES = {'Fall-Detected', 'NO-Gloves', 'NO-Goggles', 'NO-Hardhat', 'NO-Mask', 'NO-Safety Vest'}

    def __init__(self, model_path='weights/ppe_yolov8.pt', confidence_threshold=0.5):
        self.model_path = model_path
        self.confidence_threshold = confidence_threshold
        self.model = None
        self.channel_layer = get_channel_layer()
        self._running = False
        self._load_model()

    def _load_model(self):
        try:
            from ultralytics import YOLO
            import os
            if os.path.exists(self.model_path):
                self.model = YOLO(self.model_path)
                logger.info(f"Loaded YOLOv8 model from {self.model_path}")
            else:
                logger.warning(f"Model not found at {self.model_path}. Using mock detector.")
                self.model = None
        except ImportError:
            logger.warning("ultralytics not available. Using mock detector.")
            self.model = None
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            self.model = None

    def process_frame(self, frame, camera_obj):
        if self.model is None:
            return self._mock_detection(frame, camera_obj)

        violations = []
        try:
            # Run with low threshold to reliably detect Person
            all_results = self.model(frame, conf=0.3)

            # Person-first: skip frame if no person is visible
            person_detected = any(
                self.PPE_CLASSES.get(int(box.cls[0])) == 'Person'
                for result in all_results
                for box in result.boxes
            )
            if not person_detected:
                return []

            # Only look for violations at the configured confidence threshold
            for result in all_results:
                for box in result.boxes:
                    if float(box.conf[0]) < self.confidence_threshold:
                        continue
                    class_idx = int(box.cls[0])
                    cls_name = self.PPE_CLASSES.get(class_idx) or result.names.get(class_idx, '')
                    if cls_name in self.VIOLATION_CLASSES:
                        confidence = float(box.conf[0])
                        bbox = box.xyxy[0].tolist()
                        violation = self._save_violation(frame, bbox, camera_obj, cls_name, confidence)
                        if violation:
                            self._broadcast_violation(violation)
                            violations.append(violation)
        except Exception as e:
            logger.error(f"Error processing frame: {e}")
        return violations

    def _mock_detection(self, frame, camera_obj):
        """Mock detection for testing without a real model."""
        import random
        if random.random() < 0.02:  # 2% chance per frame
            violation_types = ['no-helmet', 'no-vest']
            ppe_type = random.choice(violation_types)
            confidence = random.uniform(0.6, 0.95)
            bbox = [100, 100, 300, 400]
            violation = self._save_violation(frame, bbox, camera_obj, ppe_type, confidence)
            if violation:
                self._broadcast_violation(violation)
                return [violation]
        return []

    def _save_violation(self, frame, bbox, camera_obj, cls_name, confidence):
        try:
            from apps.violations.models import Violation
            from apps.notifications.models import Notification
            from apps.users.models import CustomUser

            # Encode frame as JPEG if cv2 is available
            filename = f"violation_{camera_obj.id}_{datetime.now().strftime('%Y%m%d_%H%M%S_%f')}.jpg"

            violation = Violation.objects.create(
                camera=camera_obj,
                ppe_type=cls_name,
                confidence=confidence,
                bbox={'x1': bbox[0], 'y1': bbox[1], 'x2': bbox[2], 'y2': bbox[3]},
                zone=camera_obj.zone,
            )

            if _CV2_AVAILABLE and frame is not None:
                _, buffer = cv2.imencode('.jpg', frame)
                image_data = ContentFile(buffer.tobytes())
                violation.snapshot.save(filename, image_data)
                violation.save()

            # Create notifications for all safety officers and admins
            recipients = CustomUser.objects.filter(
                role__in=['admin', 'safety_officer'], is_active=True
            )
            for user in recipients:
                Notification.objects.create(
                    violation=violation,
                    recipient=user,
                    message=(
                        f"PPE Violation detected: {cls_name} at {camera_obj.zone} "
                        f"(Camera: {camera_obj.name})"
                    ),
                )

            logger.info(f"Violation saved: {cls_name} at {camera_obj.zone}")
            return violation
        except Exception as e:
            logger.error(f"Error saving violation: {e}")
            return None

    def _broadcast_violation(self, violation):
        try:
            async_to_sync(self.channel_layer.group_send)(
                "violations_live",
                {
                    "type": "violation_detected",
                    **violation.to_ws_dict(),
                    "violation_id": violation.id,
                }
            )
        except Exception as e:
            logger.error(f"Error broadcasting violation: {e}")

    def start_stream(self, camera_obj):
        """Process RTSP stream for a camera in a background thread."""
        import threading
        self._running = True

        from apps.violations.models import DetectionSession
        session = DetectionSession.objects.create(
            camera=camera_obj,
            model_version='yolov8' if self.model else 'mock',
        )

        def process():
            cap = None
            frame_count = 0
            violation_count = 0
            try:
                if _CV2_AVAILABLE:
                    cap = cv2.VideoCapture(camera_obj.rtsp_url)
                else:
                    cap = None
                if cap and not cap.isOpened():
                    logger.warning(
                        f"Cannot open stream for camera {camera_obj.name}. Running mock mode."
                    )
                    cap = None

                while self._running and camera_obj.is_detecting:
                    # Refresh camera state from DB periodically
                    if frame_count % 50 == 0:
                        camera_obj.refresh_from_db()

                    if cap and cap.isOpened():
                        ret, frame = cap.read()
                        if not ret:
                            logger.warning(f"Failed to read frame from {camera_obj.name}")
                            break
                    else:
                        # Mock frame for testing
                        if np is not None:
                            frame = np.zeros((480, 640, 3), dtype=np.uint8)
                        else:
                            frame = None
                        import time
                        time.sleep(0.1)  # Simulate ~10 fps

                    frame_count += 1
                    violations = self.process_frame(frame, camera_obj)
                    violation_count += len(violations)

                    if frame_count % 100 == 0:
                        session.total_frames = frame_count
                        session.total_violations = violation_count
                        session.save(update_fields=['total_frames', 'total_violations'])
            except Exception as e:
                logger.error(f"Stream processing error for {camera_obj.name}: {e}")
            finally:
                if cap:
                    cap.release()
                from django.utils import timezone
                session.ended_at = timezone.now()
                session.total_frames = frame_count
                session.save()

        thread = threading.Thread(target=process, daemon=True)
        thread.start()
        return thread

    def stop(self):
        self._running = False
