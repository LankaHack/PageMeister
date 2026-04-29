import { expect, test } from '@playwright/test';

test.describe('PageMeister core flow foundation', () => {
    test.skip(!process.env.PAGEMEISTER_E2E_BASE_URL, 'Set PAGEMEISTER_E2E_BASE_URL to a running builder URL to execute browser tests.');

    test('loads the builder shell', async ({ page }) => {
        await page.goto('/');

        await expect(page.locator('#pagemeister-app-root')).toBeVisible();
        await expect(page.getByText('PageMeister')).toBeVisible();
    });

    test('exposes import, export, and wireframe entry points', async ({ page }) => {
        await page.goto('/');

        const wireframeButton = page.getByRole('button', { name: /wireframe/i });

        await expect(page.getByRole('button', { name: /import/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /export/i })).toBeVisible();
        await expect(wireframeButton).toBeVisible();

        await wireframeButton.click();

        await expect(wireframeButton).toHaveAttribute('aria-pressed', 'true');
    });
});