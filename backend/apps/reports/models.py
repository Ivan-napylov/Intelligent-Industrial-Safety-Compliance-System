from django.db import models
from apps.users.models import CustomUser


class Report(models.Model):
    FORMAT_CHOICES = [('pdf', 'PDF'), ('csv', 'CSV')]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('generating', 'Generating'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]

    title = models.CharField(max_length=200)
    format = models.CharField(choices=FORMAT_CHOICES, max_length=5)
    date_from = models.DateField()
    date_to = models.DateField()
    generated_by = models.ForeignKey(
        CustomUser, on_delete=models.SET_NULL, null=True, related_name='reports'
    )
    file = models.FileField(upload_to='reports/', blank=True, null=True)
    generated_at = models.DateTimeField(auto_now_add=True)
    filters = models.JSONField(default=dict)
    status = models.CharField(max_length=20, default='pending', choices=STATUS_CHOICES)

    class Meta:
        db_table = 'reports'
        ordering = ['-generated_at']

    def __str__(self):
        return f"{self.title} ({self.format}) - {self.generated_at}"
