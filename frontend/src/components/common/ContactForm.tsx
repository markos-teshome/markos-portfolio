import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, LoaderCircle, Send } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { t } from '@/text';
import { Button } from '@/components/ui/Button';
import { useCopy } from '@/hooks/useCopy';
import { useSlow } from '@/hooks/useSlow';
import { useApi } from '@/services/config';
import {
  ContactError,
  contactSchema,
  formatMessage,
  submitContact,
  type ContactErrorKey,
  type ContactOutcome,
  type ContactValues,
} from '@/services/contact';
import { inquiryTypes } from '@/services/contact-types';

interface FieldProps {
  id: keyof ContactValues;
  label: string;
  error?: string;
  className?: string;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string; className: string }) => ReactNode;
}

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 text-[0.9375rem] text-danger">
      {error}
    </p>
  );
}

function Field({ id, label, error, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-error` : undefined,
        className: 'field',
      })}
      <FieldError id={id} error={error} />
    </div>
  );
}

interface Props {
  recipient: string;
  defaults?: Partial<ContactValues>;
  /** How long the server keeps messages, shown before sending. */
  retentionDays?: number;
}

export function ContactForm({ recipient, defaults, retentionDays }: Props) {
  const copy = useCopy();
  const [outcome, setOutcome] = useState<ContactOutcome | null>(null);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '', ...defaults },
  });

  const slow = useSlow(isSubmitting);

  const errorFor = (field: keyof ContactValues) => {
    const key = errors[field]?.message as ContactErrorKey | undefined;
    return key && t(`forms.errors.${key}`);
  };
  const inquiryLine = (values: ContactValues) =>
    t('forms.contact.inquiryLine', { type: t(`forms.inquiries.${values.inquiryType}`) });

  const onSubmit = async (values: ContactValues) => {
    if (isSubmitting) return;
    setOutcome(null);
    try {
      const result = await submitContact(recipient, values, inquiryLine(values));
      setOutcome(result);
      if (result.status === 'sent') {
        toast.success(t('forms.contact.sentToast'));
        reset();
      } else {
        window.location.assign(result.mailto);
      }
    } catch (error) {
      const reason = error instanceof ContactError ? error.reason : 'failed';
      toast.error(t(`forms.contact.${reason}`, { email: recipient }), { duration: 10_000 });
    }
  };

  const inquiryError = errorFor('inquiryType');

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
      <fieldset
        className="min-w-0 sm:col-span-2"
        aria-describedby={inquiryError ? 'inquiryType-error' : undefined}
      >
        <legend className="mb-2 font-medium">{t('forms.contact.inquiryType')}</legend>
        <div className="grid gap-2.5 min-[420px]:grid-cols-2">
          {inquiryTypes.map((type) => (
            <label
              key={type}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border border-line-strong/50 px-3.5 py-2 text-[0.9375rem] font-medium leading-snug transition-colors hover:border-ink has-checked:border-brand has-checked:bg-brand-faint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input
                {...register('inquiryType')}
                type="radio"
                value={type}
                aria-invalid={Boolean(inquiryError)}
                className="size-4 shrink-0 accent-(--brand-solid) outline-none"
              />
              {t(`forms.inquiries.${type}`)}
            </label>
          ))}
        </div>
        <FieldError id="inquiryType" error={inquiryError} />
      </fieldset>
      <Field id="name" label={t('forms.contact.name')} error={errorFor('name')}>
        {(props) => <input {...props} {...register('name')} type="text" autoComplete="name" />}
      </Field>
      <Field id="email" label={t('forms.contact.email')} error={errorFor('email')}>
        {(props) => <input {...props} {...register('email')} type="email" autoComplete="email" />}
      </Field>
      <Field id="subject" label={t('forms.contact.subject')} error={errorFor('subject')} className="sm:col-span-2">
        {(props) => <input {...props} {...register('subject')} type="text" />}
      </Field>
      <Field id="message" label={t('forms.contact.message')} error={errorFor('message')} className="sm:col-span-2">
        {(props) => <textarea {...props} {...register('message')} rows={6} />}
      </Field>

      {useApi && (
        <div aria-hidden className="sr-only">
          <input {...register('website')} type="text" tabIndex={-1} autoComplete="off" />
        </div>
      )}

      <div className="sm:col-span-2">
        {useApi && retentionDays !== undefined && (
          <p className="mb-4 text-[0.9375rem] text-muted">{t('forms.contact.stored', { days: retentionDays })}</p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <LoaderCircle aria-hidden className="animate-spin" /> : <Send aria-hidden />}
          {t(isSubmitting ? 'forms.contact.sending' : useApi ? 'forms.contact.send' : 'forms.contact.openAsEmail')}
        </Button>
        {!useApi && <p className="mt-3 text-[0.9375rem] text-muted">{t('forms.contact.draftNote')}</p>}
        <div role="status">
          {slow && <p className="fade-in mt-3 text-[0.9375rem] text-muted">{t('forms.contact.sendingSlow')}</p>}
          {outcome?.status === 'sent' && (
            <p className="fade-in mt-5 rounded-xl border border-positive/50 bg-positive/8 p-4 font-medium">{t('forms.contact.sent')}</p>
          )}
          {outcome?.status === 'draft' && (
            <div className="mt-5 rounded-[10px] border border-line-strong/60 bg-surface p-4">
              <p>
                {t('forms.contact.notSentYet')}{' '}
                <a href={`mailto:${recipient}`} className="link break-all text-brand-text">
                  {recipient}
                </a>
              </p>
              <Button
                variant="secondary"
                onClick={() => copy(formatMessage(getValues(), inquiryLine(getValues())), t('forms.contact.messageCopied'))}
                className="mt-3"
              >
                <Copy aria-hidden /> {t('forms.contact.copyMessage')}
              </Button>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
