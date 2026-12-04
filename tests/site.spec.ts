import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const widths = [320, 375, 430, 768, 1024, 1280, 1440];
// Existing dual-theme scenarios start from an explicitly saved light choice.
// Dedicated default tests run without any saved preference.
test.beforeEach(async ({ page }, info) => {
  if (!info.title.includes('dark default'))
    await page.addInitScript(() => {
      try {
        if (!localStorage.getItem('portfolio-theme'))
          localStorage.setItem('portfolio-theme', 'light');
      } catch {}
    });
});
test('exactly four sections, verified content, metadata, and no forbidden sections', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle(
    'Tohid Pourjalali | Mechanical Engineer, Robotics & AI',
  );
  await expect(page.locator('main section')).toHaveCount(4);
  await expect(page.locator('nav[aria-label="Main navigation"] a')).toHaveText([
    'Home',
    'About',
    'Skills',
    'Contact',
  ]);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'TohidPourjalali.',
  );
  await expect(page.getByText('22 September 2021')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('a[download]')).toHaveCount(0);
  await expect(
    page.locator('a[href*="github.com"], a[href*="linkedin.com"]'),
  ).toHaveCount(4);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex, nofollow',
  );
});
test('anchors, active navigation, direct hash, hero actions and browser history', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.getByRole('link', { name: 'About Me', exact: true }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('.desktop-nav a[href="#about"]')).toHaveAttribute(
    'aria-current',
    'location',
  );
  await page.locator('.desktop-nav a[href="#skills"]').click();
  await expect(page).toHaveURL(/#skills$/);
  await expect(page.locator('.desktop-nav a[href="#skills"]')).toHaveAttribute(
    'aria-current',
    'location',
  );
  await page.goBack();
  await expect(page).toHaveURL(/#about$/);
  await page.goto('/#contact');
  await expect(page.locator('.desktop-nav a[href="#contact"]')).toHaveAttribute(
    'aria-current',
    'location',
  );
  await page.getByRole('link', { name: 'Back to top' }).click();
  await expect(page).toHaveURL(/#home$/);
  await page.getByRole('link', { name: 'Contact Me', exact: true }).click();
  await expect(page).toHaveURL(/#contact$/);
});
test('mobile disclosure supports selection, Escape, outside close and keyboard access', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Open navigation menu' });
  await menu.click();
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator('#mobile-navigation a[href="#skills"]').click();
  await expect(page).toHaveURL(/#skills$/);
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeHidden();
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.locator('h2').filter({ hasText: 'cross-disciplinary' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeHidden();
});
test('dark default ignores OS light; explicit light and dark choices persist without hydration errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(errors).toEqual([]);
});
test('dark default survives unavailable browser storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage blocked');
      },
    });
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
test('dark default is server-rendered even without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:3000');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await context.close();
});
for (const width of widths)
  test(`responsive geometry at ${width}px in light and dark`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark')
        await page
          .getByRole('button', { name: 'Switch to dark theme' })
          .click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      for (const section of ['home', 'about', 'skills', 'contact']) {
        const box = await page.locator(`#${section}`).boundingBox();
        expect(box?.width).toBe(width);
      }
      const fields = page.locator(
        '.contact-form input:not(#website), .contact-form select, .contact-form textarea',
      );
      for (const field of await fields.all()) {
        const box = await field.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
    }
  });
