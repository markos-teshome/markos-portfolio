import { buildMailto, contactSchema, formatMessage, submitContact, type ContactValues } from './contact';

const values: ContactValues = {
  name: 'Ada Example',
  email: 'ada@example.com',
  inquiryType: 'freelance',
  subject: 'Site & app',
  message: 'I would like to talk about a project.\nThanks',
};

describe('contact service', () => {
  it('accepts valid input and rejects invalid input', () => {
    expect(contactSchema.safeParse(values).success).toBe(true);
    const result = contactSchema.safeParse({ ...values, name: ' ', email: 'nope', message: 'short', inquiryType: '' });
    expect(result.error?.issues.map((issue) => issue.path[0]).sort()).toEqual([
      'email',
      'inquiryType',
      'message',
      'name',
    ]);
  });

  it('encodes the email draft', () => {
    const body = formatMessage(values, 'Inquiry type: Freelance project');
    const url = new URL(buildMailto('me@example.com', values.subject, body));
    expect(url.searchParams.get('subject')).toBe('Site & app');
    expect(url.searchParams.get('body')).toBe(body);
    expect(body).toContain(values.message);
    expect(body).toContain('Freelance project');
  });

  it('returns a draft, not a sent status, when there is no API', async () => {
    expect((await submitContact('me@example.com', values, 'x')).status).toBe('draft');
  });
});
