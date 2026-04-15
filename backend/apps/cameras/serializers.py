from rest_framework import serializers
from .models import Camera


class CameraSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    violations_count = serializers.SerializerMethodField()

    class Meta:
        model = Camera
        fields = ['id', 'name', 'rtsp_url', 'stream_url', 'zone', 'location', 'is_active',
                  'is_detecting', 'created_by', 'created_by_name',
                  'violations_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}".strip() or obj.created_by.username
        return None

    def get_violations_count(self, obj):
        return obj.violations.count()


class CameraCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Camera
        fields = ['name', 'rtsp_url', 'stream_url', 'zone', 'location', 'is_active']
