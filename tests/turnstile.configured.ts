import { test, expect } from '@playwright/test';
const fixtureScript = `window.turnstile={render:function(el,options){window.__testOptions=options;window.__testContainer=el;var b=document.createElement('button');b.type='button';b.textContent='Complete test security check';b.onclick=function(){options.callback('fixture-test-token');};el.appendChild(b);return 'test-widget';},remove:function(){if(window.__testContainer)window.__testContainer.innerHTML='';}};`;
async function fill(page: import('@playwright/test').Page) {
  await page.getByLabel('Full Name').fill('Test Visitor');
  await page.getByLabel('Email Address').fill('visitor@example.com');
  await page
    .getByLabel('Subject', { exact: true })
    .selectOption('General Inquiry');
  await page
    .getByLabel('Message', { exact: true })
    .fill('A controlled configured Turnstile browser fixture message.');
}
test('configured widget gates submission, passes token, handles rejection, and resets after each attempt', async ({
  page,
}) => {
  await page.route(
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
    (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: fixtureScript,
      }),
  );
  let count = 0;
  await page.route('**/api/contact', async (route) => {
    expect(route.request().postDataJSON().turnstileToken).toBe(
      'fixture-test-token',
    );
    count++;
    await route.fulfill({
      status: count === 1 ? 403 : 200,
      contentType: 'application/json',
      body: JSON.stringify(
        count === 1
          ? {
              success: false,
              code: 'BOT_VERIFICATION_FAILED',
              message:
                'Bot verification failed. Please complete verification again.',
            }
          : {
              success: true,
              code: 'SENT',
              message: 'Your message has been sent successfully.',
            },
      ),
    });
  });
  await page.goto('/#contact');
  await fill(page);
  const send = page.getByRole('button', { name: 'Send Message' });
  await expect(send).toBeDisabled();
  await page
    .getByRole('button', { name: 'Complete test security check' })
    .click();
  await expect(send).toBeEnabled();
  await send.click();
  await expect(
    page.getByRole('form', { name: 'Contact form' }).getByRole('alert'),
  ).toContainText('Bot verification failed');
  await expect(send).toBeDisabled();
  await page
    .getByRole('button', { name: 'Complete test security check' })
    .click();
  await send.click();
  await expect(page.getByRole('status')).toContainText('sent successfully');
  await expect(page.getByLabel('Full Name')).toHaveValue('');
  expect(count).toBe(2);
});
test('expired widget token disables sending until verification is repeated', async ({
  page,
}) => {
  await page.route(
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
    (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: fixtureScript,
      }),
  );
  await page.goto('/#contact');
  await fill(page);
  await page
    .getByRole('button', { name: 'Complete test security check' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Send Message' }),
  ).toBeEnabled();
  await page.evaluate(() => {
    (
      window as unknown as { __testOptions: Record<string, () => void> }
    ).__testOptions['expired-callback']();
  });
  await expect(
    page.getByRole('button', { name: 'Send Message' }),
  ).toBeDisabled();
});
test('verification script outage is honest and cannot bypass security', async ({
  page,
}) => {
  await page.route(
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
    (route) => route.abort('failed'),
  );
  await page.goto('/#contact');
  await fill(page);
  await expect(
    page.getByRole('form', { name: 'Contact form' }).getByRole('alert'),
  ).toContainText('Bot verification is unavailable');
  await expect(
    page.getByRole('button', { name: 'Send Message' }),
  ).toBeDisabled();
});
