from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import Document


@receiver(post_delete, sender=Document)
def delete_file_with_document(sender, instance, **kwargs):
    """When a Document row is deleted (directly or with its user), remove the file too."""
    if instance.file:
        instance.file.storage.delete(instance.file.name)
