import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@/i18n';
import * as contact from '@/services/contact';
import { ContactForm } from './ContactForm';

async function fillForm() {
  const user = userEvent.setup();
  const fill = async (label: string, text: string) => {
    await user.click(screen.getByLabelText(label));
    await user.paste(text);
  };
  await fill('Full name', 'Ada Example');
  await fill('Email address', 'ada@example.com');
  await user.click(screen.getByLabelText('Something else'));
  await fill('Subject', 'Hello there');
  await fill('Message', 'A message that is long enough.');
  return user;
}

afterEach(() => vi.restoreAllMocks());

describe('ContactForm', () => {
  it('shows linked errors and focuses the first invalid field', async () => {
    render(<ContactForm recipient="me@example.com" />);
    await userEvent.click(screen.getByRole('button', { name: 'Open as email' }));
    const name = await screen.findByLabelText('Full name');
    expect(name).toHaveAccessibleDescription('Enter your full name.');
    expect(screen.getByLabelText('Employment opportunity')).toHaveFocus();
    expect(screen.getByRole('group', { name: 'What is this about?' })).toHaveAccessibleDescription(
      'Choose what this is about.',
    );
  });

  it('applies prefilled values', () => {
    render(<ContactForm recipient="me@example.com" defaults={{ inquiryType: 'freelance', subject: 'API' }} />);
    expect(screen.getByLabelText('Freelance project')).toBeChecked();
    expect(screen.getByLabelText('Subject')).toHaveValue('API');
  });

  it('reports failure and keeps the message when sending fails', async () => {
    vi.spyOn(contact, 'submitContact').mockRejectedValue(new Error('offline'));
    render(<ContactForm recipient="me@example.com" />);
    const user = await fillForm();
    await user.click(screen.getByRole('button', { name: 'Open as email' }));
    expect(screen.queryByText(/message was sent/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('A message that is long enough.');
  });

  it('blocks a second submission while the first is running', async () => {
    let finish: (value: contact.ContactOutcome) => void = () => undefined;
    const submit = vi
      .spyOn(contact, 'submitContact')
      .mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<ContactForm recipient="me@example.com" />);
    const user = await fillForm();
    await user.click(screen.getByRole('button', { name: 'Open as email' }));
    const busy = await screen.findByRole('button', { name: 'Sending' });
    expect(busy).toBeDisabled();
    await user.click(busy);
    expect(submit).toHaveBeenCalledTimes(1);
    finish({ status: 'sent' });
    expect(await screen.findByText(/your message was sent/i)).toBeInTheDocument();
  });
});