test('keyboard skip link and form validation messages', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to content' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main-content$/);
  const send = page.getByRole('button', { name: 'Send Message' });
  await expect(send).toBeDisabled();
  await page.getByLabel('Full Name').fill('A');
  await page.getByLabel('Email Address').fill('not-an-email');
  await page.getByLabel('Message', { exact: true }).fill('short');
  await expect(
    page.getByText('Please enter at least 2 characters.'),
  ).toBeVisible();
  await expect(
    page.getByText('Please enter a valid email address.'),
  ).toBeVisible();
  await expect(
    page.getByText('Please write at least 20 characters.'),
  ).toBeVisible();
  await expect(send).toBeDisabled();
});
async function fillForm(page: import('@playwright/test').Page) {
  await page.getByLabel('Full Name').fill('Test Visitor');
  await page.getByLabel('Email Address').fill('visitor@example.com');
  await page
    .getByLabel('Subject', { exact: true })
    .selectOption('Engineering Discussion');
  await page
    .getByLabel('Message', { exact: true })
    .fill('A controlled browser test about engineering systems.');
}
test('real contact endpoint returns honest unconfigured state and retains message', async ({
  page,
}) => {
  await page.goto('/#contact');
  await fillForm(page);
  await page.waitForTimeout(2100);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(
    page.getByRole('form', { name: 'Contact form' }).getByRole('alert'),
  ).toContainText('Message delivery is not configured yet');
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue(
    'A controlled browser test about engineering systems.',
  );
});
for (const [code, status, message] of [
  ['SENT', 200, 'Your message has been sent successfully.'],
  ['DELIVERY_FAILED', 502, 'We could not send your message.'],
  [
    'RATE_LIMITED',
    429,
    'You have reached the message limit. Please try again later.',
  ],
] as const)
  test(`form ${code} UI state (mocked network)`, async ({ page }) => {
    await page.route('**/api/contact', async (route) => {
      await new Promise((r) => setTimeout(r, 300));
      await route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({ success: code === 'SENT', code, message }),
      });
    });
    await page.goto('/#contact');
    await fillForm(page);
    await page.getByRole('button', { name: 'Send Message' }).click();
    await expect(
      page.getByRole('button', { name: 'Sending message' }),
    ).toBeDisabled();
    await expect(
      page
        .getByRole('form', { name: 'Contact form' })
        .getByRole(code === 'SENT' ? 'status' : 'alert'),
    ).toContainText(message);
    if (code === 'SENT')
      await expect(page.getByLabel('Full Name')).toHaveValue('');
  });
test('actual HTTP API rejects invalid requests and non-POST methods', async ({
  request,
}) => {
  expect((await request.get('/api/contact')).status()).toBe(405);
  const headers = {
    origin: new URL(process.env.TEST_BASE_URL || 'http://127.0.0.1:3000')
      .origin,
  };
  expect(
    (
      await request.post('/api/contact', {
        headers: { ...headers, 'content-type': 'text/plain' },
        data: 'bad',
      })
    ).status(),
  ).toBe(415);
  expect(
    (await request.post('/api/contact', { headers, data: {} })).status(),
  ).toBe(400);
  expect(
    (
      await request.post('/api/contact', {
        headers: { origin: 'https://attacker.example' },
        data: {},
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post('/api/contact', {
        headers: { ...headers, 'content-type': 'application/json' },
        data: 'x'.repeat(13000),
      })
    ).status(),
  ).toBe(413);
});
for (const width of [375, 1280])
  for (const theme of ['light', 'dark'])
    test(`axe WCAG 2.2 AA audit ${width}px ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      if (theme === 'dark')
        await page
          .getByRole('button', { name: 'Switch to dark theme' })
          .click();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
test('reduced motion and runtime health', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe('auto');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
test('network failure is visible and duplicate UI submissions are prevented', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/api/contact', async (route) => {
    requests++;
    await new Promise((r) => setTimeout(r, 350));
    await route.abort('failed');
  });
  await page.goto('/#contact');
  await fillForm(page);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await page
    .locator('form')
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(
    page.getByRole('form', { name: 'Contact form' }).getByRole('alert'),
  ).toContainText('We could not reach the message service.');
  expect(requests).toBe(1);
});

for (const width of [320, 375, 430, 768, 1024, 1280, 1440])
  test(`owner portrait loads with accessible alt text and safe framing at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const image = page.getByAltText('Portrait of Tohid Pourjalali');
    await expect(image).toBeVisible();
    await expect
      .poll(() =>
        image.evaluate(
          (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
        ),
      )
      .toBe(true);
    expect(await image.getAttribute('src')).toContain(
      'tohid-pourjalali-profile.webp',
    );
    const framing = await image.evaluate((el: HTMLImageElement) => ({
      fit: getComputedStyle(el).objectFit,
      position: getComputedStyle(el).objectPosition,
      width: el.clientWidth,
      height: el.clientHeight,
    }));
    expect(framing.fit).toBe('cover');
    expect(framing.position).toBe('50% 22%');
    const circle = await page
      .locator('.portrait-frame.has-photo')
      .evaluate((el) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
          width: box.width,
          height: box.height,
          radius: style.borderRadius,
          overflow: style.overflow,
        };
      });
    expect(Math.abs(circle.width - circle.height)).toBeLessThan(1);
    expect(circle.radius).toBe('50%');
    expect(circle.overflow).toBe('hidden');
    if (width < 768) expect(circle.width).toBeLessThanOrEqual(336);
    await expect(page.locator('.portrait-frame .corner')).toHaveCount(0);

    const visibleSourceHeight = framing.height / (framing.width / 864);
    const top = (1216 - visibleSourceHeight) * 0.22;
    expect(top).toBeLessThan(160);
    expect(top + visibleSourceHeight).toBeGreaterThan(720);
  });
