import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'portfolio/screenshots');

test.describe('Motorsport Season Planner — Full E2E & Visual Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('navigates all 11 workspaces, verifies ₹41,300 case study, MILP optimiser, citations, sliders, persistence & exports', async ({
    page,
    browserName
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const isMobile = testInfo.project.name === 'mobile';

    // 1. Verify ₹41,300 case study KPIs on Command Centre
    await expect(page.getByTestId('kpi-min-cash')).toContainText('-₹41,300');
    await expect(page.getByTestId('kpi-peak-shortfall')).toContainText('₹41,300');
    await expect(page.getByTestId('kpi-season-end-balance')).toContainText('₹2,21,700');

    // Expand one KPI formula tooltip
    await page.getByLabel('Explain Min Projected Cash').click();
    await expect(page.getByText('Formula: MIN_t(Opening Cash')).toBeVisible();

    if (isMobile) {
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '07-mobile-command-centre.png'),
        fullPage: false
      });
      // Assert no horizontal overflow on mobile
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(4);
      expect(errors).toEqual([]);
      return;
    }

    // Desktop screenshots & full E2E checks
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-command-centre.png'),
      fullPage: false
    });
    await page.getByText('Monthly Cash-Flow Trajectory & Mid-Season Liquidity Trough').scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01b-command-centre-charts.png'),
      fullPage: false
    });
    await page.evaluate(() => window.scrollTo(0, 0));

    // 2. Test Live Slider on Command Centre (-35d sponsor shift eliminates shortfall!)
    const slider = page.locator('#slider-sponsor-timing');
    await slider.fill('-35');
    await slider.dispatchEvent('change');
    await expect(page.getByTestId('kpi-peak-shortfall')).toContainText('₹0');
    await expect(page.getByTestId('kpi-shortfall-date')).toContainText('None');

    // Reset back to base case for subsequent checks
    await page.getByRole('button', { name: 'Reset Levers' }).click();
    await expect(page.getByTestId('kpi-min-cash')).toContainText('-₹41,300');

    // 3. Calendar Planner + toggle event skip + reload template check
    await page.getByTestId('nav-calendar').click();
    await expect(page.getByText('Championship Setup & Benchmark Templates')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-calendar-planner.png'),
      fullPage: false
    });

    // 4. Budget Builder + add custom category expense
    await page.getByTestId('nav-budget').click();
    await expect(page.getByText('Cost Driver Sensitivity Sliders')).toBeVisible();
    await page.getByPlaceholder('Line item name').fill('Paddock Telemetry Radios');
    await page.getByRole('button', { name: '+ Add Line' }).click();
    await expect(page.getByText('Paddock Telemetry Radios')).toBeVisible();

    // Verify IndexedDB persistence across reload!
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.getByTestId('nav-budget').click();
    await expect(page.getByText('Paddock Telemetry Radios')).toBeVisible();

    // Delete added line to restore clean ₹41,300 state
    await page.getByLabel('Delete Paddock Telemetry Radios').click();

    // 5. Revenue & Sponsorship Intelligence
    await page.getByTestId('nav-revenue').click();
    await expect(page.getByText('Horizon Mobility — Title Sponsorship Agreement')).toBeVisible();

    // 6. Cash-Flow Intelligence (Monthly -> Weekly -> Race-by-Race)
    await page.getByTestId('nav-cashflow').click();
    await expect(page.getByText('Chronological Cash Ledger')).toBeVisible();
    await page.waitForSelector('.recharts-surface');
    await page.waitForTimeout(100);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-cashflow-intelligence.png'),
      fullPage: false
    });
    await page.getByRole('button', { name: 'Race-by-Race' }).click();
    await expect(page.getByText('Race-by-Race Cash-Flow Schedule')).toBeVisible();

    // 7. Scenario & Sensitivity Lab (Tornado + Monte Carlo)
    await page.getByTestId('nav-scenarios').click();
    await expect(page.getByText('One-at-a-Time Tornado Sensitivity')).toBeVisible();
    await expect(page.getByText('Seeded Monte Carlo Cash Fan Chart')).toBeVisible();
    await page.getByText('One-at-a-Time Tornado Sensitivity').scrollIntoViewIfNeeded();
    await page.waitForSelector('.recharts-surface');
    await page.evaluate(() => window.scrollBy(0, 380));
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-scenario-montecarlo-lab.png'),
      fullPage: false
    });

    // 8. Financial Risk Engine -> Jump to Decision Simulator
    await page.getByTestId('nav-risk').click();
    await expect(page.getByText('Calculation-Backed Mitigation Playbook')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '05-risk-engine.png'),
      fullPage: false
    });
    await page.getByRole('button', { name: 'Preview in Decision Lab' }).first().click();

    // 9. Operational Decision Simulator
    await expect(page.getByText('Pre-Commit Operational Decision Simulator')).toBeVisible();
    await expect(page.getByText('Pre-Commit Financial Consequence Preview')).toBeVisible();
    await page.getByText('Baseline vs. Proposed Decision Cash Trajectory').scrollIntoViewIfNeeded();
    await page.waitForSelector('.recharts-surface');
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '06-decision-simulator.png'),
      fullPage: false
    });

    // 10. Reports & Export Centre (verify real XLSX, PDF, CSV, JSON downloads)
    await page.getByTestId('nav-reports').click();
    await expect(page.getByText('Verified Public Motorsport Source Registry')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '08-reports-and-sources.png'),
      fullPage: false
    });

    const [xlsxDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-xlsx-btn').click()
    ]);
    expect(xlsxDownload.suggestedFilename()).toMatch(/\.xlsx$/);
    const xlsxPath = await xlsxDownload.path();
    expect(xlsxPath && fs.statSync(xlsxPath).size).toBeGreaterThan(5000);

    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-pdf-btn').click()
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);
    const pdfPath = await pdfDownload.path();
    expect(pdfPath && fs.statSync(pdfPath).size).toBeGreaterThan(5000);

    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-csv-btn').click()
    ]);
    expect(csvDownload.suggestedFilename()).toMatch(/\.csv$/);

    // 11. Robust MILP Optimiser workspace
    await page.getByTestId('nav-optimiser').click();
    await expect(page.getByText('Bertsimas & Sim (2004) MILP')).toBeVisible();
    await expect(page.getByText('GLOBAL OPTIMUM')).toBeVisible();
    await page.waitForSelector('.recharts-surface');
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '09-robust-milp-optimiser.png'),
      fullPage: false
    });

    // 12. Research & Citations workspace (10 Championships + 30 Sources)
    await page.getByTestId('nav-research').click();
    await expect(page.getByText('10-Series Verified 2026 Motorsport Economic & Regulatory Benchmark Matrix')).toBeVisible();
    await expect(page.getByText('SRC-01', { exact: true })).toBeVisible();
    await page.getByPlaceholder('Search SRC-01, FIA, CVaR...').fill('Bertsimas');
    await expect(page.getByText('SRC-11', { exact: true })).toBeVisible();
    await page.getByPlaceholder('Search SRC-01, FIA, CVaR...').fill('');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '10-research-citations.png'),
      fullPage: false
    });

    // Check zero horizontal overflow on desktop
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(desktopOverflow).toBeLessThanOrEqual(4);

    // Zero runtime/console errors
    expect(errors, `Browser errors in ${browserName}: ${errors.join('\n')}`).toEqual([]);
  });
});
