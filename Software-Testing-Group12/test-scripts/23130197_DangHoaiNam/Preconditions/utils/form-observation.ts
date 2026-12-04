import { expect, type Locator, type Page, type Response } from '@playwright/test';

type InvalidField = { name: string; message: string };
type WatchedWindow = Window & { qaDefectInvalidFields?: InvalidField[] };

// A valid negative test can be blocked by native validation before a request is sent.
export async function observeFormAction(
  page: Page,
  form: Locator,
  action: () => Promise<unknown>,
  matchesResponse: (response: Response) => boolean,
  fields: string[],
) {
  await form.evaluate(element => {
    const invalidFields: InvalidField[] = [];
    (window as WatchedWindow).qaDefectInvalidFields = invalidFields;
    element.addEventListener('invalid', event => {
      const input = event.target as HTMLInputElement;
      invalidFields.push({ name: input.name, message: input.validationMessage });
    }, true);
  });
  let reply: Response | undefined;
  const onResponse = (response: Response) => {
    if (!reply && matchesResponse(response)) reply = response;
  };
  const readInvalid = () => page.evaluate(() => (window as WatchedWindow).qaDefectInvalidFields ?? []);
  page.on('response', onResponse);
  try {
    await action();
    await expect.poll(async () => reply !== undefined || (await readInvalid()).length > 0, {
      timeout: 20000,
      message: 'Không quan sát được phản hồi hoặc chặn nhập liệu tại biểu mẫu',
    }).toBe(true);
    if (reply) {
      await reply.finished();
      await page.waitForFunction(() => !document.querySelector('.htmx-request:not([type="hidden"])'));
    }
    const nativeErrors = await readInvalid();
    const visibleForm = form.filter({ visible: true }).first();
    const errors = await visibleForm.count() ? await visibleForm.evaluate((element, names) => {
      const read = (nodes: Element[]) => [...new Set(nodes
        .filter(node => node.getClientRects().length > 0)
        .map(node => node.textContent?.trim() ?? '')
        .filter(Boolean))];
      const byField = Object.fromEntries(names.map(name => {
        const field = element.querySelector('[name="' + CSS.escape(name) + '"]');
        const describedBy = (field?.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
        const ids = ['id_' + name + '_error', ...describedBy.filter(id => /error|invalid/i.test(id))];
        const explicit = ids.map(id => element.querySelector('#' + CSS.escape(id))).filter((node): node is Element => node !== null);
        const nearby = Array.from(field?.parentElement?.querySelectorAll('.errorlist,.invalid-feedback') ?? []);
        return [name, read([...explicit, ...nearby])];
      }));
      const messages = read(Array.from(element.querySelectorAll('.errorlist,.invalid-feedback,[role="alert"],.alert-warning')));
      return { byField, messages };
    }, fields) : { byField: {} as Record<string, string[]>, messages: [] as string[] };
    const status = reply?.status() ?? null;
    expect(status === null || (status >= 200 && status < 400) || (status >= 400 && status < 500 && errors.messages.length > 0),
      'Lượt kiểm tra chưa nhận được phản hồi biểu mẫu đủ căn cứ. HTTP=' + status).toBe(true);
    return { submitted: reply !== undefined, requestUrl: reply?.url(), httpStatus: status, nativeErrors, fieldErrors: errors.byField, messages: errors.messages };
  } finally {
    page.off('response', onResponse);
  }
}

export async function saveForm(page: Page, form: Locator, fields: string[]) {
  const endpoint = await form.getAttribute('hx-post') || await form.getAttribute('action') || page.url();
  const action = new URL(endpoint, page.url());
  const button = form.locator('button[type="submit"]').filter({ hasText: /^\s*Save\s*$/, visible: true }).first();
  return observeFormAction(page, form, () => button.click(),
    response => response.request().method() === 'POST'
      && new URL(response.url()).origin === action.origin
      && new URL(response.url()).pathname === action.pathname, fields);
}

export function fieldWarnings(saved: Awaited<ReturnType<typeof saveForm>>, field: string): string[] {
  return [...(saved.fieldErrors[field] ?? []), ...saved.nativeErrors.filter(error => error.name === field).map(error => error.message)];
}
