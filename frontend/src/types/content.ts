/**
 * Shapes of all portfolio content. The Django API returns the same shapes,
 * already translated for the requested language (see backend/content/serializers.py).
 */

/** Editorial controls shared by everything that will be managed in the admin. */
export interface Publishable {
  /** Missing means published. Unpublished items are removed before they reach the browser. */
  published?: boolean;
  /** Lower numbers come first. Items without one keep their source order. */
  order?: number;
}

/** ISO "2026" or "2026-06". */
export type PartialDate = string;

export interface Profile {
  fullName: string;
  preferredName: string;
  /** Name in Ethiopic script, shown as a secondary detail. */
  nativeName: string;
  /** Short job title, e.g. for the footer and structured data. */
  role: string;
  /** The large sentence of the homepage. Asterisks mark the words to stress. */
  headline: string;
  /** Listed on the About page. */
  identities: string[];
  languages: { name: string; level: string }[];
  intro: string;
  /** Short facts below the headline. */
  focus?: string;
  exploring?: string;
  /** Replaces the hero photo in public/images. Set in the dashboard. */
  portrait?: ContentImage;
  /** Optional second photo for the About page, e.g. from graduation. */
  aboutImage?: ContentImage;
  resumeSummary: string;
  academicSummary: string;
  about: { lead: string; short: string[]; long: string[] };
  ambition: string;
}

export interface ContactInformation {
  email: string;
  location: string;
  /** Null hides the availability status. */
  availability: string | null;
}

export interface WebsiteSettings {
  closingLine: string;
  /** How many featured projects the homepage shows. */
  homepageProjects: number;
  /** Providers studied with whose certificate titles are not confirmed yet. */
  otherTrainingProviders: string[];
  /** How long contact messages are kept. Only sent by the API, which is what stores them. */
  messageRetentionDays?: number;
}

export interface Highlight extends Publishable {
  id: string;
  value: string;
  suffix?: string;
  label: string;
  detail: string;
  icon: 'graduation' | 'award' | 'users' | 'book';
}

export interface ContentImage {
  /** Path under public/, e.g. "/projects/nilewing/home.webp", or an https URL. */
  src: string;
  alt: string;
  caption?: string;
}

export interface ProjectImage extends ContentImage, Publishable {
  /** Decides the frame drawn around the screenshot. Default: desktop. */
  device?: 'desktop' | 'mobile';
}

export interface ProjectVideo {
  /** A YouTube link, or an .mp4/.webm file. */
  url: string;
  title: string;
}

export type ProjectLinkType =
  | 'live'
  | 'demo'
  | 'github'
  | 'frontend-repo'
  | 'backend-repo'
  | 'mobile-repo'
  | 'api-docs'
  | 'google-play'
  | 'app-store'
  | 'youtube'
  | 'paper'
  | 'docs'
  | 'custom';

export interface ProjectLink {
  type: ProjectLinkType;
  url: string;
  /** Overrides the default label for the type. Required for "custom". */
  label?: string;
  order?: number;
  /** Set to false to keep a link on file without showing it. Missing means visible. */
  visible?: boolean;
}

export interface ProjectCategory extends Publishable {
  id: string;
  name: string;
}

export type ProjectStatus = 'live' | 'completed' | 'in-development';

export type ProjectArtKind =
  | 'intersection'
  | 'fidel'
  | 'transit'
  | 'tokens'
  | 'market'
  | 'board'
  | 'river'
  | 'chat'
  | 'match'
  | 'modules';

export interface Project extends Publishable {
  slug: string;
  title: string;
  shortTitle?: string;
  /** Category ids. */
  categories: string[];
  summary: string;
  featured: boolean;
  /** Illustration used until there is a screenshot. */
  art: ProjectArtKind;
  /** Technology names, matching Technology.name where one exists. */
  technologies: string[];
  features: string[];
  achievement?: string;
  context?: string;
  status?: ProjectStatus;
  start?: PartialDate;
  end?: PartialDate;
  images?: ProjectImage[];
  video?: ProjectVideo;
  links?: ProjectLink[];
  /** Case study sections. Any that are missing are not rendered. */
  overview?: string[];
  problem?: string[];
  objectives?: string[];
  solution?: string[];
  architecture?: { layer: string; tech: string; purpose: string }[];
  responsibilities?: string[];
  team?: string;
  challenges?: { challenge: string; response: string }[];
  results?: string[];
  lessons?: string[];
}

