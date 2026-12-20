import path from 'node:path';
import PDFDocument from 'pdfkit';
import { formatKopecks, pluralizeRu } from '../domain/order';
import type { OrderItemView, OrderView } from '../domain/types';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 34;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const COLORS = {
  red: '#E30613',
  redDark: '#C7000F',
  ink: '#222222',
  text: '#555555',
  muted: '#7A7A7A',
  line: '#E4E4E4',
  lineStrong: '#D2D2D2',
  surface: '#F7F7F7',
  surfaceAlt: '#FCFCFC',
  training: '#FFF4D2',
  trainingInk: '#654E08',
  white: '#FFFFFF',
} as const;

interface TextStyle {
  font: 'regular' | 'bold';
  size: number;
  color: string;
  lineGap?: number;
  align?: 'left' | 'right' | 'center';
}

function fontName(style: TextStyle): string {
  return style.font === 'bold' ? 'PTSans-Bold' : 'PTSans';
}

function measureText(
  doc: PDFKit.PDFDocument,
  text: string,
  width: number,
  style: TextStyle,
): number {
  doc.font(fontName(style)).fontSize(style.size);
  return doc.heightOfString(text, {
    width,
    lineGap: style.lineGap ?? 1,
  });
}

function drawText(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  width: number,
  style: TextStyle,
): number {
  const height = measureText(doc, text, width, style);
  doc
    .fillColor(style.color)
    .text(text, x, y, {
      width,
      align: style.align ?? 'left',
      lineGap: style.lineGap ?? 1,
    });
  return height;
}

function drawHeader(doc: PDFKit.PDFDocument, view: OrderView): void {
  const invoice = view.invoice;
  if (!invoice) throw new Error('Нельзя сформировать PDF без счёта');

  const title =
    invoice.kind === 'preliminary' ? 'ПРЕДВАРИТЕЛЬНЫЙ СЧЁТ' : 'УЧЕБНЫЙ СЧЁТ';

  doc.save();
  doc.rect(0, 0, PAGE_WIDTH, 78).fill(COLORS.red);

  doc.roundedRect(MARGIN, 27, 24, 8, 2).fill(COLORS.white);
  doc.roundedRect(MARGIN + 4, 38, 17, 7, 2).fill('#FFE18A');

  drawText(doc, 'УЧЕБНЫЙ ПОСТАВЩИК', MARGIN + 33, 18, 250, {
    font: 'bold',
    size: 7.2,
    color: '#FFE7E8',
  });
  drawText(doc, title, MARGIN + 33, 30, 345, {
    font: 'bold',
    size: 19,
    color: COLORS.white,
  });
  drawText(
    doc,
    `Заявка № ${view.number} · ${invoice.createdAtLabel}`,
    MARGIN + 33,
    55,
    320,
    { font: 'regular', size: 8.4, color: '#FFE7E8' },
  );

  drawText(doc, `№ ${invoice.number}`, MARGIN, 22, CONTENT_WIDTH, {
    font: 'bold',
    size: 11,
    color: COLORS.white,
    align: 'right',
  });
  drawText(
    doc,
    'Учебный документ · вымышленные данные',
    MARGIN,
    55,
    CONTENT_WIDTH,
    { font: 'regular', size: 7.4, color: '#FFE7E8', align: 'right' },
  );
  doc.restore();

  doc.save();
  doc.rect(0, 78, PAGE_WIDTH, 26).fill(COLORS.training);
  let trainingText =
    'УЧЕБНЫЙ ДОКУМЕНТ · ВЫМЫШЛЕННЫЕ РЕКВИЗИТЫ · НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ';
  if (invoice.kind === 'preliminary') trainingText += ' · НЕ ДЛЯ ОПЛАТЫ';
  drawText(doc, trainingText, MARGIN, 86, CONTENT_WIDTH, {
    font: 'bold',
    size: 7.1,
    color: COLORS.trainingInk,
  });
  doc.restore();
}

