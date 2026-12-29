"""Keeps public copies of files in step with every content change."""
from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from . import media
from .models import MEDIA_MODELS, Award, Certification, Experience, Leadership, Profile, Project

WATCHED = {*MEDIA_MODELS, Award, Certification, Experience, Leadership, Profile, Project}


def schedule_sync():
    transaction.on_commit(media.sync_public_files, robust=True)


@receiver([post_save, post_delete])
def content_changed(sender, **kwargs):
    if sender in WATCHED and not kwargs.get("raw"):
        schedule_sync()


@receiver(post_delete)
def remove_files(sender, instance, **kwargs):
    """Deleting a record deletes its private files too, once the deletion is certain."""
    if sender not in MEDIA_MODELS:
        return
    private = instance.pdf.name if instance.media_kind == "pdf" else (f"images/{instance.folder}" if instance.folder else "")
    if private:
        transaction.on_commit(lambda: media.delete_private(private), robust=True)
    if instance.public_token:
        transaction.on_commit(lambda: media.delete_public(instance.public_token), robust=True)
