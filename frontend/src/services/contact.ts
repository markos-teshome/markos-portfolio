import { z } from 'zod';
import type { Dictionary } from '@/locales/en';
import { useApi } from './config';
import { inquiryTypes } from './contact-types';

export type ContactErrorKey = keyof Dictionary['forms']['errors'];
const key = (name: ContactErrorKey) => name;

/** Messages are translation keys under forms.errors, so errors follow the language. */
export const contactSchema = z.object({
  name: z.string().trim().min(2, key('name')).max(100, key('tooLong')),
  email: z.email(key('email')),
  inquiryType: z.enum(inquiryTypes, key('inquiryType')),
  subject: z.string().trim().min(3, key('subject')).max(150, key('tooLong')),
  message: z.string().trim().min(20, key('messageShort')).max(3000, key('tooLong')),
  /** Hidden from people. Only automated senders fill it in, and the server then refuses the message. */
  website: z.string().optional(),
});

/** Why sending failed. Also the key of the text shown, under forms.contact. */
export class ContactError extends Error {
  readonly reason: 'failed' | 'unconfirmed' | 'rateLimited' | 'rejected';
  constructor(reason: ContactError['reason']) {
    super(reason);
    this.reason = reason;
  }
}

export type ContactValues = z.infer<typeof contactSchema>;

/** The form as plain text, used for the email draft and the copy button. */
export function formatMessage(values: ContactValues, inquiryLine: string): string {
  return `${values.message}\n\n${values.name}\n${values.email}\n${inquiryLine}`;
}

export function buildMailto(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export type ContactOutcome = { status: 'sent' } | { status: 'draft'; mailto: string };

/**
 * With an API, resolves to "sent" only after the server accepts the message and
 * throws otherwise. Without one, returns an email draft for the visitor to send.
 */
export async function submitContact(to: string, values: ContactValues, inquiryLine: string): Promise<ContactOutcome> {
  if (!useApi) {
    return { status: 'draft', mailto: buildMailto(to, values.subject, formatMessage(values, inquiryLine)) };
  }
  const { postContact } = await import('./api');
  await postContact(values);
  return { status: 'sent' };
}
