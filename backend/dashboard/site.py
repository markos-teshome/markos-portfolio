"""The private dashboard: Django Admin with two-factor sign-in and navigation by topic."""
from django.conf import settings
from django.contrib.admin import AdminSite
from django.shortcuts import redirect
from django.urls import path, reverse
from two_factor.admin import AdminSiteOTPRequiredMixin
from two_factor.utils import default_device

# Menu heading -> models, in this order.
GROUPS = {
    "Projects": ["Project", "ProjectCategory", "Technology", "TechnologyGroup"],
    "Experience": ["Experience", "Leadership"],
    "Education & Research": ["Education", "ResearchContent"],
    "Media": ["Picture", "ProjectImage", "LeadershipImage"],
    "Credentials": ["Award", "Certification", "Resume"],
    "Profile": ["Profile", "ContactInformation", "SocialLink", "Highlight", "Service", "WebsiteSettings"],
    "Translations": [],
    "Inbox": ["ContactMessage"],
    "Accounts": ["User", "Group"],
}
# Two-factor devices are managed on the account pages. Their admin pages would show the secrets.
HIDDEN_APPS = {"otp_totp", "otp_static"}


class PortfolioAdminSite(AdminSiteOTPRequiredMixin, AdminSite):
    site_header = "Portfolio dashboard"
    site_title = "Portfolio dashboard"
    index_title = "Overview"
    enable_nav_sidebar = True

    @property
    def site_url(self):
        """“View site” opens the React site, which is the first address allowed to use the API."""
        return settings.CORS_ALLOWED_ORIGINS[0]

    def register(self, model_or_iterable, admin_class=None, **options):
        models = [model_or_iterable] if isinstance(model_or_iterable, type) else list(model_or_iterable)
        shown = [model for model in models if model._meta.app_label not in HIDDEN_APPS]
        if shown:
            super().register(shown, admin_class, **options)

    def login(self, request, extra_context=None):
        user = request.user
        if user.is_authenticated and user.is_active and user.is_staff and not user.is_verified():
            if default_device(user) is None:
                return redirect("two_factor:setup")  # Signed in, but two-factor is not set up yet.
        return super().login(request, extra_context)

    def get_urls(self):
        from . import views

        def private(view):
            return self.admin_view(view)

        return [
            path("translations/", private(views.translations), name="translations"),
            path("preview/<str:model>/<int:pk>/", private(views.preview), name="preview"),
            path("private-image/<str:model>/<int:pk>/", private(views.private_image), name="private-image"),
            path("private-pdf/<int:pk>/", private(views.private_pdf), name="private-pdf"),
            *super().get_urls(),
        ]

    def get_app_list(self, request, app_label=None):
        if app_label:
            return super().get_app_list(request, app_label)
        found = {
            model["object_name"]: model for app in self._build_app_dict(request).values() for model in app["models"]
        }
        menu = []
        for index, (heading, names) in enumerate(GROUPS.items()):
            models = [found.pop(name) for name in names if name in found]
            if heading == "Translations" and request.user.has_perm("content.view_project"):
                models = [
                    {"name": "Amharic to check", "object_name": "Translations", "admin_url": reverse("admin:translations"),
                     "add_url": None, "view_only": True, "perms": {}}
                ]
            if models:
                menu.append({"name": heading, "app_label": f"group-{index}", "app_url": models[0]["admin_url"],
                             "has_module_perms": True, "models": models})
        if found:  # Anything added later still shows up.
            menu.append({"name": "Other", "app_label": "group-other", "app_url": reverse("admin:index"),
                         "has_module_perms": True, "models": list(found.values())})
        return menu

    def index(self, request, extra_context=None):
        from .overview import tiles

        return super().index(request, {"tiles": tiles(request), **(extra_context or {})})
