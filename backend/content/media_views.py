from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from django.views.decorators.http import require_safe

from .media import TOKEN
from .models import MEDIA_MODELS


@require_safe
def public_file(request, token, name):
    """Serves an approved copy. The token is checked each time, so unpublishing works at once."""
    if not TOKEN.match(token):
        raise Http404
    for model in MEDIA_MODELS:
        record = model._base_manager.filter(public_token=token).first()
        if record:
            break
    else:
        raise Http404
    folder = Path(settings.MEDIA_ROOT) / token
    allowed = {file.name: file for file in folder.iterdir()} if folder.is_dir() else {}
    if name not in allowed:
        raise Http404
    pdf = record.media_kind == "pdf"
    response = FileResponse(
        allowed[name].open("rb"), content_type="application/pdf" if pdf else "image/webp", as_attachment=pdf, filename=name
    )
    response["Cache-Control"] = "public, max-age=300"
    response["Cross-Origin-Resource-Policy"] = "cross-origin"
    return response
