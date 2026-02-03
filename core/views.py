import pandas as pd
from io import StringIO

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from .models import EquipmentFile
from .serializers import (
    EquipmentFileUploadSerializer,
    EquipmentUploadResponseSerializer,
)


class EquipmentUploadView(APIView):
    """
    API endpoint for uploading and analyzing equipment CSV data.
    
    Accepts CSV files with columns:
    - Equipment Name
    - Type
    - Flowrate
    - Pressure
    - Temperature
    
    Returns raw data and summary statistics including:
    - Total count of equipment
    - Average values for Flowrate, Pressure, and Temperature
    - Equipment type distribution (counts per type)
    """
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    # Expected column names (case-insensitive matching)
    EXPECTED_COLUMNS = ['equipment name', 'type', 'flowrate', 'pressure', 'temperature']

    def post(self, request, *args, **kwargs):
        """
        Handle CSV file upload and return parsed data with statistics.
        """
        # Validate file upload
        upload_serializer = EquipmentFileUploadSerializer(data=request.data)
        if not upload_serializer.is_valid():
            return Response(
                {'error': upload_serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        uploaded_file = upload_serializer.validated_data['file']

        try:
            # Parse CSV with Pandas
            df = self._parse_csv(uploaded_file)
            
            # Validate columns
            validation_error = self._validate_columns(df)
            if validation_error:
                return Response(
                    {'error': validation_error},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Standardize column names
            df = self._standardize_columns(df)
            
            # Convert numeric columns
            df = self._convert_numeric_columns(df)
            
            # Save the file to database
            equipment_file = EquipmentFile.objects.create(
                file=uploaded_file,
                original_filename=uploaded_file.name
            )
            
            # Prepare raw data
            raw_data = self._prepare_raw_data(df)
            
            # Calculate summary statistics
            summary_stats = self._calculate_statistics(df)
            
            # Prepare response
            response_data = {
                'message': 'File uploaded and processed successfully',
                'file_id': equipment_file.id,
                'raw_data': raw_data,
                'summary_statistics': summary_stats
            }
            
            # Validate response format
            response_serializer = EquipmentUploadResponseSerializer(data=response_data)
            if response_serializer.is_valid():
                return Response(response_serializer.data, status=status.HTTP_201_CREATED)
            
            return Response(response_data, status=status.HTTP_201_CREATED)

        except pd.errors.EmptyDataError:
            return Response(
                {'error': 'The uploaded CSV file is empty.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except pd.errors.ParserError as e:
            return Response(
                {'error': f'Error parsing CSV file: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {'error': f'An unexpected error occurred: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def _parse_csv(self, uploaded_file):
        """Parse the uploaded CSV file using Pandas."""
        # Read file content
        file_content = uploaded_file.read().decode('utf-8')
        uploaded_file.seek(0)  # Reset file pointer for later saving
        
        # Parse with Pandas
        df = pd.read_csv(StringIO(file_content))
        return df

    def _validate_columns(self, df):
        """Validate that all required columns are present."""
        # Normalize column names for comparison
        df_columns = [col.lower().strip() for col in df.columns]
        
        missing_columns = []
        for expected_col in self.EXPECTED_COLUMNS:
            if expected_col not in df_columns:
                missing_columns.append(expected_col)
        
        if missing_columns:
            return f"Missing required columns: {', '.join(missing_columns)}. " \
                   f"Expected columns: {', '.join(self.EXPECTED_COLUMNS)}"
        
        return None

    def _standardize_columns(self, df):
        """Standardize column names to a consistent format."""
        # Create mapping from original to standardized names
        column_mapping = {}
        for col in df.columns:
            col_lower = col.lower().strip()
            if col_lower == 'equipment name':
                column_mapping[col] = 'equipment_name'
            elif col_lower == 'type':
                column_mapping[col] = 'type'
            elif col_lower == 'flowrate':
                column_mapping[col] = 'flowrate'
            elif col_lower == 'pressure':
                column_mapping[col] = 'pressure'
            elif col_lower == 'temperature':
                column_mapping[col] = 'temperature'
        
        df = df.rename(columns=column_mapping)
        return df

    def _convert_numeric_columns(self, df):
        """Convert numeric columns to appropriate types."""
        numeric_columns = ['flowrate', 'pressure', 'temperature']
        for col in numeric_columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
        return df

    def _prepare_raw_data(self, df):
        """Convert DataFrame to list of dictionaries for response."""
        records = df.to_dict(orient='records')
        return records

    def _calculate_statistics(self, df):
        """Calculate summary statistics from the DataFrame."""
        # Total count
        total_count = len(df)
        
        # Average values (round to 2 decimal places)
        avg_flowrate = round(df['flowrate'].mean(), 2) if not df['flowrate'].isna().all() else 0.0
        avg_pressure = round(df['pressure'].mean(), 2) if not df['pressure'].isna().all() else 0.0
        avg_temperature = round(df['temperature'].mean(), 2) if not df['temperature'].isna().all() else 0.0
        
        # Type distribution
        type_counts = df['type'].value_counts().to_dict()
        type_distribution = [
            {'type': equipment_type, 'count': count}
            for equipment_type, count in type_counts.items()
        ]
        
        return {
            'total_count': total_count,
            'avg_flowrate': avg_flowrate,
            'avg_pressure': avg_pressure,
            'avg_temperature': avg_temperature,
            'type_distribution': type_distribution
        }


class EquipmentFileListView(APIView):
    """
    API endpoint to list all stored equipment files.
    """
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        """List all equipment files (last 5 uploads)."""
        files = EquipmentFile.objects.all()
        data = [
            {
                'id': f.id,
                'original_filename': f.original_filename,
                'uploaded_at': f.uploaded_at.isoformat()
            }
            for f in files
        ]
        return Response({'files': data, 'count': len(data)})


from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from django.http import HttpResponse


class PDFReportView(APIView):
    """
    API endpoint to generate a PDF summary report for a specific uploaded file.
    """
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, file_id, *args, **kwargs):
        try:
            # Get the file record
            equipment_file = EquipmentFile.objects.get(id=file_id)
            
            # Re-process the file to get statistics (reusing logic from EquipmentUploadView)
            # In a production app, we might cache these stats instead of re-calculating
            upload_view = EquipmentUploadView()
            df = upload_view._parse_csv(equipment_file.file)
            df = upload_view._standardize_columns(df)
            df = upload_view._convert_numeric_columns(df)
            stats = upload_view._calculate_statistics(df)
            
            # Create PDF buffer
            buffer = StringIO()
            
            # Create the PDF object, using the buffer as its "file."
            doc = SimpleDocTemplate(buffer, pagesize=letter)
            elements = []
            
            # Styles
            styles = getSampleStyleSheet()
            title_style = styles['Title']
            heading_style = styles['Heading2']
            normal_style = styles['Normal']
            
            # Title
            elements.append(Paragraph("Chemical Equipment Summary Report", title_style))
            elements.append(Spacer(1, 12))
            
            # File Info
            elements.append(Paragraph(f"File: {equipment_file.original_filename}", normal_style))
            elements.append(Paragraph(f"Uploaded: {equipment_file.uploaded_at.strftime('%Y-%m-%d %H:%M')}", normal_style))
            elements.append(Spacer(1, 24))
            
            # Summary Statistics Table
            elements.append(Paragraph("Summary Statistics", heading_style))
            elements.append(Spacer(1, 12))
            
            stats_data = [
                ['Metric', 'Value'],
                ['Total Equipment Count', str(stats['total_count'])],
                ['Avg Flowrate', f"{stats['avg_flowrate']} m3/h"],
                ['Avg Pressure', f"{stats['avg_pressure']} bar"],
                ['Avg Temperature', f"{stats['avg_temperature']} C"],
            ]
            
            t = Table(stats_data, colWidths=[200, 200])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (1, 0), colors.HexColor('#1e3a5f')),
                ('TEXTCOLOR', (0, 0), (1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (1, 0), 'Helvetica-Bold'),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ]))
            elements.append(t)
            elements.append(Spacer(1, 24))
            
            # Type Distribution Table
            elements.append(Paragraph("Equipment Type Distribution", heading_style))
            elements.append(Spacer(1, 12))
            
            dist_data = [['Equipment Type', 'Count']]
            for item in stats['type_distribution']:
                dist_data.append([item['type'], str(item['count'])])
                
            t2 = Table(dist_data, colWidths=[200, 200])
            t2.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (1, 0), colors.HexColor('#1e3a5f')),
                ('TEXTCOLOR', (0, 0), (1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (1, 0), 'Helvetica-Bold'),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.whitesmoke),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ]))
            elements.append(t2)
            
            # Build PDF
            # We need to use BytesIO for the response, but SimpleDocTemplate expects a file-like object
            # that writes bytes. StringIO writes strings. Reportlab 4.x usually works with BytesIO.
            from io import BytesIO
            pdf_buffer = BytesIO()
            doc = SimpleDocTemplate(pdf_buffer, pagesize=letter)
            doc.build(elements)
            
            # Get the value of the BytesIO buffer
            pdf = pdf_buffer.getvalue()
            pdf_buffer.close()
            
            # HTTP Response
            response = HttpResponse(pdf, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="report_{file_id}.pdf"'
            return response
            
        except EquipmentFile.DoesNotExist:
            return Response(
                {'error': 'File not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': f'Error generating report: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
