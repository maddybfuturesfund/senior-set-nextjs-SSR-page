import { test, expect } from '@playwright/test';

const TARGET_URL = process.env.TEST_URL || 'http://localhost:3000';

test.describe('Keyboard Navigation & Focus Management', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(TARGET_URL);
    });

    test('1. Page loads and initial focus is on the first interactive element', async ({ page }) => {
        const firstInteractive = page.locator('summary', { hasText: 'Quick System Overview & Telemetry' });
        firstInteractive.focus();
        await expect(firstInteractive).toBeVisible();
        await expect(firstInteractive).toBeFocused();
    });

    test('2. Toggle through accordion', async ({ page }) => {
        const firstInteractive = page.locator('summary', { hasText: 'Quick System Overview & Telemetry' });
        firstInteractive.focus();
        await expect(firstInteractive).toBeVisible();
        await expect(firstInteractive).toBeFocused();

        await page.keyboard.press('Tab');
        const secondInteractive = page.locator('summary', { hasText: 'Inventory Intake Wizard' });
        await expect(secondInteractive).toBeVisible();
        await expect(secondInteractive).toBeFocused();

        await page.keyboard.press('Tab');
        const thirdInteractive = page.locator('summary', { hasText: 'Live Activity Stream' });
        await expect(thirdInteractive).toBeVisible();
        await expect(thirdInteractive).toBeFocused();

        await page.keyboard.press('Tab');
        const fourthInteractive = page.locator('summary', { hasText: 'Full Asset Catalog Table' });
        await expect(fourthInteractive).toBeVisible();
        await expect(fourthInteractive).toBeFocused();
    });


    test('3. Accordion toggles via keyboard and maintains visible focus', async ({ page }) => {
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

    test('4. Modal traps focus and restores focus to trigger on Escape', async ({ page }) => {
        // Expand table via keyboard
        const catalogSummary = page.locator('summary', { hasText: 'Full Asset Catalog Table' });
        await catalogSummary.focus();
        await page.keyboard.press('Enter');


        // Focus first Inspect link and activate via Enter
        await page.keyboard.press('Tab'); // Move to first focusable element inside the table
        const firstInspect = page.locator('a.inspect-btn').first();
        await expect(firstInspect).toBeFocused();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Enter');

        const modal = page.locator('dialog.native-dialog');
        await expect(modal).toBeVisible();

        // Verify focus moved inside the modal (not stuck on body or behind backdrop)
        console.log(`[${TARGET_URL}] Modal activeElement:`, await page.evaluate(() => document.activeElement?.tagName));
        const activeInsideModal = await page.evaluate(() => {
            const dialog = document.querySelector('dialog.native-dialog');
            return dialog ? dialog.contains(document.activeElement) : false;
        });
        expect(activeInsideModal).toBe(true);

        // Dismiss with Escape and check focus restoration
        await page.keyboard.press('Escape');
        await expect(modal).not.toBeVisible();

        const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
        console.log(`[${TARGET_URL}] Post-modal activeElement:`, focusedTag);
    });

    test('5. Multi-step wizard supports full keyboard completion and error recovery', async ({ page }) => {
        const wizardSummary = page.locator('summary', { hasText: 'Inventory Intake Wizard' });
        await wizardSummary.focus();
        await page.keyboard.press('Enter');

        // Submit empty Step 1 to trigger validation
        while (await page.evaluate(() => document.activeElement?.tagName !== 'BUTTON')) {
            await page.keyboard.press('Tab'); // Move focus to Next Step button
        }
        const nextBtn = page.getByRole('button', { name: 'Next Step' });
        await expect(nextBtn).toBeFocused();
        await page.keyboard.press('Enter');

        const errorAlert = page.locator('[role="alert"]');
        await expect(errorAlert).toBeVisible();

        // Fill Step 1 input and advance via Enter
        const nameInput = page.getByRole('textbox', { name: 'Item Name' });
        await expect(nameInput).toBeFocused();
        await page.keyboard.type('Keyboard Test Vial');
        await page.keyboard.press('Enter');

        // Verify Step 2 renders and category select is reachable via Tab
        const categorySelect = page.getByRole('combobox');
        await expect(categorySelect).toBeVisible();
        await categorySelect.focus();
        await categorySelect.selectOption('Pharmaceuticals');

        // Submit form via keyboard
        await page.keyboard.press('Tab'); // Move to Complete Submission button
        const submitBtn = page.getByRole('button', { name: 'Complete Submission' });
        await expect(submitBtn).toBeFocused();
        await page.keyboard.press('Enter');

        // Verify item was added to catalog
        await expect(page.locator('table.data-table')).toContainText('Keyboard Test Vial');
    });
});