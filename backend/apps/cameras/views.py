from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Camera
from .serializers import CameraSerializer, CameraCreateSerializer
from apps.users.permissions import IsAdmin, IsSafetyOfficerOrAdmin


class CameraViewSet(viewsets.ModelViewSet):
    queryset = Camera.objects.all()

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return CameraCreateSerializer
        return CameraSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'start', 'stop']:
            return [IsAdmin()]
        return [IsSafetyOfficerOrAdmin()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def start(self, request, pk=None):
        camera = self.get_object()
        if not camera.is_active:
            return Response({'error': 'Camera is not active'}, status=status.HTTP_400_BAD_REQUEST)
        camera.is_detecting = True
        camera.save()
        try:
            from apps.ai_engine.tasks import start_detection
            start_detection(camera.id)
        except Exception as e:
            pass
        return Response({
            'message': f'Detection started for camera {camera.name}',
            'status': 'detecting',
        })

    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def stop(self, request, pk=None):
        camera = self.get_object()
        camera.is_detecting = False
        camera.save()
        try:
            from apps.ai_engine.tasks import stop_detection
            stop_detection(camera.id)
        except Exception as e:
            pass
        return Response({
            'message': f'Detection stopped for camera {camera.name}',
            'status': 'stopped',
        })
