import { expect, test } from '@playwright/test';

async function expectPdfDownload(
  downloadPromise: Promise<import('@playwright/test').Download>,
  filename: string,
) {
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(filename);
  expect(await download.failure()).toBeNull();

  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }

  const pdf = Buffer.concat(chunks);
  expect(pdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  expect(pdf.byteLength).toBeGreaterThan(50_000);
}

test.describe('Кабинет покупателя', () => {
  test('базовый сценарий: 9 из 10 позиций, 131 786 ₽ и ожидающая позиция без цены', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Заявка № 853933');
    await expect(page.locator('#status-title')).toHaveText('Подбираем товары');
    await expect(page.locator('.summary-card__amount')).toHaveText('131 786 ₽');
    await expect(page.locator('.item-card:not(.item-card--pending)')).toHaveCount(9);
    await expect(page.locator('.item-card--pending')).toHaveCount(1);

    const pendingCard = page.locator('.item-card--pending');
    await expect(pendingCard).toContainText('Ожидает подбора');
    await expect(pendingCard).toContainText('Не рассчитана');
    await expect(pendingCard).not.toContainText('0 ₽');

    await expect(page.locator('.items-note')).toContainText(
      'Позиция 10 пока не оценена и не входит в предварительный счёт',
    );
    await expect(page.locator('.items-note')).toContainText(
      'итог и счёт будут пересчитаны',
    );
  });

  test('предварительный счёт скачивается как настоящий PDF', async ({ page }) => {
    await page.goto('/');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('.summary-card__button').click();

    await expectPdfDownload(downloadPromise, 'predvaritelnyy-schet-DEMO-853933.pdf');
  });

  test('«Предложение готово» требует действия и даёт финальный счёт', async ({ page }) => {
    await page.goto('/?scenario=proposal');

    await expect(page.locator('#status-title')).toHaveText('Предложение готово');
    await expect(page.locator('.summary-card__amount')).toHaveText('136 546 ₽');
    await expect(page.locator('.item-card')).toHaveCount(10);
    await expect(page.locator('.item-card--pending')).toHaveCount(0);
    await expect(page.locator('.action-note--required')).toContainText(
      'Нужно ваше действие',
    );
    await expect(page.locator('.payment-card')).toContainText('Ожидает оплаты');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать счёт PDF' }).first().click();

    await expectPdfDownload(downloadPromise, 'schet-DEMO-853933.pdf');
  });

  test('демо-панель меняет сценарий и URL, история браузера работает', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Предложение готово/ }).click();

    await expect(page).toHaveURL(/\?scenario=proposal$/);
    await expect(page.locator('#status-title')).toHaveText('Предложение готово');
    await expect(page.locator('.demo-chip[aria-pressed="true"]')).toContainText(
      'Предложение готово',
    );

    await page.goBack();

    await expect(page).not.toHaveURL(/scenario=proposal/);
    await expect(page.locator('#status-title')).toHaveText('Подбираем товары');
  });

  test('«Заявка получена»: итог не рассчитан, счёт ещё не сформирован', async ({
    page,
  }) => {
    await page.goto('/?scenario=received');

    await expect(page.locator('#status-title')).toHaveText('Заявка получена');
    await expect(page.locator('.summary-card__amount')).toHaveText('Пока не рассчитан');
    await expect(page.locator('.summary-card__button')).toBeDisabled();
    await expect(page.locator('.item-card--pending')).toHaveCount(10);
    await expect(page.locator('.payment-card')).toContainText('Счёт не сформирован');
  });

  test('оплата — отдельный статус: после оплаты заявка передана поставщику', async ({
    page,
  }) => {
    await page.goto('/?scenario=in_progress');

    await expect(page.locator('#status-title')).toHaveText('Передано поставщику');
    await expect(page.locator('.timeline__step--active')).toContainText(
      'Передано поставщику',
    );
    await expect(page.locator('.payment-card')).toContainText('Оплачен');
    await expect(page.locator('.payment-card')).toContainText('Оплата получена');
  });
});

test.describe('Мобильный экран', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('нет горизонтальной прокрутки, активный сценарий виден в ленте', async ({
    page,
  }) => {
    await page.goto('/?scenario=in_progress');

    await expect(page.locator('#status-title')).toHaveText('Передано поставщику');
    await expect.poll(
      async () =>
        page.evaluate(() => {
          const root = document.documentElement;
          const chip = document.querySelector<HTMLElement>('.demo-chip--active');
          if (!chip) return false;

          const rect = chip.getBoundingClientRect();
          return (
            root.scrollWidth <= root.clientWidth &&
            rect.left >= 0 &&
            rect.right <= window.innerWidth + 1
          );
        }),
      { message: 'активный сценарий должен быть виден без горизонтальной прокрутки' },
    ).toBe(true);
  });
});
