from pathlib import Path

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from content.models import Highlight, Picture, Profile

FIRST_REDESIGN_BIO = (
    "I'm Markos Teshome Shiferaw, a software engineer based in Addis Ababa, Ethiopia, specializing in full-stack web"
    " and mobile application development.",
    "I graduated with a CGPA of 3.85/4.00 from Bahir Dar University, where my team's AI-powered Road Traffic Control"
    " System ranked second among 114 final-year projects in the Faculty of Computing.",
    "My experience spans educational technology, intelligent transportation, digital platforms and entrepreneurship."
    " I'm particularly interested in applying artificial intelligence to make public services and education more"
    " accessible and effective.",
)
FIRST_REDESIGN_INTRO = (
    "I build web and mobile applications that address practical challenges in transportation, education and digital"
    " accessibility."
)
OLD_BIO = (
    "I studied software engineering at Bahir Dar University and worked alongside my studies: on learning platforms for"
    " an education center in Ohio, and on a marketplace at a software company in Ethiopia. After graduating I supported"
    " websites and a call center system for a company in Riyadh.",
    "Over the same years I represented students with disabilities at my university and co-founded a digital services"
    " business. Those roles shaped the problems I choose to work on.",
)

BIO = (
    FIRST_REDESIGN_BIO[0],
    "I graduated from Bahir Dar University with a CGPA of 3.85/4.00. My team's AI-powered Road Traffic Control System"
    " ranked second among 114 final-year projects in the Faculty of Computing.",
    "My interests extend beyond software development to artificial intelligence, intelligent transportation systems,"
    " entrepreneurship and accessible technology.",
    "I aspire to advance my research capabilities and develop intelligent solutions that create meaningful"
    " opportunities for communities in Ethiopia and beyond.",
)
INTRO = (
    "I build intelligent web and mobile applications that solve real-world challenges. My interests lie at the"
    " intersection of software engineering, artificial intelligence and technology for social impact."
)
ROLES = (
    "Full-Stack Developer", "Mobile Application Developer", "Aspiring AI Researcher", "Technology Entrepreneur",
    "Digital Inclusion Advocate",
)

# Model, how to find the record, field, then its texts from the first import to the present one.
CHANGES = [
    (
        Profile, {}, "about_lead",
        "I build software for services people depend on, and I speak up for the people those services leave out.",
        "Engineering practical solutions. Exploring intelligent systems.",
    ),
    (Profile, {}, "about_short", "\n".join(OLD_BIO), "\n".join(FIRST_REDESIGN_BIO), "\n".join(BIO)),
    (
        Profile, {}, "intro",
        f"{FIRST_REDESIGN_INTRO} My interests extend to artificial intelligence, entrepreneurship and inclusive technology.",
        FIRST_REDESIGN_INTRO, INTRO,
    ),
    (
        Profile, {}, "identities",
        "Mobile developer\nAspiring AI researcher\nEntrepreneur\nYouth leader", "\n".join(ROLES),
    ),
    (Highlight, {"key": "cgpa"}, "label", "CGPA", "Academic GPA"),
    (Highlight, {"key": "rank"}, "label", "Final year projects", "Faculty final-year project competition"),
    (Highlight, {"key": "resources"}, "label", "Learning resources prepared", "Educational resources prepared"),
]

HERO_TITLE, FORMAL_TITLE = "Homepage portrait", "Formal portrait"
HERO_ALT = "Markos Teshome Shiferaw at a desk, typing on a laptop, with code on the monitor behind"
FORMAL_ALT = "Portrait of Markos Teshome Shiferaw, wearing a navy suit and white shirt"


class Command(BaseCommand):
    help = (
        "Puts the texts and photos of the redesign into the database. A text changes only while it is still one that"
        " this command or the first import wrote, and a photo chosen in the dashboard stays. Safe to run again."
    )

    def add_arguments(self, parser):
        parser.add_argument("--portrait", type=Path, help="Photo for the top of the homepage.")
        parser.add_argument("--formal", type=Path, help="Formal photo, kept in the media library as a private draft.")

    @transaction.atomic
    def handle(self, portrait=None, formal=None, **options):
        for model, lookup, field, *old, new in CHANGES:
            record = model.objects.filter(**lookup).first()
            name = f"{model._meta.verbose_name} {field.replace('_', ' ')}{' ' + lookup['key'] if lookup else ''}"
            current = getattr(record, field).replace("\r\n", "\n").strip() if record else None
            if current in old:
                setattr(record, field, new)
                record.full_clean()
                record.save()
                self.stdout.write(f"Updated: {name}")
            elif current == new:
                self.stdout.write(f"Already up to date: {name}")
            else:
                self.stdout.write(f"Kept your own text: {name}")
        if formal:
            self.picture(FORMAL_TITLE, FORMAL_ALT, formal, published=False)
        if portrait:
            profile = Profile.objects.first()
            if profile is None:
                raise CommandError("Import the content first.")
            if profile.portrait:
                self.stdout.write("Kept the portrait chosen in the dashboard")
            else:
                profile.portrait = self.picture(HERO_TITLE, HERO_ALT, portrait, published=True)
                profile.save()
                self.stdout.write("Updated: profile portrait")

    def picture(self, title, alt, path, published):
        if found := Picture.objects.filter(title=title).first():
            self.stdout.write(f"Already in the media library: {title}")
            return found
        if not path.is_file():
            raise CommandError(f"There is no file {path}")
        picture = Picture(title=title, alt=alt, published=published)
        picture.image = ContentFile(path.read_bytes(), name=path.name)
        picture.full_clean()
        picture.save()
        self.stdout.write(f"Added to the media library: {title}")
        return picture
