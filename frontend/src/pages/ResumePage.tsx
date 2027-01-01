import { ResumeEntry, ResumeSection, ResumeSheet } from '@/components/common/Resume';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';
import { formatMonth, formatPeriod } from '@/utils/format';

export function ResumePage() {
  usePageSeo('resume');
  const { profile, technologyGroups, technologies, experience, projects, education, awards } = usePortfolio();
  return (
    <ResumeSheet
      title="Software Engineer"
      summary={profile.resumeSummary}
      kind="engineering"
    >
      <ResumeSection title="Technical skills">
        <dl className="space-y-1">
          {technologyGroups.map((group) => (
            <div key={group.id} className="sm:grid sm:grid-cols-[13rem_1fr] sm:gap-4 print:grid print:grid-cols-[11rem_1fr]">
              <dt className="font-semibold">
                {group.name}
                {technologies.filter((item) => item.group === group.id).every((item) => item.exploring) && ' (exploring)'}
              </dt>
              <dd>{technologies
                  .filter((item) => item.group === group.id)
                  .map((item) => item.name)
                  .join(', ')}</dd>
            </div>
          ))}
        </dl>
      </ResumeSection>
      <ResumeSection title="Experience">
        {experience
          .filter((role) => !role.nonTechnical)
          .map((role) => (
            <ResumeEntry
              key={role.id}
              title={role.role}
              detail={[role.organisation, role.location && role.workMode === 'remote' ? `${role.location} (remote)` : role.location]
                .filter(Boolean)
                .join(', ')}
              period={formatPeriod(role.start, role.end)}
              points={role.achievements.map((item) => item.text)}
            />
          ))}
      </ResumeSection>
      <ResumeSection title="Projects">
        {projects
          .filter((project) => project.featured)
          .map((project) => (
            <ResumeEntry
              key={project.slug}
              title={project.title}
              detail={project.technologies.join(', ')}
              period={project.start && formatPeriod(project.start, project.end ?? project.start)}
              text={project.summary}
              points={[
                project.achievement,
                project.links?.some((link) => link.type === 'google-play') ? 'Available on Google Play' : undefined,
              ].filter((point) => point !== undefined)}
            />
          ))}
      </ResumeSection>
      <ResumeSection title="Education and awards">
        <ResumeEntry
          title={education.degree}
          detail={education.university}
          period={formatPeriod(education.start, education.end)}
          text={`CGPA ${education.cgpa}/4.00. National Exit Examination ${education.exitExam}.`}
        />
        <ul className="list-disc pl-5 marker:text-brand">
          {awards.map((award) => (
            <li key={award.id}>
              {award.title}: {award.description ?? award.organisation} {formatMonth(award.date)}
            </li>
          ))}
        </ul>
      </ResumeSection>
      <ResumeSection title="Languages">
        <p>{profile.languages.map((item) => `${item.name} (${item.level.toLowerCase()})`).join(', ')}</p>
      </ResumeSection>
    </ResumeSheet>
  );
}
