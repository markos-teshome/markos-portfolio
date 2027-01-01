import { site } from '../config/site.ts';
import type { ContactInformation, Highlight, Profile, Resume, WebsiteSettings } from '../types/content';

export const settings: WebsiteSettings = {
  closingLine: 'Building practical technology for meaningful problems.',
  homepageProjects: 4,
  otherTrainingProviders: ['freeCodeCamp', 'Udacity', 'Kaggle', 'HP LIFE'],
};

export const contact: ContactInformation = {
  email: site.email,
  location: 'Addis Ababa, Ethiopia',
  availability: 'Available for opportunities',
};

export const profile: Profile = {
  fullName: site.name,
  preferredName: 'Mark',
  nativeName: 'ማርቆስ ተሾመ ሽፈራው',
  role: 'Software Engineer & Aspiring AI Researcher',
  headline: 'I build software that makes *everyday services* simpler.',
  identities: [
    'Full-Stack Developer',
    'Mobile Application Developer',
    'Aspiring AI Researcher',
    'Technology Entrepreneur',
    'Digital Inclusion Advocate',
  ],
  languages: [
    { name: 'Amharic', level: 'Native' },
    { name: 'English', level: 'Professional working proficiency' },
  ],
  intro:
    'I build web and mobile applications and explore how artificial intelligence can solve real-world challenges in transportation, education and digital accessibility.',
  focus: 'Full-Stack & Mobile Development',
  exploring: 'Applied AI & Machine Learning',
  resumeSummary:
    'Software engineer working across web and mobile with Django, React, Next.js, Flutter and PostgreSQL. Experience with learning platforms used by more than 200 students, WordPress sites, marketplace software and call center systems, much of it remote. BSc in Software Engineering, CGPA 3.85/4.00.',
  academicSummary:
    "Software Engineering graduate with a CGPA of 3.85/4.00 and a final year project ranked second among 114 in the Faculty of Computing. Seeking a master's degree in artificial intelligence or computer science to study intelligent transportation, accessible technology and data-driven public services.",
  about: {
    lead: 'Engineering with *curiosity and purpose.*',
    short: [
      "I'm Markos Teshome Shiferaw, a software engineer based in Addis Ababa, Ethiopia. I build web applications, mobile products and digital learning platforms.",
      "I graduated from Bahir Dar University with a CGPA of 3.85/4.00. My team's AI-powered Road Traffic Control System ranked second among 114 final-year projects in the Faculty of Computing.",
      "I'm particularly interested in artificial intelligence, machine learning and intelligent systems that improve education, transportation and accessibility.",
      'Beyond engineering, I enjoy entrepreneurship, mentoring and supporting young people through digital learning.',
    ],
    long: [
      'I am a software engineer from Ethiopia, and you can call me Mark. I build web applications with React, Next.js and Django, and mobile applications with Flutter.',
      'I studied at Bahir Dar University from 2022 to 2026. For our final year project, my team built a road traffic control system that brings citations, fine payments, complaints and violation records onto web and mobile.',
      'Alongside my studies I worked remotely for Doctor Nega Education Center in Columbus, Ohio, building Moodle platforms with synchronized text highlighting and text-to-speech. I also interned at Alyah Software Development on a marketplace, and later customized WordPress sites and call center software for Norrvik in Riyadh.',
      'In 2024 I co-founded Dream More, a digital services business offering tutoring, website and AI training, and branding.',
      'I also spent three years as a volunteer representative for students with disabilities at my university, and as an ambassador for the e-SHE Youth Advisory Group. That work is a large part of why I care about accessible technology.',
      'Artificial intelligence is where I want to go deeper. I am studying machine learning and natural language processing, with a particular interest in Amharic.',
    ],
  },
  ambition:
    'To develop practical, accessible and intelligent software that solves meaningful problems in Ethiopia, across Africa and beyond.',
};

export const highlights: Highlight[] = [
  {
    id: 'cgpa',
    value: '3.85',
    suffix: '/4.00',
    label: 'CGPA',
    detail: 'BSc Software Engineering',
    icon: 'graduation',
  },
  {
    id: 'rank',
    value: '2nd',
    suffix: ' of 114',
    label: 'Final-year projects, Faculty of Computing',
    detail: 'Faculty of Computing, 2026',
    icon: 'award',
  },
  {
    id: 'reach',
    value: '12,000+',
    label: 'Students reached through digital learning outreach',
    detail: 'Outreach across eight campuses',
    icon: 'users',
  },
  {
    id: 'resources',
    value: '500+',
    label: 'Educational resources prepared',
    detail: 'Kindergarten to Grade 12',
    icon: 'book',
  },
];

export const resumes: Resume[] = [
  {
    id: 'engineering',
    title: 'Engineering Resume',
    description: 'Skills, software roles and projects',
    path: '/resume',
    pdf: '/documents/Markos_Teshome_CV.pdf',
  },
  {
    id: 'academic',
    title: 'Academic CV',
    description: 'Education, research interests and awards',
    path: '/academic-cv',
    pdf: '/documents/Markos_Academic_CV.pdf',
  },
];
