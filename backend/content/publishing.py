"""What must be true before something goes public, and what visitors will not see yet."""
from django.core.exceptions import ValidationError

from .models import Experience, Project, Publishable, Technology


def _drafts(uses, name):
    return [str(getattr(use, name)) for use in uses.select_related(name) if not getattr(use, name).published]


def blockers(item: Publishable) -> list[str]:
    """Reasons not to publish. Checked by the form and by the bulk action."""
    problems = []
    try:
        item.full_clean(validate_unique=False)
    except ValidationError as error:
        problems += error.messages
    if isinstance(item, Project):
        if not item.category_uses.exists():
            problems.append("Choose at least one category.")
        problems += [f"Publish the category “{name}” first." for name in _drafts(item.category_uses, "category")]
    if isinstance(item, (Project, Experience)):
        problems += [f"Publish the technology “{name}” first." for name in _drafts(item.technology_uses, "technology")]
    if isinstance(item, Technology) and item.show_in_skills and item.group and not item.group.published:
        problems.append(f"Publish the group “{item.group}” first.")
    return problems


def notices(item) -> list[str]:
    """Things that are allowed but easy to miss on a published item."""
    found = []
    if isinstance(item, Project):
        if hidden := item.links.filter(visible=False).count():
            found.append(f"{hidden} link(s) are saved but hidden. Tick “public” to show them.")
        if drafts := item.images.filter(published=False).count():
            found.append(f"{drafts} screenshot(s) are still drafts.")
    if isinstance(item, Experience):
        if names := _drafts(item.project_uses, "project"):
            found.append(f"Related projects that are drafts are not shown: {', '.join(names)}.")
        if not item.end:
            found.append("No end date, so this is shown as a current job.")
    if isinstance(item, (Project, Experience)) and item.published:
        names = _drafts(item.technology_uses, "technology")
        if isinstance(item, Project):
            names += _drafts(item.category_uses, "category")
        if names:
            found.append(f"Drafts used here are left out on the website: {', '.join(names)}.")
    if isinstance(item, Technology) and not item.published:
        used = item.project_uses.filter(project__published=True).count()
        used += item.experience_uses.filter(experience__published=True).count()
        if used:
            found.append(f"It is no longer shown on {used} published project(s) or job(s) that use it.")
    return found