function drawParties(doc: PDFKit.PDFDocument, view: OrderView): number {
  const top = 121;
  const leftWidth = CONTENT_WIDTH * 0.4;
  const gutter = 28;
  const rightX = MARGIN + leftWidth + gutter;
  const rightWidth = CONTENT_WIDTH - leftWidth - gutter;

  drawText(doc, 'ПОСТАВЩИК', MARGIN, top, leftWidth, {
    font: 'bold',
    size: 6.4,
    color: COLORS.muted,
  });
  let leftY = top + 12;
  leftY += drawText(doc, 'ООО «Учебный поставщик»', MARGIN, leftY, leftWidth, {
    font: 'bold',
    size: 9.2,
    color: COLORS.ink,
  }) + 2;
  leftY += drawText(
    doc,
    'Вымышленная организация. Учебные реквизиты, не для реальных платежей.',
    MARGIN,
    leftY,
    leftWidth,
    { font: 'regular', size: 6.7, color: COLORS.muted },
  );

  drawText(doc, 'ПОКУПАТЕЛЬ И ПЛАТЕЛЬЩИК', rightX, top, rightWidth, {
    font: 'bold',
    size: 6.4,
    color: COLORS.muted,
  });
  let rightY = top + 12;
  rightY += drawText(doc, view.payer.name, rightX, rightY, rightWidth, {
    font: 'bold',
    size: 9.2,
    color: COLORS.ink,
  }) + 1;
  rightY += drawText(
    doc,
    `ИНН ${view.payer.inn} · КПП ${view.payer.kpp}`,
    rightX,
    rightY,
    rightWidth,
    { font: 'regular', size: 7.8, color: COLORS.text },
  ) + 1;
  rightY += drawText(
    doc,
    `${view.payer.address} · ${view.payer.email}`,
    rightX,
    rightY,
    rightWidth,
    { font: 'regular', size: 7.8, color: COLORS.text },
  );

  return Math.max(leftY, rightY) + 11;
}

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  const height = 22;
  doc.save();
  doc.rect(MARGIN, y, CONTENT_WIDTH, height).fill(COLORS.surface);
  doc.moveTo(MARGIN, y + height).lineTo(MARGIN + CONTENT_WIDTH, y + height).lineWidth(1.2).strokeColor(COLORS.red).stroke();
  doc.restore();

  const columns = getColumnLayout();
  drawText(doc, '№', columns.index.x, y + 7, columns.index.width, {
    font: 'bold',
    size: 6.6,
    color: COLORS.text,
  });
  drawText(doc, 'ТОВАР ПОСТАВЩИКА И ПОЗИЦИЯ ЗАЯВКИ', columns.product.x, y + 7, columns.product.width, {
    font: 'bold',
    size: 6.6,
    color: COLORS.text,
  });
  drawText(doc, 'КОЛ-ВО', columns.quantity.x, y + 7, columns.quantity.width, {
    font: 'bold',
    size: 6.6,
    color: COLORS.text,
    align: 'right',
  });
  drawText(doc, 'ЦЕНА', columns.price.x, y + 7, columns.price.width, {
    font: 'bold',
    size: 6.6,
    color: COLORS.text,
    align: 'right',
  });
  drawText(doc, 'СУММА', columns.total.x, y + 7, columns.total.width, {
    font: 'bold',
    size: 6.6,
    color: COLORS.text,
    align: 'right',
  });

  return y + height;
}

function getColumnLayout() {
  const indexWidth = 22;
  const quantityWidth = 48;
  const priceWidth = 80;
  const totalWidth = 88;
  const productWidth = CONTENT_WIDTH - indexWidth - quantityWidth - priceWidth - totalWidth;

  return {
    index: { x: MARGIN, width: indexWidth },
    product: { x: MARGIN + indexWidth, width: productWidth },
    quantity: { x: MARGIN + indexWidth + productWidth, width: quantityWidth },
    price: { x: MARGIN + indexWidth + productWidth + quantityWidth, width: priceWidth },
    total: { x: MARGIN + indexWidth + productWidth + quantityWidth + priceWidth, width: totalWidth },
  };
}

