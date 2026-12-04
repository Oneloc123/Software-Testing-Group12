import { expect, type Page } from '@playwright/test';
import { env } from '../config/env.config';
import { URLS } from '../config/urls';

export class LoginPage {
  constructor(readonly page: Page) {}
  async login(): Promise<void> {
    await this.page.goto(URLS.login, { waitUntil: 'domcontentloaded' });
    const username = this.page.getByLabel('Username', { exact: true });
    const deploying = this.page.getByText("We're deploying a fresh update", { exact: true });
    await expect(username.or(deploying).first()).toBeVisible();
    if (await deploying.isVisible()) {
      await username.waitFor({ state: 'visible', timeout: 90_000 }).catch(() => {
        throw new Error('Horilla Demo maintenance: the login form did not return while the demo was deploying.');
      });
    }
    await username.fill(env.username);
    await this.page.getByLabel('Password', { exact: true }).fill(env.password);
    await this.page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await expect(this.page).toHaveURL(/\/dashboard\//);
    await expect(this.page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  }
}
