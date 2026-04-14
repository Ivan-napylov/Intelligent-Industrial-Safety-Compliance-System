from django.contrib import admin
from .models import SystemSettings


@admin.register(SystemSettings)
class SystemSettingsAdmin(admin.ModelAdmin):
    list_display = ['model_version', 'confidence_threshold', 'email_notifications', 'updated_at']
