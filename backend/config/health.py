"""The health check of the host, and a clear answer when the file storage is down."""
import logging

from django.http import HttpResponse
from django.views.decorators.http import require_safe

from content.storage import StorageUnavailable

logger = logging.getLogger(__name__)


@require_safe
def healthz(request):
    """Says only that the program answers. No database query, so it does not keep the database awake."""
    response = HttpResponse("ok", content_type="text/plain")
    response["Cache-Control"] = "no-store"
    return response


class FileStorageErrors:
    """Turns a failure of the bucket into a 503. A save has been rolled back by then."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_exception(self, request, exception):
        if not isinstance(exception, StorageUnavailable):
            return None
        logger.error("File storage: %s", exception)
        text = "The file storage did not answer. Nothing was changed. Go back and try again in a minute."
        response = HttpResponse(text, status=503, content_type="text/plain")
        response["Cache-Control"] = "no-store"
        return response
