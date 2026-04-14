from rest_framework import generics
from rest_framework.response import Response
from .models import SystemSettings
from .serializers import SystemSettingsSerializer
from apps.users.permissions import IsAdmin, IsSafetyOfficerOrAdmin


class SettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = SystemSettingsSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
            return [IsAdmin()]
        return [IsSafetyOfficerOrAdmin()]

    def get_object(self):
        return SystemSettings.load()
