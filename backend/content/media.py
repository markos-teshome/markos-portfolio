"""
Uploaded files.

Originals and resized versions are private, in PRIVATE_MEDIA_ROOT, under random names. Publishing
copies the approved versions to MEDIA_ROOT under a second random name (the public token), and
unpublishing clears the token and deletes the copy. An address stops working as soon as its token
is cleared, even if deleting the file fails.
"""
import logging
import re
import shutil
import time
import uuid
import warnings
from io import BytesIO
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible
from PIL import Image, ImageCms, ImageOps, UnidentifiedImageError
from pypdf import PdfReader, PdfWriter
from pypdf.errors import PyPdfError

logger = logging.getLogger(__name__)

IMAGE_TYPES = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}
TOKEN = re.compile(r"^[0-9a-f]{32}$")
PHONE = re.compile(r"(?:\+|00)\d[\d\s().-]{7,}\d|\b0[79]\d{2}[\s-]?\d{2}[\s-]?\d{2}[\s-]?\d{2}\b")


@deconstructible
class PrivateStorage(FileSystemStorage):
    """Has no public address on purpose."""

    def __init__(self):
        super().__init__()

    @property
    def base_location(self):
        return str(settings.PRIVATE_MEDIA_ROOT)

    @property
    def location(self):
        return str(Path(settings.PRIVATE_MEDIA_ROOT).resolve())

    def url(self, name):
        return ""


def new_token() -> str:
    return uuid.uuid4().hex


# --- Images ---------------------------------------------------------------


def _open_image(file) -> Image.Image:
    """Fully decodes an upload. The file name and the browser's stated type are not trusted."""
    if file.size > settings.MAX_UPLOAD_BYTES:
        raise ValidationError("The file is larger than 10 MB.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            file.seek(0)
            image = Image.open(file, formats=list(IMAGE_TYPES))
            width, height = image.size
            too_large = max(width, height) > settings.MAX_IMAGE_SIDE or width * height > settings.MAX_IMAGE_PIXELS
            if not too_large:
                if getattr(image, "n_frames", 1) > 1:
                    raise ValidationError("Animated pictures are not supported.")
                image.load()
    except ValidationError:
        raise
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombError, Warning) as error:
        raise ValidationError("This is not a readable JPEG, PNG or WebP picture.") from error
    finally:
        file.seek(0)
    if too_large:
        raise ValidationError("The picture has too many pixels. Use at most 12,000 on a side and 40 million in all.")
    return image


def validate_image(file) -> None:
    if not getattr(file, "_committed", False):  # Stored files were checked when they were uploaded.
        _open_image(file)


def _clean_pixels(image: Image.Image) -> Image.Image:
    """Turned the right way up, in standard colours, with nothing but pixels left."""
    profile = image.info.get("icc_profile")
    image = ImageOps.exif_transpose(image)
    has_alpha = "A" in image.getbands() or "transparency" in image.info
    mode = "RGBA" if has_alpha else "RGB"
    if profile and image.mode in ("RGB", "RGBA"):
        try:
            source = ImageCms.ImageCmsProfile(BytesIO(profile))
            image = ImageCms.profileToProfile(image, source, ImageCms.createProfile("sRGB"), outputMode=image.mode)
        except (ImageCms.PyCMSError, OSError):
            pass  # A damaged colour profile. The pixels are still usable.
    image = image.convert(mode)
    image.info.clear()
    return image


def public_widths(width: int) -> list[int]:
    """The versions made for a picture: never wider than the original."""
    largest = settings.IMAGE_WIDTHS[-1]
    return [size for size in settings.IMAGE_WIDTHS if size < width] + ([width] if width <= largest else [])


def prepare_image(record) -> None:
    """Names a new upload and creates its resized versions. Called while the record is being saved."""
    image = _open_image(record.image)
    record.folder = new_token()
    record.image.name = f"original.{IMAGE_TYPES[image.format]}"
    pixels = _clean_pixels(image)
    record.width, record.height = pixels.size
    storage = PrivateStorage()
    for width in public_widths(record.width):
        height = max(1, round(record.height * width / record.width))
        version = pixels if width == record.width else pixels.resize((width, height), Image.Resampling.LANCZOS)
        output = BytesIO()
        version.save(output, "WEBP", quality=82, method=4, exif=b"", icc_profile=b"", xmp=b"")
        storage.save(f"images/{record.folder}/{width}.webp", ContentFile(output.getvalue()))


def image_path(record, filename: str) -> str:
    return f"images/{record.folder}/{filename}"


# --- PDFs -----------------------------------------------------------------


