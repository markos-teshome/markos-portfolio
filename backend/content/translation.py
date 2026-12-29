"""
English and Amharic side by side.

`@translatable("title")` adds a `title_am` column next to `title`. Each record also remembers
which English text every Amharic text was written for, so an Amharic text can be flagged as
outdated when its English changes, and an empty one can be marked as intentionally English.
"""
import hashlib

from django.db import models

LANGUAGES = ("en", "am")


class LinesField(models.TextField):
    """A list of short texts or paragraphs, typed one per line."""

    description = "Text with one item per line"

    def __init__(self, *args, **kwargs):
        kwargs.setdefault("help_text", "One item per line.")
        super().__init__(*args, **kwargs)


def lines(value: str) -> list[str]:
    return [line.strip() for line in value.splitlines() if line.strip()]


def translatable(*names):
    def decorate(model):
        for name in names:
            field = model._meta.get_field(name)
            label = field.verbose_name
            copy = field.clone()
            copy.blank = True
            copy.default = ""
            copy.verbose_name = f"{label} (Amharic)"
            copy.help_text = (
                "Same number of lines as the English, in the same order." if isinstance(field, LinesField) else ""
            )
            model.add_to_class(f"{name}_am", copy)
        model.translated = (*model.translated, *names)
        return model

    return decorate


def fingerprint(text: str) -> str:
    return hashlib.sha256(text.strip().encode()).hexdigest()[:16]


class Translatable(models.Model):
    translated: tuple[str, ...] = ()

    # Field name -> fingerprint of the English text that the Amharic was last checked against.
    amharic_checked = models.JSONField(default=dict, blank=True, editable=False)

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        if self.translated and kwargs.get("update_fields") is None:
            self._note_amharic_edits()
        super().save(*args, **kwargs)

    def _note_amharic_edits(self):
        columns = [f"{name}_am" for name in self.translated]
        old = type(self)._base_manager.filter(pk=self.pk).values(*columns).first() if self.pk else None
        for name in self.translated:
            amharic = getattr(self, f"{name}_am")
            if amharic == (old[f"{name}_am"] if old else ""):
                continue
            if amharic:
                self.amharic_checked[name] = fingerprint(getattr(self, name))
            else:
                self.amharic_checked.pop(name, None)

    def amharic_state(self) -> dict[str, list[str]]:
        """Fields without Amharic, and fields whose English changed after the Amharic was written."""
        missing, outdated = [], []
        for name in self.translated:
            english = getattr(self, name)
            amharic = getattr(self, f"{name}_am")
            checked = self.amharic_checked.get(name) == fingerprint(english)
            if not english.strip():
                continue
            if not amharic.strip():
                if not checked:
                    missing.append(name)
            elif not checked or (
                isinstance(self._meta.get_field(name), LinesField) and len(lines(english)) != len(lines(amharic))
            ):
                outdated.append(name)
        return {"missing": missing, "outdated": outdated}

    def accept_amharic(self):
        """The owner has looked: Amharic is right as it is, and empty fields may stay English."""
        self.amharic_checked = {name: fingerprint(getattr(self, name)) for name in self.translated}
        type(self)._base_manager.filter(pk=self.pk).update(amharic_checked=self.amharic_checked)

    def tr(self, name: str, language: str) -> str:
        """One field in the given language, in English when there is no translation."""
        english = getattr(self, name)
        amharic = getattr(self, f"{name}_am") if language == "am" and name in self.translated else ""
        return amharic if amharic.strip() else english

    def tr_list(self, name: str, language: str) -> list[str]:
        """A list field. A translation that no longer matches line by line is not used."""
        english = lines(getattr(self, name))
        amharic = lines(getattr(self, f"{name}_am")) if language == "am" and name in self.translated else []
        return amharic if amharic and len(amharic) == len(english) else english
