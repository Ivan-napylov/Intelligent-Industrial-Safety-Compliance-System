from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    violation_details = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ['id', 'violation', 'violation_details', 'message', 'is_read', 'sent_at', 'read_at']
        read_only_fields = ['id', 'sent_at']

    def get_violation_details(self, obj):
        return {
            'id': obj.violation.id,
            'ppe_type': obj.violation.ppe_type,
            'zone': obj.violation.zone,
            'detected_at': obj.violation.detected_at.isoformat(),
            'camera_name': obj.violation.camera.name,
        }
