import { ResumeEntry, ResumeSection, ResumeSheet } from '@/components/common/Resume';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';
import { formatMonth, formatPeriod } from '@/utils/format';

export function AcademicCvPage() {
  usePageSeo('academicCv');
  const { profile, education, research, projects, awards, leadership, experience, certifications, technologies } =
    usePortfolio();
  const finalProject = projects.find((project) => project.slug === education.finalProjectSlug);
  return (
    <ResumeSheet
      title="Software Engineering Graduate and Aspiring Researcher"
      summary={profile.academicSummary}
      kind="academic"
    >
      <ResumeSection title="Education">
        <ResumeEntry
          title={education.degree}
          detail={`${education.university}, ${education.institute}, ${education.faculty}`}
          period={formatPeriod(education.start, education.end)}
          points={[
            `CGPA ${education.cgpa}/4.00`,
            `National Exit Examination ${education.exitExam}`,
            education.rank,
            `Relevant coursework: ${education.coursework.join(', ')}`,
          ]}
        />
      </ResumeSection>
      <ResumeSection title="Research interests">
        <p>{research.topics.join(', ')}</p>
        <p>{education.ambition}</p>
      </ResumeSection>
      {finalProject && (
        <ResumeSection title="Final year project">
          <ResumeEntry
            title={finalProject.title}
            detail="team project"
            period={finalProject.start && formatPeriod(finalProject.start, finalProject.end ?? finalProject.start)}
            text={finalProject.summary}
            points={finalProject.responsibilities}
          />
        </ResumeSection>
      )}
      <ResumeSection title="Awards">
        {awards.map((award) => (
          <ResumeEntry
            key={award.id}
            title={award.title}
            detail={award.organisation}
            period={formatMonth(award.date)}
            text={award.description}
          />
        ))}
      </ResumeSection>
      <ResumeSection title="Leadership and community engagement">
        {leadership.map((role) => (
          <ResumeEntry
            key={role.id}
            title={role.title}
            detail={role.organisation}
            period={formatPeriod(role.start, role.end)}
            text={role.description}
            points={role.activities}
          />
        ))}
      </ResumeSection>
      <ResumeSection title="Professional experience">
        {experience
          .filter((role) => !role.nonTechnical)
          .map((role) => (
            <ResumeEntry
              key={role.id}
              title={role.role}
              detail={role.organisation}
              period={formatPeriod(role.start, role.end)}
              text={role.summary}
            />
          ))}
      </ResumeSection>
      <ResumeSection title="Certificates and training">
        <ul className="list-disc pl-5 marker:text-brand">
          {certifications.map((item) => (
            <li key={item.id}>
              {item.name}, {item.issuer}
              {item.issued && `, ${formatMonth(item.issued)}`}
            </li>
          ))}
        </ul>
      </ResumeSection>
      <ResumeSection title="Skills and languages">
        <p>
          {technologies
            .filter((item) => ['languages', 'backend', 'databases', 'ai', 'machine-learning'].includes(item.group))
            .map((item) => item.name)
            .join(', ')}
        </p>
        <p>{profile.languages.map((item) => `${item.name} (${item.level.toLowerCase()})`).join(', ')}</p>
      </ResumeSection>
    </ResumeSheet>
  );
}
