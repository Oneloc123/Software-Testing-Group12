import type { Page, TestInfo } from '@playwright/test';
export { fieldWarnings, observeFormAction, saveForm } from '../Preconditions/utils/form-observation';

export type Assessment = 'website-defect' | 'not-reproduced' | 'needs-requirement' | 'inconclusive';

export async function assess(
  info: TestInfo,
  page: Page,
  assessment: Assessment,
  summary: string,
  observation: unknown,
): Promise<void> {
  await info.attach('observation', {
    body: JSON.stringify({ assessment, summary, observation }, null, 2),
    contentType: 'application/json',
  });
  info.annotations.push({ type: 'defect-assessment', description: assessment });
  info.annotations.push({ type: 'defect-summary', description: summary });
  try {
    await info.attach('defect-evidence', {
      body: await page.screenshot({ fullPage: true, timeout: 5000 }),
      contentType: 'image/png',
    });
  } catch (error) {
    info.annotations.push({ type: 'evidence-error', description: String(error) });
  }
  if (assessment === 'website-defect') throw new Error('Website: ' + summary);
}
