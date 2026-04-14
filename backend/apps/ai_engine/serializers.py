from rest_framework import serializers
from .models import SystemSettings


class SystemSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSettings
        fields = [
            'model_version', 'confidence_threshold', 'active_zones',
            'email_notifications', 'ws_notifications', 'updated_at',
        ]
        read_only_fields = ['updated_at']