export interface ExperienceAchievement {
  text: string;
  /** Shown without opening the details. */
  highlight?: boolean;
}

export interface Experience extends Publishable {
  id: string;
  organisation: string;
  /** Official logo, only when supplied and permitted. Initials are shown otherwise. */
  logo?: ContentImage;
  website?: string;
  role: string;
  employmentType?: 'internship' | 'contract' | 'full-time' | 'part-time' | 'founder' | 'volunteer';
  workMode?: 'remote' | 'onsite' | 'hybrid';
  location?: string;
  start: PartialDate;
  /** Null means the role is current. */
  end: PartialDate | null;
  summary: string;
  achievements: ExperienceAchievement[];
  technologies: string[];
  /** Project slugs. */
  relatedProjects: string[];
  certificateUrl?: string;
  /** Community or business work, left out of the software roles in the resume. */
  nonTechnical?: boolean;
}

export interface Education {
  degree: string;
  shortDegree: string;
  university: string;
  institute: string;
  faculty: string;
  start: PartialDate;
  end: PartialDate;
  cgpa: string;
  exitExam: string;
  rank: string;
  coursework: string[];
  finalProjectSlug: string;
  ambition: string;
}

export interface Technology extends Publishable {
  name: string;
  group: string;
  /** Technologies that imply this one, used to link it to projects and roles. */
  impliedBy?: string[];
  /** Still being studied. Everything else is classified from projects and roles. */
  exploring?: boolean;
}

export interface TechnologyGroup extends Publishable {
  id: string;
  name: string;
}

export interface Award extends Publishable {
  id: string;
  title: string;
  organisation: string;
  date: PartialDate;
  description?: string;
  relatedProject?: string;
  image?: ContentImage;
  certificate?: ContentImage;
  verifyUrl?: string;
}

export type CertificationCategory = 'software' | 'ai' | 'leadership' | 'digital-skills' | 'accessibility';

export interface Certification extends Publishable {
  id: string;
  name: string;
  issuer: string;
  category: CertificationCategory;
  issued?: PartialDate;
  expires?: PartialDate;
  credentialId?: string;
  verifyUrl?: string;
  image?: ContentImage;
}

export type LeadershipTheme = 'youth' | 'representation' | 'community' | 'entrepreneurship';

export interface Leadership extends Publishable {
  id: string;
  title: string;
  organisation: string;
  start: PartialDate;
  end: PartialDate | null;
  description: string;
  /** One verified figure that shows the scale of the work. */
  impact?: { value: string; label: string };
  activities?: string[];
  theme: LeadershipTheme;
  featured?: boolean;
  images?: ContentImage[];
}

export interface Service extends Publishable {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
  icon: 'globe' | 'layers' | 'smartphone' | 'plug' | 'graduation' | 'wrench';
}

export interface Resume extends Publishable {
  id: 'engineering' | 'academic';
  title: string;
  description: string;
  path: string;
  /** Approved public PDF. The download button appears once the file exists. */
  pdf: string;
}

export interface SocialLink extends Publishable {
  id: 'github' | 'linkedin' | 'email';
  label: string;
  handle: string;
  url: string;
}

export interface ResearchInterest extends Publishable {
  id: string;
  title: string;
  description: string;
}

export interface ResearchContent {
  statement: string;
  /** Short topic list for the academic CV. */
  topics: string[];
  interests: ResearchInterest[];
  explorations: { id: string; title: string; description: string; projectSlug?: string }[];
}

export interface PortfolioContent {
  settings: WebsiteSettings;
  profile: Profile;
  contact: ContactInformation;
  highlights: Highlight[];
  categories: ProjectCategory[];
  projects: Project[];
  experience: Experience[];
  education: Education;
  technologyGroups: TechnologyGroup[];
  technologies: Technology[];
  awards: Award[];
  certifications: Certification[];
  leadership: Leadership[];
  services: Service[];
  resumes: Resume[];
  socialLinks: SocialLink[];
  research: ResearchContent;
}
