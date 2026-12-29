import hashlib

from django.http import HttpResponseNotModified
from django.utils.cache import get_conditional_response
from rest_framework.exceptions import APIException
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from . import serializers
from .translation import LANGUAGES


class NotReady(APIException):
    status_code = 503
    default_detail = "This section has not been filled in yet."


class SectionView(APIView):
    """One section of published content. Read-only."""

    http_method_names = ["get", "head", "options"]
    section = ""

    def get(self, request):
        language = request.query_params.get("lang", "en")
        if language not in LANGUAGES:
            language = "en"
        data = serializers.section(self.section, language)
        if data is None:
            raise NotReady
        # The tag is made from the content itself, so any change to it, however deep, gives a new tag.
        digest = hashlib.sha256(JSONRenderer().render([language, data])).hexdigest()[:32]
        etag = f'"{digest}"'
        response = get_conditional_response(request, etag=etag)
        if not isinstance(response, HttpResponseNotModified):
            response = Response(data)
        response["ETag"] = etag
        # Browsers may keep a copy but must ask whether it is still current, so edits show at once.
        response["Cache-Control"] = "public, no-cache"
        response["Content-Language"] = language
        return response
