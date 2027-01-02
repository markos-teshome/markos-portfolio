"""The private dashboard: Django Admin with two-factor sign-in and its own navigation."""
from django.conf import settings
from django.contrib.admin import AdminSite
from django.shortcuts import redirect
from django.urls import path
from two_factor.admin import AdminSiteOTPRequiredMixin
from two_factor.utils import default_device

# Two-factor devices are managed on the account pages. Their admin pages would show the secrets.
HIDDEN_APPS = {"otp_totp", "otp_static"}


class PortfolioAdminSite(AdminSiteOTPRequiredMixin, AdminSite):
    site_header = "Markos Portfolio Studio"
    site_title = "Markos Portfolio Studio"
    index_title = "Overview"
    enable_nav_sidebar = False  # The sidebar is ours: dashboard/menu.py.

    @property
    def site_url(self):
        """“View Portfolio” opens the React site, which is the first address allowed to use the API."""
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
            path("activity/", private(views.activity), name="activity"),
            path("all-content/", private(views.all_content), name="all-content"),
            path("connection/", private(views.connection), name="connection"),
            path("library/", private(views.library), name="library"),
            path("translations/", private(views.translations), name="translations"),
            path("translations/<str:model>/<int:pk>/", private(views.translate), name="translate"),
            path("preview/<str:model>/<int:pk>/", private(views.preview), name="preview"),
            path("private-image/<str:model>/<int:pk>/", private(views.private_image), name="private-image"),
            path("private-pdf/<int:pk>/", private(views.private_pdf), name="private-pdf"),
            *super().get_urls(),
        ]

    def each_context(self, request):
        from .menu import build_menu

        context = super().each_context(request)
        if context["has_permission"]:
            context["studio_menu"] = build_menu(request, self)
        return context

    def index(self, request, extra_context=None):
        from .overview import overview

        return super().index(request, {**overview(request), **(extra_context or {})})
