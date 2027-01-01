from pathlib import Path

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from content.models import (
    ContactInformation, Highlight, Picture, Profile, ResearchContent, ResearchInterest, Technology, TechnologyGroup,
)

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

SECOND_REDESIGN_BIO = (
    FIRST_REDESIGN_BIO[0],
    "I graduated from Bahir Dar University with a CGPA of 3.85/4.00. My team's AI-powered Road Traffic Control System"
    " ranked second among 114 final-year projects in the Faculty of Computing.",
    "My interests extend beyond software development to artificial intelligence, intelligent transportation systems,"
    " entrepreneurship and accessible technology.",
    "I aspire to advance my research capabilities and develop intelligent solutions that create meaningful"
    " opportunities for communities in Ethiopia and beyond.",
)
SECOND_REDESIGN_INTRO = (
    "I build intelligent web and mobile applications that solve real-world challenges. My interests lie at the"
    " intersection of software engineering, artificial intelligence and technology for social impact."
)
THIRD_REDESIGN_BIO = (
    "I'm Markos Teshome Shiferaw, a software engineer based in Addis Ababa, Ethiopia, with experience building web"
    " applications, mobile products and digital learning platforms.",
    "I graduated from Bahir Dar University with a CGPA of 3.85/4.00. My team's AI-powered Road Traffic Control System"
    " ranked second among 114 final-year projects in the Faculty of Computing.",
    "Beyond software development, I've co-founded a digital services business, supported youth learning initiatives and"
    " advocated for accessible education. I'm particularly interested in how artificial intelligence can improve"
    " everyday services in Ethiopia and beyond.",
)
THIRD_REDESIGN_INTRO = (
    "I'm a software engineer based in Addis Ababa, Ethiopia, building web and mobile applications and exploring"
    " artificial intelligence for education, transportation and accessible technology."
)
BIO = (
    "I'm Markos Teshome Shiferaw, a software engineer based in Addis Ababa, Ethiopia. I build web applications, mobile"
    " products and digital learning platforms.",
    "I graduated from Bahir Dar University with a CGPA of 3.85/4.00. My team's AI-powered Road Traffic Control System"
    " ranked second among 114 final-year projects in the Faculty of Computing.",
    "I'm particularly interested in artificial intelligence, machine learning and intelligent systems that improve"
    " education, transportation and accessibility.",
    "Beyond engineering, I enjoy entrepreneurship, mentoring and supporting young people through digital learning.",
)
INTRO = (
    "I build web and mobile applications and explore how artificial intelligence can solve real-world challenges in"
    " transportation, education and digital accessibility."
)
QUESTIONS = (
    "My questions come from problems I have worked on: traffic systems that run on paper, learning tools that shut some"
    " students out, and language technology that does not understand Amharic."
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
        "Engineering practical solutions. Exploring intelligent systems.", "Engineering with curiosity and purpose.",
        "Engineering with *curiosity and purpose.*",
    ),
    (
        Profile, {}, "about_short", "\n".join(OLD_BIO), "\n".join(FIRST_REDESIGN_BIO),
        "\n".join(SECOND_REDESIGN_BIO), "\n".join(THIRD_REDESIGN_BIO), "\n".join(BIO),
    ),
    (
        Profile, {}, "intro",
        f"{FIRST_REDESIGN_INTRO} My interests extend to artificial intelligence, entrepreneurship and inclusive technology.",
        FIRST_REDESIGN_INTRO, SECOND_REDESIGN_INTRO, THIRD_REDESIGN_INTRO, INTRO,
    ),
    (
        Profile, {}, "headline",
        "Software Engineer & Full-Stack Developer", "I build software that makes *everyday services* simpler.",
    ),
    (Profile, {}, "role", "Software Engineer", "Software Engineer & Aspiring AI Researcher"),
    (Profile, {}, "focus", "", "Full-Stack & Mobile Development"),
    (Profile, {}, "exploring", "", "Applied AI & Machine Learning"),
    (ContactInformation, {}, "availability", "Open to opportunities", "Available for opportunities"),
    (
        Profile, {}, "identities",
        "Mobile developer\nAspiring AI researcher\nEntrepreneur\nYouth leader", "\n".join(ROLES),
    ),
    (Highlight, {"key": "cgpa"}, "label", "Academic GPA", "CGPA"),
    (
        Highlight, {"key": "rank"}, "label",
        "Final year projects", "Faculty final-year project competition", "Final-year projects, Faculty of Computing",
    ),
    (Highlight, {"key": "reach"}, "label", "Students reached", "Students reached through digital learning outreach"),
    (Highlight, {"key": "resources"}, "label", "Learning resources prepared", "Educational resources prepared"),
    (TechnologyGroup, {"key": "languages"}, "name", "Programming languages", "Languages", "Programming Languages"),
    (TechnologyGroup, {"key": "frontend"}, "name", "Frontend", "Frontend Development"),
    (TechnologyGroup, {"key": "backend"}, "name", "Backend", "Backend Development"),
    (TechnologyGroup, {"key": "mobile"}, "name", "Mobile development", "Mobile", "Mobile Development"),
    (TechnologyGroup, {"key": "ai"}, "name", "AI and data science", "AI and Machine Learning", "Artificial Intelligence"),
    (TechnologyGroup, {"key": "tools"}, "name", "Tools and platforms", "Tools", "Tools and Platforms"),
    (
        ResearchContent, {}, "statement",
        f"I am a software engineer and aspiring researcher. {QUESTIONS}",
        "I'm interested in applying machine learning, natural language processing and intelligent systems to practical"
        f" challenges in Ethiopia and beyond. {QUESTIONS}",
    ),
    (
        ResearchInterest, {"key": "machine-learning"}, "title",
        "Machine learning and computer vision", "Machine learning",
    ),
    (
        ResearchInterest, {"key": "machine-learning"}, "description",
        "The foundations I studied at university and continue to build on for the applied work above.",
        "The foundation under every other topic here. I studied it at university and continue to build on it.",
    ),
]

