from django.contrib import admin
from .models import Violation, DetectionSession


@admin.register(Violation)
class ViolationAdmin(admin.ModelAdmin):
    list_display = ['ppe_type', 'camera', 'zone', 'confidence', 'is_reviewed', 'detected_at']
    list_filter = ['ppe_type', 'is_reviewed', 'zone']
    readonly_fields = ['detected_at']


@admin.register(DetectionSession)
class DetectionSessionAdmin(admin.ModelAdmin):
    list_display = ['camera', 'model_version', 'total_frames', 'total_violations', 'started_at']
