"""
Where uploads are kept: a folder on this computer, or a private bucket in Neon Object Storage.

Both have the same small interface. `private_files()` holds the originals and resized versions,
`public_files()` only the approved copies, which visitors still reach through Django alone. The
bucket is used when `settings.MEDIA_S3` is set, which production requires. There is no fallback
from one to the other: when the bucket does not answer, the request fails.

Only documented parts of Neon's S3 subset are used: PutObject, GetObject, HeadObject,
DeleteObject and ListObjectsV2, with path-style addresses. https://neon.com/docs/storage/s3-compatibility
"""
import hashlib
import shutil
import time
from functools import lru_cache
from io import BytesIO
from pathlib import Path

from django.conf import settings
from django.core.files.base import File
from django.core.files.storage import FileSystemStorage, Storage
from django.utils.deconstruct import deconstructible

ORIGINALS = "originals/"
APPROVED = "approved/"
TYPES = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".pdf": "application/pdf"}


class StorageUnavailable(OSError):
    """The bucket refused the request or did not answer. Says nothing about the file."""


class LocalFiles(FileSystemStorage):
    """A folder on this computer."""

    def __init__(self, root):
        super().__init__(location=str(Path(root).resolve()))
        self.root = Path(root).resolve()

    def read(self, name: str) -> bytes:
        return Path(self.path(name)).read_bytes()

    def write(self, name: str, data: bytes) -> None:
        target = Path(self.path(name))
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

    def remove(self, name: str) -> None:
        """A file, or a folder with everything in it. Never the root, and nothing outside it."""
        target = (self.root / name).resolve()
        if not name or self.root not in target.parents:
            return
        if target.is_dir():
            shutil.rmtree(target, ignore_errors=True)
        else:
            target.unlink(missing_ok=True)

    def folders(self) -> dict[str, float]:
        """The folders at the top, with their age in seconds."""
        self.root.mkdir(parents=True, exist_ok=True)
        return {item.name: time.time() - item.stat().st_mtime for item in self.root.iterdir() if item.is_dir()}


@lru_cache(maxsize=4)
def _client(endpoint: str, region: str, key: str, secret: str):
    import boto3
    from botocore.config import Config

    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        region_name=region,
        aws_access_key_id=key,
        aws_secret_access_key=secret,
        config=Config(
            signature_version="s3v4",
            # The signature covers the content, so a damaged upload is refused by the server.
            s3={"addressing_style": "path", "payload_signing_enabled": True},
            # Newer checksum headers of AWS are not part of Neon's documented subset.
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
            retries={"mode": "standard", "max_attempts": 4},  # Includes 503 SlowDown.
            connect_timeout=5,
            read_timeout=20,
            max_pool_connections=12,
        ),
    )


class S3Files(Storage):
    """One prefix of the private bucket. No address of an object is ever given out."""

    def __init__(self, prefix: str, config: dict):
        self.prefix, self.bucket = prefix, config["bucket"]
        self.client = _client(config["endpoint"], config["region"], config["access_key"], config["secret_key"])

    def _call(self, operation: str, **parameters):
        from botocore.exceptions import BotoCoreError, ClientError

        try:
            return getattr(self.client, operation)(Bucket=self.bucket, **parameters)
        except ClientError as error:
            code = str(error.response.get("Error", {}).get("Code", ""))
            if code in ("NoSuchKey", "NotFound", "404"):
                raise FileNotFoundError("The file is not in the bucket.") from None
            raise StorageUnavailable(f"File storage answered {code or 'with an error'} to {operation}.") from None
        except BotoCoreError as error:  # No connection, or none in time. The text could name the address.
            raise StorageUnavailable(f"File storage did not answer to {operation} ({type(error).__name__}).") from None

    def _key(self, name: str) -> str:
        name = str(name).replace("\\", "/")
        if not name or name.startswith("/") or any(part in ("", ".", "..") for part in name.rstrip("/").split("/")):
            raise ValueError("Not a valid file name.")
        return self.prefix + name

    def read(self, name: str) -> bytes:
        from botocore.exceptions import BotoCoreError

        response = self._call("get_object", Key=self._key(name))
        try:
            data = response["Body"].read()
        except (BotoCoreError, OSError) as error:
            raise StorageUnavailable(f"The download stopped early ({type(error).__name__}).") from None
        return data

    def write(self, name: str, data: bytes) -> None:
        self._call(
            "put_object", Key=self._key(name), Body=data,
            ContentType=TYPES.get(Path(name).suffix, "application/octet-stream"),
            Metadata={"sha256": hashlib.sha256(data).hexdigest()},
        )

    def objects(self, folder: str = "") -> list[dict]:
        """Name, size and time of everything in the folder, or under the whole prefix."""
        prefix, found, token = self.prefix + folder, [], {}
        while True:
            page = self._call("list_objects_v2", Prefix=prefix, **token)
            for item in page.get("Contents", []):
                found.append({"name": item["Key"][len(self.prefix):], "size": item["Size"], "time": item["LastModified"]})
            if not page.get("IsTruncated"):
                return found
            token = {"ContinuationToken": page["NextContinuationToken"]}

    def remove(self, name: str) -> None:
        """An object, or everything in a folder. Never the whole prefix."""
        if not name:
            return
        names = [item["name"] for item in self.objects(f"{name}/")] if "." not in name.rsplit("/", 1)[-1] else [name]
        for item in names:
            self._call("delete_object", Key=self._key(item))

    def folders(self) -> dict[str, float]:
        newest: dict[str, float] = {}
        for item in self.objects():
            folder, _, rest = item["name"].partition("/")
            if rest:
                newest[folder] = max(newest.get(folder, 0), item["time"].timestamp())
        return {folder: time.time() - stamp for folder, stamp in newest.items()}

    # The part of Django's storage interface that file fields use.

    def _open(self, name, mode="rb"):
        return File(BytesIO(self.read(name)), name)

    def _save(self, name, content):
        content.seek(0)
        self.write(name, content.read())
        return name

    def exists(self, name):
        try:
            self._call("head_object", Key=self._key(name))
        except FileNotFoundError:
            return False
        return True

    def size(self, name):
        return self._call("head_object", Key=self._key(name))["ContentLength"]

    def delete(self, name):
        self._call("delete_object", Key=self._key(name))


def _files(prefix: str, root) -> LocalFiles | S3Files:
    return S3Files(prefix, settings.MEDIA_S3) if settings.MEDIA_S3 else LocalFiles(root)


def private_files() -> LocalFiles | S3Files:
    return _files(ORIGINALS, settings.PRIVATE_MEDIA_ROOT)


def public_files() -> LocalFiles | S3Files:
    return _files(APPROVED, settings.MEDIA_ROOT)


@deconstructible(path="content.media.PrivateStorage")
class PrivateStorage(Storage):
    """What the file fields use. Chooses the place at the moment of use, and has no public address on purpose."""

    def _open(self, name, mode="rb"):
        return private_files()._open(name, mode)

    def _save(self, name, content):
        return private_files()._save(name, content)

    def exists(self, name):
        return private_files().exists(name)

    def size(self, name):
        return private_files().size(name)

    def delete(self, name):
        private_files().delete(name)

    def url(self, name):
        return ""
