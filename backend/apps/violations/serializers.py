from rest_framework import serializers
from .models import Violation, DetectionSession


class ViolationSerializer(serializers.ModelSerializer):
    camera_name = serializers.SerializerMethodField()
    reviewed_by_name = serializers.SerializerMethodField()
    snapshot_url = serializers.SerializerMethodField()

    class Meta:
        model = Violation
        fields = ['id', 'camera', 'camera_name', 'ppe_type', 'confidence',
                  'snapshot', 'snapshot_url', 'bbox', 'zone', 'detected_at',
                  'is_reviewed', 'reviewed_by', 'reviewed_by_name', 'reviewed_at']
        read_only_fields = ['id', 'detected_at', 'reviewed_by', 'reviewed_at']

    def get_camera_name(self, obj):
        return obj.camera.name

    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by:
            return obj.reviewed_by.username
        return None

    def get_snapshot_url(self, obj):
        if obj.snapshot:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.snapshot.url)
        return None


class ViolationStatsSerializer(serializers.Serializer):
    by_type = serializers.DictField()
    by_zone = serializers.DictField()
    by_day = serializers.ListField()
    total = serializers.IntegerField()
    reviewed = serializers.IntegerField()
    unreviewed = serializers.IntegerField()


class DetectionSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetectionSession
        fields = '__all__'
