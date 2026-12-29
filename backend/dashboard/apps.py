from django.apps import AppConfig
from django.contrib.admin import apps as admin_apps


class DashboardConfig(AppConfig):
    default = True
    name = "dashboard"


class DashboardAdminConfig(admin_apps.AdminConfig):
    """Django Admin, with our site class in place of the standard one."""

    default = False
    default_site = "dashboard.site.PortfolioAdminSite"
