from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver


class EquipmentFile(models.Model):
    """
    Model to store uploaded CSV files containing equipment data.
    Maintains a history of only the last 5 uploaded datasets.
    """
    file = models.FileField(upload_to='equipment_files/')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    original_filename = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['-uploaded_at']
        verbose_name = 'Equipment File'
        verbose_name_plural = 'Equipment Files'

    def __str__(self):
        return f"{self.original_filename} - {self.uploaded_at.strftime('%Y-%m-%d %H:%M')}"

    def save(self, *args, **kwargs):
        """Override save to store original filename before saving."""
        if self.file and not self.original_filename:
            self.original_filename = self.file.name
        super().save(*args, **kwargs)


@receiver(post_save, sender=EquipmentFile)
def maintain_file_history(sender, instance, created, **kwargs):
    """
    Signal handler to maintain only the last 5 uploaded files.
    Deletes older records when the count exceeds 5.
    """
    if created:
        # Get all files ordered by upload date (newest first)
        all_files = EquipmentFile.objects.all().order_by('-uploaded_at')
        
        # If more than 5 files exist, delete the oldest ones
        if all_files.count() > 5:
            files_to_delete = all_files[5:]
            for old_file in files_to_delete:
                # Delete the actual file from storage
                if old_file.file:
                    old_file.file.delete(save=False)
                # Delete the database record
                old_file.delete()
