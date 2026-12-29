import logging
import re
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .models import ContactMessage
from .serializers import ContactSerializer

logger = logging.getLogger(__name__)
LINK = re.compile(r"https?://|www\.", re.IGNORECASE)


class TooLarge(APIException):
    status_code = status.HTTP_413_REQUEST_ENTITY_TOO_LARGE
    default_detail = "The message is too long."


class ContactThrottle(SimpleRateThrottle):
    scope = "contact"

    def get_rate(self):
        return settings.CONTACT_RATE

    def get_cache_key(self, request, view):
        # The address itself is never stored.
        return f"contact:{salted_hmac('contact-rate', self.get_ident(request), algorithm='sha256').hexdigest()}"


class ContactView(APIView):
    """Stores one message. Nothing can be read, changed or deleted here."""

    http_method_names = ["post", "options"]
    throttle_classes = [ContactThrottle]

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        try:
            length = int(request.META.get("CONTENT_LENGTH") or 0)
        except ValueError:
            length = 0
        if length > settings.CONTACT_MAX_BODY_BYTES:
            raise TooLarge

    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        store_message(serializer.validated_data)
        response = Response({"status": "received"}, status=status.HTTP_201_CREATED)
        response["Cache-Control"] = "no-store"
        return response


def store_message(data: dict) -> None:
    """
    Returns once the message is stored. The same message sent again within a few minutes, by a
    double click or a retry after a lost connection, counts as already stored.
    """
    fields = {name: data[name] for name in ("name", "email", "inquiry_type", "subject", "message")}
    fingerprint = salted_hmac("contact-message", "\x00".join(fields.values()), algorithm="sha256").hexdigest()
    now = timezone.now()
    period = timedelta(minutes=settings.CONTACT_DUPLICATE_MINUTES)
    if ContactMessage.objects.filter(fingerprint=fingerprint, received_at__gte=now - period).exists():
        return
    try:
        with transaction.atomic():
            message = ContactMessage.objects.create(
                **fields,
                suspicious=len(LINK.findall(fields["message"])) > 4,
                fingerprint=fingerprint,
                window=f"{fingerprint}:{int(now.timestamp() // period.total_seconds())}",
            )
            transaction.on_commit(lambda: notify(message.pk))
    except IntegrityError:
        # The identical message arrived at the same moment. Confirm it, and fail if it is not there.
        if not ContactMessage.objects.filter(fingerprint=fingerprint).exists():
            raise


def notify(pk: int) -> None:
    """Optional. A failure is logged without the message and changes nothing for the visitor."""
    if not settings.CONTACT_NOTIFY_EMAIL:
        return
    try:
        send_mail(
            "New message on your portfolio",
            "A new message is waiting in the inbox of your portfolio dashboard.",
            settings.DEFAULT_FROM_EMAIL,
            [settings.CONTACT_NOTIFY_EMAIL],
        )
    except Exception as error:
        logger.warning("Message %s is stored, but the notification failed: %s", pk, type(error).__name__)
