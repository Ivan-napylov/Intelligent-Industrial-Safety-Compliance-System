import csv
import io
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.http import FileResponse
from .models import Report
from .serializers import ReportSerializer, ReportGenerateSerializer
from apps.users.permissions import IsSafetyOfficerOrAdmin
from apps.violations.models import Violation


class ReportViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ReportSerializer
    permission_classes = [IsSafetyOfficerOrAdmin]

    def get_queryset(self):
        return Report.objects.filter(generated_by=self.request.user)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    @action(detail=False, methods=['post'])
    def generate(self, request):
        serializer = ReportGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Create report record
        report = Report.objects.create(
            title=data['title'],
            format=data['format'],
            date_from=data['date_from'],
            date_to=data['date_to'],
            generated_by=request.user,
            filters={k: str(v) for k, v in data.items()
                     if k not in ['title', 'format', 'date_from', 'date_to'] and v},
            status='generating',
        )

        # Get violations for the report
        violations = Violation.objects.filter(
            detected_at__date__gte=data['date_from'],
            detected_at__date__lte=data['date_to'],
        ).select_related('camera')

        if data.get('ppe_type'):
            violations = violations.filter(ppe_type=data['ppe_type'])
        if data.get('camera_id'):
            violations = violations.filter(camera_id=data['camera_id'])
        if data.get('zone'):
            violations = violations.filter(zone__icontains=data['zone'])

        try:
            if data['format'] == 'csv':
                file_content, filename = self._generate_csv(violations, report)
            else:
                file_content, filename = self._generate_pdf(violations, report)

            from django.core.files.base import ContentFile
            report.file.save(filename, ContentFile(file_content))
            report.status = 'completed'
            report.save()
        except Exception as e:
            report.status = 'failed'
            report.save()
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(
            ReportSerializer(report, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    def _generate_csv(self, violations, report):
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['ID', 'Camera', 'Zone', 'PPE Type', 'Confidence', 'Detected At', 'Is Reviewed'])
        for v in violations:
            writer.writerow([
                v.id, v.camera.name, v.zone, v.ppe_type,
                f"{v.confidence:.2f}",
                v.detected_at.strftime('%Y-%m-%d %H:%M:%S'),
                'Yes' if v.is_reviewed else 'No',
            ])
        content = output.getvalue().encode('utf-8')
        filename = f"report_{report.id}_{report.date_from}_{report.date_to}.csv"
        return content, filename

    def _generate_pdf(self, violations, report):
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import inch
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib import colors

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        elements = []
        styles = getSampleStyleSheet()

        # Title
        elements.append(Paragraph(report.title, styles['Title']))
        elements.append(Spacer(1, 0.2 * inch))
        elements.append(Paragraph(
            f"Period: {report.date_from} to {report.date_to}", styles['Normal']
        ))
        elements.append(Spacer(1, 0.3 * inch))

        # Table data
        data = [['ID', 'Camera', 'Zone', 'PPE Type', 'Confidence', 'Detected At', 'Reviewed']]
        for v in violations[:500]:  # limit to 500 rows
            data.append([
                str(v.id), v.camera.name, v.zone, v.ppe_type,
                f"{v.confidence:.2f}",
                v.detected_at.strftime('%Y-%m-%d %H:%M'),
                'Yes' if v.is_reviewed else 'No',
            ])

        if len(data) > 1:
            table = Table(data, repeatRows=1)
            table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('FONTSIZE', (0, 1), (-1, -1), 8),
            ]))
            elements.append(table)
        else:
            elements.append(Paragraph(
                "No violations found for the selected period.", styles['Normal']
            ))

        doc.build(elements)
        content = buffer.getvalue()
        filename = f"report_{report.id}_{report.date_from}_{report.date_to}.pdf"
        return content, filename

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        report = self.get_object()
        if not report.file:
            return Response({'error': 'File not available'}, status=status.HTTP_404_NOT_FOUND)
        response = FileResponse(report.file.open('rb'))
        response['Content-Disposition'] = (
            f'attachment; filename="{report.file.name.split("/")[-1]}"'
        )
        return response
