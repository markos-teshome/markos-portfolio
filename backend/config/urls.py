from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from two_factor.urls import urlpatterns as two_factor_urls

from config.health import healthz
from content.media_views import public_file
from dashboard.views import ThrottledLoginView

urlpatterns = [
    path("healthz/", healthz),
    path("api/v1/", include("content.urls")),
    path("api/v1/", include("inbox.urls")),
    path("media/<str:token>/<str:name>", public_file, name="public-file"),
    # Everything private sits under one address, including signing in.
    path(f"{settings.ADMIN_PATH}account/login/", ThrottledLoginView.as_view()),
    path(settings.ADMIN_PATH, include(two_factor_urls)),
    path(settings.ADMIN_PATH, admin.site.urls),
]
