from django.db import models
from apps.cameras.models import Camera
from apps.users.models import CustomUser


class Violation(models.Model):
    PPE_TYPES = [
        ('Fall-Detected', 'Fall Detected'),
        ('Gloves', 'Gloves'),
        ('Goggles', 'Goggles'),
        ('Hardhat', 'Hardhat'),
        ('Ladder', 'Ladder'),
        ('Mask', 'Mask'),
        ('NO-Gloves', 'No Gloves'),
        ('NO-Goggles', 'No Goggles'),
        ('NO-Hardhat', 'No Hardhat'),
        ('NO-Mask', 'No Mask'),
        ('NO-Safety Vest', 'No Safety Vest'),
        ('Person', 'Person'),
        ('Safety Cone', 'Safety Cone'),
        ('Safety Vest', 'Safety Vest'),
    ]
    camera = models.ForeignKey(Camera, on_delete=models.CASCADE, related_name='violations')
    ppe_type = models.CharField(choices=PPE_TYPES, max_length=50)
    confidence = models.FloatField()
    snapshot = models.ImageField(upload_to='violations/%Y/%m/%d/', blank=True, null=True)
    bbox = models.JSONField(default=dict)
    zone = models.CharField(max_length=100)
    detected_at = models.DateTimeField(auto_now_add=True)
    is_reviewed = models.BooleanField(default=False)
    reviewed_by = models.ForeignKey(
        CustomUser,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_violations',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'violations'
        ordering = ['-detected_at']

    def __str__(self):
        return f"{self.ppe_type} at {self.zone} - {self.detected_at}"

    def to_ws_dict(self):
        return {
            'id': self.id,
            'camera_id': self.camera_id,
            'camera_name': self.camera.name,
            'ppe_type': self.ppe_type,
            'zone': self.zone,
            'confidence': self.confidence,
            'snapshot_url': self.snapshot.url if self.snapshot else None,
            'timestamp': self.detected_at.isoformat(),
        }


class DetectionSession(models.Model):
    camera = models.ForeignKey(Camera, on_delete=models.CASCADE, related_name='sessions')
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    total_frames = models.IntegerField(default=0)
    total_violations = models.IntegerField(default=0)
    model_version = models.CharField(max_length=50, default='yolov8')
    fps = models.FloatField(null=True, blank=True)

    class Meta:
        db_table = 'detection_sessions'
        ordering = ['-started_at']

    def __str__(self):
        return f"Session for {self.camera.name} - {self.started_at}"
