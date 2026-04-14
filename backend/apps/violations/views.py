from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Count
from django.db.models.functions import TruncDate
import django_filters
from .models import Violation, DetectionSession
from .serializers import ViolationSerializer
from apps.users.permissions import IsSafetyOfficerOrAdmin


class ViolationFilter(django_filters.FilterSet):
    date_from = django_filters.DateTimeFilter(field_name='detected_at', lookup_expr='gte')
    date_to = django_filters.DateTimeFilter(field_name='detected_at', lookup_expr='lte')
    ppe_type = django_filters.CharFilter(field_name='ppe_type')
    camera = django_filters.NumberFilter(field_name='camera_id')
    zone = django_filters.CharFilter(field_name='zone', lookup_expr='icontains')
    is_reviewed = django_filters.BooleanFilter(field_name='is_reviewed')

    class Meta:
        model = Violation
        fields = ['ppe_type', 'camera', 'zone', 'is_reviewed']


class ViolationViewSet(viewsets.ModelViewSet):
    queryset = Violation.objects.select_related('camera', 'reviewed_by').all()
    serializer_class = ViolationSerializer
    permission_classes = [IsSafetyOfficerOrAdmin]
    filterset_class = ViolationFilter
    search_fields = ['zone', 'ppe_type', 'camera__name']
    ordering_fields = ['detected_at', 'confidence', 'ppe_type']

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    @action(detail=True, methods=['patch'])
    def review(self, request, pk=None):
        violation = self.get_object()
        violation.is_reviewed = True
        violation.reviewed_by = request.user
        violation.reviewed_at = timezone.now()
        violation.save()
        return Response(ViolationSerializer(violation, context={'request': request}).data)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        queryset = self.filter_queryset(self.get_queryset())

        by_type = dict(
            queryset.values('ppe_type').annotate(count=Count('id')).values_list('ppe_type', 'count')
        )
        by_zone = dict(
            queryset.values('zone').annotate(count=Count('id')).values_list('zone', 'count')
        )
        by_day = list(
            queryset.annotate(day=TruncDate('detected_at'))
            .values('day')
            .annotate(count=Count('id'))
            .order_by('day')
            .values('day', 'count')
        )
        # Convert date objects to strings
        by_day = [{'day': str(item['day']), 'count': item['count']} for item in by_day]

        total = queryset.count()
        reviewed = queryset.filter(is_reviewed=True).count()

        return Response({
            'by_type': by_type,
            'by_zone': by_zone,
            'by_day': by_day,
            'total': total,
            'reviewed': reviewed,
            'unreviewed': total - reviewed,
        })
