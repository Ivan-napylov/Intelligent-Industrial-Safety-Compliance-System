from django.contrib import admin
from .models import Report


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ['title', 'format', 'date_from', 'date_to', 'generated_by', 'status', 'generated_at']
    list_filter = ['format', 'status']
