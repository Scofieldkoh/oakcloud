import { describe, expect, it } from 'vitest';
import type { FormField } from '@/generated/prisma';
import { buildSubmissionPdfHtml } from '@/services/form-pdf.service';

const field = (position: number, values: Partial<FormField>): FormField => ({
  id: `field-${position}`, formId: 'form-1', tenantId: 'tenant-1', optionPresetId: null,
  type: 'SHORT_TEXT', label: '', key: `field_${position}`, placeholder: null, subtext: null, helpText: null,
  inputType: 'text', options: null, validation: null, condition: null,
  isRequired: false, hideLabel: false, isReadOnly: false, layoutWidth: 100, position,
  createdAt: new Date('2026-12-01T00:00:00Z'), updatedAt: new Date('2026-12-01T00:00:00Z'),
  ...values,
});

describe('form PDF repeat sections', () => {
  it('shows every row when a row field depends on an ordinary answer', () => {
    const prefilled = { fieldKey: 'prefill_source', operator: 'equals', value: 'company_record' };
    const html = buildSubmissionPdfHtml({
      formTitle: 'Annual Return Declaration', submittedAt: new Date('2026-12-01T00:00:00Z'),
      respondentName: null, respondentEmail: null, status: 'COMPLETED', uploads: [],
      fields: [
        field(0, { type: 'HIDDEN', key: 'prefill_source', label: 'Prefill source', inputType: null }),
        field(1, { type: 'PAGE_BREAK', inputType: 'repeat_start', key: 'people_section', label: 'People', condition: prefilled }),
        field(2, { key: 'person_name', label: 'Name', condition: prefilled }),
        field(3, { type: 'PAGE_BREAK', inputType: 'repeat_end', key: 'people_end', label: 'End people', condition: prefilled }),
      ],
      answers: { prefill_source: 'company_record', person_name: ['Alice', 'Bob', 'Carol'] },
    }).contentHtml;

    expect(html).toContain('Entry 3');
    for (const name of ['Alice', 'Bob', 'Carol']) expect(html).toContain(name);
  });
});