test('attachment policy is visible, no upload input exists, multipart is rejected', async ({
  page,
  request,
}) => {
  await page.goto('/#contact');
  await expect(
    page.getByText(
      'Attachments are currently unavailable. Please send a text-only message.',
    ),
  ).toBeVisible();
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  const result = await request.post('/api/contact', {
    headers: {
      origin: new URL(process.env.TEST_BASE_URL || 'http://127.0.0.1:3000')
        .origin,
    },
    multipart: {
      attachment: {
        name: 'test.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.7 harmless fixture'),
      },
    },
  });
  expect(result.status()).toBe(415);
  expect((await result.json()).code).toBe('ATTACHMENTS_DISABLED');
});
test('server-provided cooldown is shown and blocks UI resubmission', async ({
  page,
}) => {
  let count = 0;
  await page.route('**/api/contact', async (route) => {
    count++;
    await route.fulfill({
      status: 429,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        code: 'RATE_LIMITED',
        message: 'You have reached the message limit. Please try again later.',
        retryAfter: 600,
      }),
    });
  });
  await page.goto('/#contact');
  await fillForm(page);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(
    page.getByRole('form', { name: 'Contact form' }).getByRole('alert'),
  ).toContainText('message limit');
  await expect(
    page.getByRole('button', { name: 'Send Message' }),
  ).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('10 minutes');
  await page
    .locator('form')
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(count).toBe(1);
});

test('owner-confirmed social links and icons appear in Home and Contact with secure attributes', async ({
  page,
}) => {
  await page.goto('/');
  for (const section of ['home', 'contact'])
    for (const [platform, url] of [
      ['GitHub', 'https://github.com/tohidpourjalali'],
      ['LinkedIn', 'https://linkedin.com/in/tohidpourjalali'],
    ] as const) {
      const link = page.locator(`#${section}`).getByRole('link', {
        name: `Visit Tohid Pourjalali on ${platform} (opens in a new tab)`,
        exact: true,
      });
      await expect(link).toHaveAttribute('href', url);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(link.locator('svg[data-social-icon]')).toHaveCount(1);
      await expect(link.locator('svg[data-social-icon]')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      const box = await link.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('#home .social-links')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test('actual social-link clicks open the correct new-tab destinations outside a sandbox', async ({
  page,
}) => {
  await page.context().route('https://github.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<title>GitHub navigation fixture</title>',
    }),
  );
  await page.context().route('https://linkedin.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<title>LinkedIn navigation fixture</title>',
    }),
  );
  await page.goto('/');
  for (const [platform, url] of [
    ['GitHub', 'https://github.com/tohidpourjalali'],
    ['LinkedIn', 'https://linkedin.com/in/tohidpourjalali'],
  ] as const) {
    const event = page.waitForEvent('popup');
    await page
      .locator('#home')
      .getByRole('link', {
        name: `Visit Tohid Pourjalali on ${platform} (opens in a new tab)`,
        exact: true,
      })
      .click();
    const popup = await event;
    await popup.waitForLoadState();
    expect(popup.url()).toBe(url);
    expect(await popup.evaluate(() => window.opener === null)).toBe(true);
    await popup.close();
  }
  await expect(
    page.getByRole('button', { name: 'Copy GitHub profile link' }),
  ).toHaveCount(0);
});
test('embedded view contains only direct social anchors, without copy controls or address fields', async ({
  page,
}) => {
  const origin = new URL(process.env.TEST_BASE_URL || 'http://127.0.0.1:3000')
    .origin;
  await page.setContent(
    `<iframe sandbox="allow-scripts" src="${origin}" style="width:100%;height:1000px;border:0"></iframe>`,
  );
  const frame = page.frameLocator('iframe');
  await expect(frame.locator('#home .social-links a')).toHaveCount(2);
  await expect(frame.locator('#contact .social-links a')).toHaveCount(2);
  await expect(
    frame.locator('.social-links button, .social-links input'),
  ).toHaveCount(0);
  await expect(frame.getByText('Copy link', { exact: true })).toHaveCount(0);
  for (const section of ['home', 'contact']) {
    await expect(
      frame.locator(`#${section} a[href="https://github.com/tohidpourjalali"]`),
    ).toHaveAttribute('target', '_blank');
    await expect(
      frame.locator(
        `#${section} a[href="https://linkedin.com/in/tohidpourjalali"]`,
      ),
    ).toHaveAttribute('target', '_blank');
  }
});
