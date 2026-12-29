import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';
import { AboutPreview } from '@/sections/AboutPreview';
import { ContactPreview } from '@/sections/ContactPreview';
import { ExperiencePreview } from '@/sections/ExperiencePreview';
import { Expertise } from '@/sections/Expertise';
import { FeaturedProjects } from '@/sections/FeaturedProjects';
import { Hero } from '@/sections/Hero';
import { Highlights } from '@/sections/Highlights';
import { Recognition } from '@/sections/Recognition';
import { Research } from '@/sections/Research';
import { siteUrl } from '@/services/config';

export function HomePage() {
  usePageSeo('home');
  const { profile, contact, education, socialLinks } = usePortfolio();

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.fullName,
    alternateName: [profile.preferredName, profile.nativeName],
    jobTitle: profile.role,
    description: profile.intro,
    email: `mailto:${contact.email}`,
    nationality: 'Ethiopian',
    address: { '@type': 'PostalAddress', addressLocality: 'Addis Ababa', addressCountry: 'ET' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: education.university },
    knowsAbout: ['Full-stack development', 'React', 'Django', 'Flutter', 'Natural language processing'],
    sameAs: socialLinks.filter((link) => link.id !== 'email').map((link) => link.url),
    ...(siteUrl && { url: siteUrl }),
  };

  return (
    <>
      <script type="application/ld+json">{JSON.stringify(person)}</script>
      <Hero />
      <Highlights />
      <AboutPreview />
      <FeaturedProjects />
      <Expertise />
      <ExperiencePreview />
      <Research compact />
      <Recognition />
      <ContactPreview />
    </>
  );
}
