"""Create default users on first startup."""
import django
import os

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.users.models import CustomUser

if not CustomUser.objects.filter(username='admin').exists():
    CustomUser.objects.create_superuser(
        'admin', 'admin@example.com', 'admin123', role='admin'
    )
    print('Admin created: admin/admin123')

if not CustomUser.objects.filter(username='officer').exists():
    u = CustomUser.objects.create_user(
        'officer', 'officer@example.com', 'officer123', role='safety_officer'
    )
    u.first_name = 'Safety'
    u.last_name = 'Officer'
    u.department = 'Safety'
    u.save()
    print('Safety officer created: officer/officer123')
