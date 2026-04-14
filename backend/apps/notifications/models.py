from django.db import models
from apps.violations.models import Violation
from apps.users.models import CustomUser


class Notification(models.Model):
    violation = models.ForeignKey(Violation, on_delete=models.CASCADE, related_name='notifications')
    recipient = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    sent_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-sent_at']

    def __str__(self):
        return f"Notification for {self.recipient.username} - {self.sent_at}"
