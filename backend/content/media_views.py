from io import BytesIO

from django.http import FileResponse, Http404
from django.views.decorators.http import require_safe

from .media import TOKEN, public_names
from .models import MEDIA_MODELS
from .storage import public_files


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
    if name not in public_names(record):
        raise Http404
    try:
        data = public_files().read(f"{token}/{name}")
    except FileNotFoundError as error:
        raise Http404 from error
    pdf = record.media_kind == "pdf"
    response = FileResponse(
        BytesIO(data), content_type="application/pdf" if pdf else "image/webp", as_attachment=pdf, filename=name
    )
    response["Cache-Control"] = "public, max-age=300"
    response["Cross-Origin-Resource-Policy"] = "cross-origin"
    return response
