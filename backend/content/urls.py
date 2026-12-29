from django.urls import path

from .serializers import LISTS, OBJECTS
from .views import SectionView

urlpatterns = [path(f"{name}/", SectionView.as_view(section=name), name=name) for name in [*OBJECTS, *LISTS]]