function drawTable(
  doc: PDFKit.PDFDocument,
  items: OrderItemView[],
  startY: number,
): number {
  const columns = getColumnLayout();
  let y = drawTableHeader(doc, startY);

  items.forEach((item, index) => {
    const supplier = item.supplierName ?? '';
    const clientLine = `Позиция заявки: ${item.clientName} · Арт. ${item.supplierSku ?? '—'}`;
    const productSupplierHeight = measureText(doc, supplier, columns.product.width - 10, {
      font: 'bold',
      size: 7.8,
      color: COLORS.ink,
    });
    const productClientHeight = measureText(doc, clientLine, columns.product.width - 10, {
      font: 'regular',
      size: 6.4,
      color: COLORS.muted,
      lineGap: 0.5,
    });
    const rowHeight = Math.max(productSupplierHeight + productClientHeight + 12, 27);

    if (index % 2 === 1) {
      doc.save();
      doc.rect(MARGIN, y, CONTENT_WIDTH, rowHeight).fill(COLORS.surfaceAlt);
      doc.restore();
    }

    drawText(doc, String(item.id), columns.index.x, y + 7, columns.index.width, {
      font: 'regular',
      size: 8,
      color: COLORS.ink,
    });

    const productY = y + 5;
    drawText(doc, supplier, columns.product.x, productY, columns.product.width - 10, {
      font: 'bold',
      size: 7.8,
      color: COLORS.ink,
    });
    drawText(
      doc,
      clientLine,
      columns.product.x,
      productY + productSupplierHeight + 1,
      columns.product.width - 10,
      { font: 'regular', size: 6.4, color: COLORS.muted, lineGap: 0.5 },
    );

    drawText(doc, `${item.quantity} ${item.unit}`, columns.quantity.x, y + 7, columns.quantity.width, {
      font: 'regular',
      size: 7.8,
      color: COLORS.ink,
      align: 'right',
    });
    drawText(
      doc,
      item.unitPriceKopecks === null ? '—' : formatKopecks(item.unitPriceKopecks, 2),
      columns.price.x,
      y + 7,
      columns.price.width,
      { font: 'regular', size: 7.8, color: COLORS.ink, align: 'right' },
    );
    drawText(
      doc,
      item.lineTotalKopecks === null ? '—' : formatKopecks(item.lineTotalKopecks, 2),
      columns.total.x,
      y + 7,
      columns.total.width,
      { font: 'bold', size: 8, color: COLORS.ink, align: 'right' },
    );

    doc.save();
    doc
      .moveTo(MARGIN, y + rowHeight)
      .lineTo(MARGIN + CONTENT_WIDTH, y + rowHeight)
      .lineWidth(0.45)
      .strokeColor(COLORS.line)
      .stroke();
    doc.restore();

    y += rowHeight;
  });

  return y + 10;
}

function drawTotalBlock(
  doc: PDFKit.PDFDocument,
  view: OrderView,
  y: number,
  matchedCount: number,
): number {
  const invoice = view.invoice;
  if (!invoice) throw new Error('Нельзя сформировать PDF без счёта');

  const label = invoice.kind === 'preliminary' ? 'Предварительный итог' : 'Итого к оплате';
  const note =
    invoice.kind === 'preliminary'
      ? `В итог включены ${matchedCount} из ${view.summary.totalCount} позиций. Сумма может измениться.`
      : 'В итог включены все позиции. Сумма окончательная.';

  const amount = formatKopecks(view.summary.totalKopecks, 2);
  const labelWidth = CONTENT_WIDTH * 0.48;
  const amountWidth = CONTENT_WIDTH - labelWidth;

  drawText(doc, label, MARGIN, y + 6, labelWidth, {
    font: 'bold',
    size: 9.5,
    color: COLORS.text,
    align: 'right',
  });
  drawText(doc, amount, MARGIN + labelWidth, y, amountWidth, {
    font: 'bold',
    size: 18,
    color: COLORS.ink,
    align: 'right',
  });
  drawText(doc, note, MARGIN, y + 27, CONTENT_WIDTH, {
    font: 'regular',
    size: 7.2,
    color: COLORS.muted,
    align: 'right',
  });

  doc.save();
  doc
    .moveTo(MARGIN, y - 6)
    .lineTo(MARGIN + CONTENT_WIDTH, y - 6)
    .lineWidth(0.5)
    .strokeColor(COLORS.lineStrong)
    .stroke();
  doc.restore();

  return y + 46;
}

