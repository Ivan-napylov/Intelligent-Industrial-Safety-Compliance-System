from rest_framework import serializers
from .models import Report


class ReportSerializer(serializers.ModelSerializer):
    generated_by_name = serializers.SerializerMethodField()
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = ['id', 'title', 'format', 'date_from', 'date_to', 'generated_by',
                  'generated_by_name', 'file', 'download_url', 'generated_at',
                  'filters', 'status']
        read_only_fields = ['id', 'generated_by', 'generated_at', 'status', 'file']

    def get_generated_by_name(self, obj):
        if obj.generated_by:
            return obj.generated_by.username
        return None

    def get_download_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(f'/api/reports/{obj.id}/download/')
        return None


class ReportGenerateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    format = serializers.ChoiceField(choices=['pdf', 'csv'])
    date_from = serializers.DateField()
    date_to = serializers.DateField()
    ppe_type = serializers.CharField(required=False, allow_blank=True)
    camera_id = serializers.IntegerField(required=False, allow_null=True)
    zone = serializers.CharField(required=False, allow_blank=True)
