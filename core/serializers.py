from rest_framework import serializers
from .models import EquipmentFile


class EquipmentFileUploadSerializer(serializers.Serializer):
    """
    Serializer for handling CSV file uploads.
    """
    file = serializers.FileField(
        help_text="CSV file containing equipment data with columns: "
                  "Equipment Name, Type, Flowrate, Pressure, Temperature"
    )

    def validate_file(self, value):
        """Validate that the uploaded file is a CSV."""
        if not value.name.lower().endswith('.csv'):
            raise serializers.ValidationError("Only CSV files are allowed.")
        return value


class EquipmentFileSerializer(serializers.ModelSerializer):
    """
    Serializer for EquipmentFile model.
    """
    class Meta:
        model = EquipmentFile
        fields = ['id', 'file', 'original_filename', 'uploaded_at']
        read_only_fields = ['id', 'original_filename', 'uploaded_at']


class EquipmentDataSerializer(serializers.Serializer):
    """
    Serializer for individual equipment records parsed from CSV.
    """
    equipment_name = serializers.CharField()
    type = serializers.CharField()
    flowrate = serializers.FloatField()
    pressure = serializers.FloatField()
    temperature = serializers.FloatField()


class TypeDistributionSerializer(serializers.Serializer):
    """
    Serializer for equipment type distribution data.
    """
    type = serializers.CharField()
    count = serializers.IntegerField()


class SummaryStatisticsSerializer(serializers.Serializer):
    """
    Serializer for summary statistics of equipment data.
    """
    total_count = serializers.IntegerField(
        help_text="Total number of equipment records"
    )
    avg_flowrate = serializers.FloatField(
        help_text="Average flowrate across all equipment"
    )
    avg_pressure = serializers.FloatField(
        help_text="Average pressure across all equipment"
    )
    avg_temperature = serializers.FloatField(
        help_text="Average temperature across all equipment"
    )
    type_distribution = TypeDistributionSerializer(
        many=True,
        help_text="Count of equipment per type"
    )


class EquipmentUploadResponseSerializer(serializers.Serializer):
    """
    Serializer for the complete API response including raw data and statistics.
    """
    message = serializers.CharField()
    file_id = serializers.IntegerField()
    raw_data = EquipmentDataSerializer(many=True)
    summary_statistics = SummaryStatisticsSerializer()
