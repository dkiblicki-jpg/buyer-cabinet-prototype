import { expect, test } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  // Сценарий хранится в SQLite, поэтому возвращаем базовое состояние
  // перед каждым тестом.
  const response = await request.post('/api/orders/853933/scenario', {
    data: { scenario: 'matching' },
  });
  expect(response.ok()).toBe(true);
});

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

    await expect(
      page.getByRole('heading', { level: 1, name: 'Заявка № 853933' }),
    ).toBeVisible();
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

    for (const sectionId of ['status', 'items', 'payment', 'payer']) {
      await expect(page.locator(`#${sectionId}`)).toHaveCount(1);
    }
  });

  test('поиск в шапке фильтрует позиции и сбрасывается', async ({ page }) => {
    await page.goto('/');

    const search = page.locator('.header-search__input');
    await expect(search).toBeEnabled();
    await search.fill('sinikon');

    await expect(page.locator('.item-card')).toHaveCount(1);
    await expect(page.locator('.search-result-bar')).toContainText('найдено 1 из 10');
    await expect(page.locator('.item-card')).toContainText('Sinikon');

    await page.getByRole('button', { name: 'Сбросить' }).click();
    await expect(page.locator('.item-card')).toHaveCount(10);
    await expect(search).toHaveValue('');
  });

  test('пустой результат поиска показывает понятное состояние', async ({ page }) => {
    await page.goto('/');

    await page.locator('.header-search__input').fill('несуществующий товар');

    await expect(page.locator('.search-empty')).toBeVisible();
    await expect(page.locator('.search-empty__title')).toHaveText('Ничего не найдено');
    await page.getByRole('button', { name: 'Сбросить поиск' }).click();
    await expect(page.locator('.item-card')).toHaveCount(10);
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
    await page.locator('.summary-card__button').click();

    await expectPdfDownload(downloadPromise, 'schet-DEMO-853933.pdf');
  });

  test('демо-панель переключает сценарий и URL, история браузера работает', async ({
    page,
  }) => {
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

  test('при недоступном API показывает ошибку и позволяет повторить загрузку', async ({
    page,
  }) => {
    let failRequests = true;
    await page.route('**/api/orders/853933', async (route) => {
      if (route.request().method() === 'GET' && failRequests) {
        await route.abort();
      } else {
        await route.continue();
      }
    });

    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'Не удалось загрузить заявку' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Повторить' })).toBeVisible();

    failRequests = false;
    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(page.locator('#status-title')).toHaveText('Подбираем товары');
    await expect(page.locator('.summary-card__amount')).toHaveText('131 786 ₽');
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

  test('мобильный поиск открывается, фильтрует и показывает результаты', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Открыть поиск' }).click();
    const input = page.locator('#mobile-search-input');
    await expect(input).toBeVisible();
    await input.fill('тройник');
    await input.press('Enter');

    await expect(page.locator('.item-card')).toHaveCount(2);
    await expect(page.locator('.search-result-bar')).toContainText('найдено 2 из 10');
    await expect(page.locator('.item-card--pending')).toHaveCount(1);
  });
});

test.describe('Узкий экран', () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test('на 320px страница не прокручивается по горизонтали', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('#status-title')).toHaveText('Подбираем товары');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