def _read_pdf(file) -> PdfReader:
    if file.size > settings.MAX_UPLOAD_BYTES:
        raise ValidationError("The file is larger than 10 MB.")
    try:
        file.seek(0)
        if file.read(5) != b"%PDF-":
            raise ValidationError("This is not a PDF file.")
        file.seek(0)
        reader = PdfReader(file)
        if reader.is_encrypted:
            raise ValidationError("Remove the password from the PDF first.")
        if not 1 <= len(reader.pages) <= 30:
            raise ValidationError("A resume must have between 1 and 30 pages.")
        return reader
    except (PyPdfError, OSError, ValueError, KeyError, RecursionError) as error:
        raise ValidationError("This PDF cannot be read.") from error


def validate_pdf(file) -> None:
    if not getattr(file, "_committed", False):
        _read_pdf(file)
        file.seek(0)


def pdf_privacy_problems(file) -> list[str]:
    """An automatic check for the most common leaks. It does not replace reading the document."""
    reader = _read_pdf(file)
    problems = []
    text = "\n".join(page.extract_text() or "" for page in reader.pages)
    if PHONE.search(text):
        problems.append("The PDF seems to contain a phone number.")
    links = []
    for page in reader.pages:
        for reference in page.get("/Annots") or []:
            action = reference.get_object().get("/A")
            address = action.get_object().get("/URI") if action else None
            if address:
                links.append(str(address))
    if any(link.startswith("tel:") for link in links):
        problems.append("The PDF contains a phone link.")
    if any("drive.google." in link or "docs.google." in link for link in links) or "drive.google." in text:
        problems.append("The PDF links to private Google Drive files.")
    file.seek(0)
    return problems


def pdf_path(record, filename: str) -> str:
    return f"documents/{new_token()}.pdf"


def _write_public_pdf(source: Path, target: Path) -> None:
    """Copies only the pages: no author, no editing history, no attachments."""
    writer = PdfWriter()
    for page in PdfReader(source).pages:
        writer.add_page(page)
    writer.metadata = None
    with target.open("wb") as output:
        writer.write(output)


# --- Public copies --------------------------------------------------------


def _public_root() -> Path:
    root = Path(settings.MEDIA_ROOT)
    root.mkdir(parents=True, exist_ok=True)
    return root


def public_url(token: str, name: str) -> str:
    return f"{settings.PUBLIC_BASE_URL}/media/{token}/{name}"


def _publish(record) -> None:
    token = new_token()
    folder = _public_root() / token
    folder.mkdir()
    try:
        private = Path(settings.PRIVATE_MEDIA_ROOT)
        if record.media_kind == "pdf":
            _write_public_pdf(private / record.pdf.name, folder / record.public_name)
        else:
            for width in public_widths(record.width):
                shutil.copyfile(private / "images" / record.folder / f"{width}.webp", folder / f"{width}.webp")
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)
        raise
    type(record)._base_manager.filter(pk=record.pk).update(public_token=token)


def sync_public_files() -> dict[str, int]:
    """
    Makes the public folder match what is published. Runs after every content change, so it
    also covers a parent being unpublished, a picture being replaced and records being deleted.
    """
    from .models import MEDIA_MODELS

    done = {"published": 0, "revoked": 0, "failed": 0}
    active = set()
    for model in MEDIA_MODELS:
        for record in model.objects.for_publishing():
            wanted = record.should_be_public()
            if record.public_token and not wanted:
                model._base_manager.filter(pk=record.pk).update(public_token="")
                delete_public(record.public_token)
                done["revoked"] += 1
            elif wanted and not record.public_token:
                try:
                    _publish(record)
                    done["published"] += 1
                except Exception:  # One damaged file must not stop the others from being revoked.
                    logger.exception("Could not publish %s %s", model.__name__, record.pk)
                    done["failed"] += 1
        active.update(model._base_manager.exclude(public_token="").values_list("public_token", flat=True))

    for folder in _public_root().iterdir():
        # Left over from an interrupted run. Recent ones may belong to a save that is still in progress.
        if folder.name not in active and folder.is_dir() and time.time() - folder.stat().st_mtime > 300:
            delete_public(folder.name)
    return done


def delete_public(token: str) -> None:
    if TOKEN.match(token):  # Only folders this module could have created are ever removed.
        shutil.rmtree(_public_root() / token, ignore_errors=True)


def delete_private(path: str) -> None:
    """Removes the private files of a deleted or replaced upload."""
    root = Path(settings.PRIVATE_MEDIA_ROOT).resolve()
    target = (root / path).resolve()
    if not path or target == root or root not in target.parents:
        return
    if target.is_dir():
        shutil.rmtree(target, ignore_errors=True)
    else:
        target.unlink(missing_ok=True)
