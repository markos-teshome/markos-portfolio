/** Kept apart from the form logic so the homepage does not load the validation library. */
export const inquiryTypes = ['employment', 'freelance', 'academic', 'research', 'networking', 'other'] as const;
export type InquiryType = (typeof inquiryTypes)[number];

export const isInquiryType = (value: unknown): value is InquiryType => inquiryTypes.some((type) => type === value);
