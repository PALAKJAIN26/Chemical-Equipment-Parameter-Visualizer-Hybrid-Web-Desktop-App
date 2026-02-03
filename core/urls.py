from django.urls import path
from rest_framework.authtoken.views import obtain_auth_token
from .views import EquipmentUploadView, EquipmentFileListView, PDFReportView


urlpatterns = [
    path('login/', obtain_auth_token, name='api_token_auth'),
    path('upload/', EquipmentUploadView.as_view(), name='equipment-upload'),
    path('files/', EquipmentFileListView.as_view(), name='equipment-files'),
    path('report/<int:file_id>/', PDFReportView.as_view(), name='equipment-report'),
]
