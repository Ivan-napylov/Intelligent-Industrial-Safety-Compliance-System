from django.db import models
from apps.users.models import CustomUser


class Camera(models.Model):
    name = models.CharField(max_length=100)
    rtsp_url = models.CharField(max_length=255)
    stream_url = models.CharField(max_length=500, blank=True, default='',
                                  help_text='HTTP URL for browser preview, e.g. http://ip:8080/video')
    zone = models.CharField(max_length=100)
    location = models.CharField(max_length=200)
    is_active = models.BooleanField(default=True)
    is_detecting = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        CustomUser, on_delete=models.SET_NULL, null=True, related_name='cameras'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'cameras'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.zone})"