# Added once. A record that was changed or unpublished in the dashboard is left alone.
NEW_INTERESTS = [
    (
        "computer-vision", "Computer vision",
        "How software can read what a camera sees, for example to follow traffic at an intersection. I am still studying"
        " the foundations.",
    ),
    (
        "agriculture", "Agricultural AI and crop yield forecasting",
        "How forecasts built from weather, soil and harvest records could help farmers plan. This is a future direction."
        " I have not done research in it yet.",
    ),
]
# Technologies that move from the group "ai" to their own group.
MACHINE_LEARNING = ("Machine Learning", "PyTorch", "TensorFlow")

PORTRAIT_TITLE = "Formal portrait"
PORTRAIT_ALT = "Portrait of Markos Teshome Shiferaw, wearing a navy suit and white shirt"
FORMER_TITLE = "Homepage portrait"  # The desk photo of the second redesign. It stays in the library, not public.


class Command(BaseCommand):
    help = (
        "Puts the texts and the portrait of the redesign into the database. A text changes only while it is still one"
        " that this command or the first import wrote, and a photo chosen in the dashboard stays. Safe to run again."
    )

    def add_arguments(self, parser):
        parser.add_argument("--portrait", type=Path, help="Photo for the top of the homepage.")

    @transaction.atomic
    def handle(self, portrait=None, **options):
        for model, lookup, field, *old, new in CHANGES:
            record = model.objects.filter(**lookup).first()
            name = f"{model._meta.verbose_name} {field.replace('_', ' ')}{' ' + lookup['key'] if lookup else ''}"
            current = getattr(record, field).replace("\r\n", "\n").strip() if record else None
            if current == new:
                self.stdout.write(f"Already up to date: {name}")
            elif current in old:
                setattr(record, field, new)
                record.full_clean()
                record.save()
                self.stdout.write(f"Updated: {name}")
            else:
                self.stdout.write(f"Kept your own text: {name}")
        self.add_interests()
        self.split_machine_learning()
        if portrait:
            self.choose(portrait)

    def add_interests(self):
        research = ResearchContent.objects.first()
        if research is None:
            return
        for step, (key, title, description) in enumerate(NEW_INTERESTS, start=1):
            _, added = ResearchInterest.objects.get_or_create(
                key=key,
                defaults={
                    "research": research, "title": title, "description": description, "published": True,
                    "order": 100 + step * 10,
                },
            )
            self.stdout.write(f"{'Added' if added else 'Already there'}: research interest {key}")

    def split_machine_learning(self):
        """Runs once: later moves made in the dashboard stay."""
        ai = TechnologyGroup.objects.filter(key="ai").first()
        if ai is None or TechnologyGroup.objects.filter(key="machine-learning").exists():
            return
        group = TechnologyGroup.objects.create(
            key="machine-learning", name="Machine Learning", order=ai.order + 5, published=ai.published
        )
        moved = Technology.objects.filter(group=ai, name__in=MACHINE_LEARNING).update(group=group)
        self.stdout.write(f"Added: technology group machine-learning with {moved} technologies")

    def choose(self, path):
        profile = Profile.objects.first()
        if profile is None:
            raise CommandError("Import the content first.")
        former = profile.portrait
        if former and former.title != FORMER_TITLE:
            self.stdout.write("Kept the portrait chosen in the dashboard")
            return
        profile.portrait = self.picture(path)
        profile.save()
        self.stdout.write("Updated: profile portrait")
        if former:
            former.published = False
            former.save()
            self.stdout.write(f"Kept in the media library, no longer public: {former.title}")

    def picture(self, path):
        picture = Picture.objects.filter(title=PORTRAIT_TITLE).first()
        if picture is None:
            if not path.is_file():
                raise CommandError(f"There is no file {path}")
            picture = Picture(title=PORTRAIT_TITLE, alt=PORTRAIT_ALT)
            picture.image = ContentFile(path.read_bytes(), name=path.name)
        picture.published = True
        picture.full_clean()
        picture.save()
        return picture
