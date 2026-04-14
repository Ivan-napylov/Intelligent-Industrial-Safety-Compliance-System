from django.db import models


class SystemSettings(models.Model):
    """Singleton model for system-wide settings."""
    model_version = models.CharField(max_length=50, default='yolov8')
    confidence_threshold = models.FloatField(default=0.5)
    active_zones = models.JSONField(default=list)
    email_notifications = models.BooleanField(default=True)
    ws_notifications = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'system_settings'
        verbose_name_plural = 'System Settings'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(
            pk=1,
            defaults={
                'active_zones': ['Zone A', 'Zone B', 'Zone C', 'Warehouse', 'Production Floor'],
            },
        )
        return obj

    def __str__(self):
        return f"System Settings (model={self.model_version}, threshold={self.confidence_threshold})"
