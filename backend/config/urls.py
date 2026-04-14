from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.users.urls')),
    path('api/users/', include('apps.users.user_urls')),
    path('api/cameras/', include('apps.cameras.urls')),
    path('api/violations/', include('apps.violations.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/reports/', include('apps.reports.urls')),
    path('api/settings/', include('apps.ai_engine.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
