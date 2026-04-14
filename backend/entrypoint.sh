#!/bin/bash
set -e

# Activate virtual environment
export PATH="/app/.venv/bin:$PATH"

echo "Waiting for database..."
while ! python -c "import psycopg2; psycopg2.connect(host='$DB_HOST', dbname='$DB_NAME', user='$DB_USER', password='$DB_PASSWORD')" 2>/dev/null; do
    sleep 1
done
echo "Database is ready!"

python manage.py migrate --noinput
python manage.py collectstatic --noinput

# Create default admin user if not exists
python manage.py shell -c "
from apps.users.models import CustomUser
if not CustomUser.objects.filter(username='admin').exists():
    CustomUser.objects.create_superuser('admin', 'admin@example.com', 'admin123', role='admin', first_name='Admin', last_name='User')
    print('Default admin user created: admin / admin123')
"

exec "$@"