function drawNotice(doc: PDFKit.PDFDocument, view: OrderView, y: number): number {
  const invoice = view.invoice;
  if (!invoice) throw new Error('Нельзя сформировать PDF без счёта');

  const pendingCount = view.summary.pendingCount;
  const title =
    invoice.kind === 'preliminary'
      ? `Ещё ${pendingCount} ${pluralizeRu(pendingCount, 'позиция', 'позиции', 'позиций')} ожидает подбора.`
      : 'Все позиции подобраны.';
  const body =
    invoice.kind === 'preliminary'
      ? 'Она остаётся в заявке, но не входит в этот предварительный счёт и в итог. После подбора мы добавим её, пересчитаем сумму и сформируем окончательный счёт. Оплачивать предварительный документ не нужно.'
      : 'Сроки отгрузки по каждой позиции указаны в кабинете покупателя. Оплата — отдельный от обработки этап и не входит в цепочку подбора.';

  const titleHeight = measureText(doc, title, CONTENT_WIDTH - 20, {
    font: 'bold',
    size: 7.5,
    color: COLORS.trainingInk,
  });
  const bodyHeight = measureText(doc, body, CONTENT_WIDTH - 20, {
    font: 'regular',
    size: 7.3,
    color: COLORS.trainingInk,
  });
  const boxHeight = titleHeight + bodyHeight + 18;

  doc.save();
  doc
    .roundedRect(MARGIN, y, CONTENT_WIDTH, boxHeight, 4)
    .fillAndStroke(COLORS.training, '#EFD99F');
  doc.restore();

  let textY = y + 8;
  textY += drawText(doc, title, MARGIN + 10, textY, CONTENT_WIDTH - 20, {
    font: 'bold',
    size: 7.5,
    color: COLORS.trainingInk,
  }) + 1;
  drawText(doc, body, MARGIN + 10, textY, CONTENT_WIDTH - 20, {
    font: 'regular',
    size: 7.3,
    color: COLORS.trainingInk,
  });

  return y + boxHeight;
}

function drawFooter(doc: PDFKit.PDFDocument): void {
  const y = PAGE_HEIGHT - 38;
  doc.save();
  doc
    .moveTo(MARGIN, y)
    .lineTo(MARGIN + CONTENT_WIDTH, y)
    .lineWidth(0.5)
    .strokeColor(COLORS.line)
    .stroke();
  doc.restore();

  drawText(
    doc,
    'Сформировано в учебном прототипе. Не является офертой или платёжным документом.',
    MARGIN,
    y + 8,
    CONTENT_WIDTH,
    { font: 'regular', size: 6.4, color: COLORS.muted },
  );
  drawText(doc, 'Страница 1', MARGIN, y + 8, CONTENT_WIDTH, {
    font: 'regular',
    size: 6.4,
    color: COLORS.muted,
    align: 'right',
  });
}

function drawInvoice(doc: PDFKit.PDFDocument, view: OrderView): void {
  const invoice = view.invoice;
  if (!invoice) throw new Error('Нельзя сформировать PDF без счёта');

  drawHeader(doc, view);
  let y = drawParties(doc, view);
  const items = view.items.filter((item) => item.status === 'matched');
  y = drawTable(doc, items, y);
  y = drawTotalBlock(doc, view, y, items.length);
  y = drawNotice(doc, view, y + 4);

  if (y > PAGE_HEIGHT - 50) {
    throw new Error('Содержимое счёта не помещается на одну страницу');
  }

  drawFooter(doc);
}

export async function renderInvoicePdf(
  view: OrderView,
  fontsDir: string,
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `${view.invoice?.title ?? 'Счёт'} ${view.invoice?.number ?? ''}`.trim(),
        Author: 'Учебный прототип',
        Subject: 'Учебный документ. Не для реальных платежей.',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    try {
      doc.registerFont('PTSans', path.join(fontsDir, 'PTSans-Regular.ttf'));
      doc.registerFont('PTSans-Bold', path.join(fontsDir, 'PTSans-Bold.ttf'));
      drawInvoice(doc, view);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
