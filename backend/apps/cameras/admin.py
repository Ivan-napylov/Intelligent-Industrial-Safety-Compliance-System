from django.contrib import admin
from .models import Camera


@admin.register(Camera)
class CameraAdmin(admin.ModelAdmin):
    list_display = ['name', 'zone', 'location', 'is_active', 'is_detecting', 'created_at']
    list_filter = ['is_active', 'is_detecting', 'zone']
