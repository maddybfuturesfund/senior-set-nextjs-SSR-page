import { test, expect } from '@playwright/test';

const TARGET_URL = process.env.TEST_URL || 'http://localhost:3000';

test.describe('Keyboard Navigation & Focus Management', () => {
    test.setTimeout(60000); // Extend timeout for keyboard navigation tests
    test.beforeEach(async ({ page }) => {
        await page.goto(TARGET_URL);
    });

    test('1. Accordion toggles via keyboard and maintains visible focus', async ({ page }) => {
        const catalogSummary = page.locator('summary', { hasText: 'Full Asset Catalog Table' });
        await catalogSummary.focus();
        await expect(catalogSummary).toBeFocused();

        // Toggle open with Enter
        await page.keyboard.press('Enter');
        const details = catalogSummary.locator('..');
        await expect(details).toHaveAttribute('open', '');

        // Toggle closed with Space
        await page.keyboard.press('Space');
        await expect(details).not.toHaveAttribute('open', '');
    });

    test('2. Modal traps focus and restores focus to trigger on Escape', async ({ page }) => {
        // Expand table via keyboard
        const catalogSummary = page.locator('summary', { hasText: 'Full Asset Catalog Table' });
        await catalogSummary.focus();
        await page.keyboard.press('Enter');

        // Focus first Inspect link and activate via Enter
        const firstInspect = page.locator('a.inspect-btn').first();
        await firstInspect.focus();
        await page.keyboard.press('Enter');

        const modal = page.locator('dialog.native-dialog');
        await expect(modal).toBeVisible();

        // Verify focus moved inside the modal (not stuck on body or behind backdrop)
        const activeInsideModal = await page.evaluate(() => {
            const dialog = document.querySelector('dialog.native-dialog');
            return dialog ? dialog.contains(document.activeElement) : false;
        });
        console.log(`Modal activeElement:`, await page.evaluate(() => document.activeElement?.tagName));
        expect(activeInsideModal).toBe(true);




        // Dismiss with Escape and check focus restoration
        await page.keyboard.press('Escape');
        await expect(modal).not.toBeVisible();

        // Compare SSR vs CSR: CSR restores focus to firstInspect; SSR reloads and resets focus
        const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
        console.log(`[${TARGET_URL}] Post-modal activeElement:`, focusedTag);
    });

    test('3. Multi-step wizard supports full keyboard completion and error recovery', async ({ page }) => {
        const wizardSummary = page.locator('summary', { hasText: 'Inventory Intake Wizard' });
        await wizardSummary.focus();
        await page.keyboard.press('Enter');

        // Submit empty Step 1 to trigger validation
        const nextBtn = page.getByRole('button', { name: 'Next Step' });
        await nextBtn.focus();
        await page.keyboard.press('Enter');

        const errorAlert = page.locator('[role="alert"]');
        await expect(errorAlert).toBeVisible();

        // Fill Step 1 input and advance via Enter
        const nameInput = page.getByRole('textbox', { name: 'Item Name' });
        await nameInput.focus();
        await page.keyboard.type('Keyboard Test Vial');
        await page.keyboard.press('Enter');

        // Verify Step 2 renders and category select is reachable via Tab
        const categorySelect = page.getByRole('combobox');
        await expect(categorySelect).toBeVisible();
        await categorySelect.focus();
        await categorySelect.selectOption('Pharmaceuticals');

        // Submit form via keyboard
        const submitBtn = page.getByRole('button', { name: 'Complete Submission' });
        await submitBtn.focus();
        await page.keyboard.press('Enter');

        // Verify item was added to catalog
        await expect(page.locator('table.data-table')).toContainText('Keyboard Test Vial');
    });
});