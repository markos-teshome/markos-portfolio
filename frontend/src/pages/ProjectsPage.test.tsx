import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithContent } from '@/test/render';
import { ProjectsPage } from './ProjectsPage';

const setup = (url = '/projects') => renderWithContent(<ProjectsPage />, url);

describe('ProjectsPage', () => {
  it('filters by category and by search, then recovers from no results', async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.getByRole('status')).toHaveTextContent('10 of 10 projects');

    await user.click(screen.getByRole('button', { name: 'Artificial Intelligence' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 of 10');
    expect(screen.getByRole('link', { name: 'Amharic Hate Speech Detection' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search projects'), 'zzz');
    expect(screen.getByText('No projects match')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('status')).toHaveTextContent('10 of 10');
  });

  it('reads filters from the URL and ignores unknown ones', () => {
    setup('/projects?category=Nonsense&q=moodle');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('1 of 10');
  });

  it('applies shared filter links and can clear them', async () => {
    setup('/projects?tech=flutter&status=live&sort=newest');
    expect(screen.getByLabelText('Technology')).toHaveValue('flutter');
    expect(screen.getByLabelText('Status')).toHaveValue('live');
    expect(screen.getByLabelText('Sort by')).toHaveValue('newest');
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('status')).toHaveTextContent('10 of 10');
  });

  it('keeps every filter when several change at once', async () => {
    setup();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Mobile Applications' }));
      fireEvent.change(screen.getByLabelText('Technology'), { target: { value: 'flutter' } });
      fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'live' } });
    });
    await act(async () => undefined);
    expect(screen.getByRole('button', { name: 'Mobile Applications' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Technology')).toHaveValue('flutter');
    expect(screen.getByLabelText('Status')).toHaveValue('live');
  });
});
