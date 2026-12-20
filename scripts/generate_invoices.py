#!/usr/bin/env python3
"""Генерирует два учебных PDF-счёта для демо-сценариев.

Запуск из корня репозитория:
    python scripts/generate_invoices.py

Данные позиций 1–10 и реквизиты берутся из materials/order.json.
Позиция 10 в сценарии «все позиции подобраны» — учебное продолжение
DEMO_ITEM_10_OFFER; оно не входит в исходный итог 131 786 ₽.
"""

from __future__ import annotations

import json
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
SOURCE_PATH = ROOT / "materials" / "order.json"
OUTPUT_DIR = ROOT / "public" / "invoices"
FONT_DIR = ROOT / "scripts" / "fonts"

BRAND = colors.HexColor("#15543F")
BRAND_DARK = colors.HexColor("#0E3B2C")
INK = colors.HexColor("#18231E")
MUTED = colors.HexColor("#5F6E66")
LINE = colors.HexColor("#DDD8CC")
PAPER = colors.HexColor("#F7F3EA")
WARM = colors.HexColor("#FBF0DE")
AMBER = colors.HexColor("#D58A2B")
AMBER_INK = colors.HexColor("#6D460D")
WHITE = colors.white

PAGE_W, PAGE_H = A4

DEMO_ITEM_10_OFFER = {
    "supplierName": "Тройник ПВХ для наружной канализации DN160/110, 45°",
    "supplierSku": "DEMO-010",
    "unitPriceKopecks": 119_000,
    "lineTotalKopecks": 476_000,
    "shippingEta": "5-7 рабочих дней после оплаты",
}


def register_fonts() -> None:
    pdfmetrics.registerFont(TTFont("PTSans", str(FONT_DIR / "PTSans-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("PTSans-Bold", str(FONT_DIR / "PTSans-Bold.ttf")))
    pdfmetrics.registerFontFamily(
        "PTSans",
        normal="PTSans",
        bold="PTSans-Bold",
        italic="PTSans",
        boldItalic="PTSans-Bold",
    )


def rub(kopecks: int) -> str:
    value = f"{kopecks / 100:,.2f}".replace(",", " ").replace(".", ",")
    return f"{value} ₽"


def plural_ru(count: int, one: str, few: str, many: str) -> str:
    """Форма слова для русского числительного: 1 позиция / 2 позиции / 5 позиций."""
    if count % 10 == 1 and count % 100 != 11:
        return one
    if 2 <= count % 10 <= 4 and not 12 <= count % 100 <= 14:
        return few
    return many


def build_items(order: dict, variant: str) -> list[dict]:
    items = [dict(item) for item in order["items"]]
    if variant == "preliminary":
        return [item for item in items if item["status"] == "matched"]

    for item in items:
        if item["id"] == 10 and item["status"] == "pending":
            item.update(DEMO_ITEM_10_OFFER)
            item["status"] = "matched"
    return items


def header_and_footer(canvas_obj: canvas.Canvas, doc: SimpleDocTemplate, variant: str) -> None:
    """Рисует шапку, учебную плашку и подвал на каждой странице."""
    del doc
    canvas_obj.saveState()

    # Верхняя фирменная полоса.
    canvas_obj.setFillColor(BRAND_DARK)
    canvas_obj.rect(0, PAGE_H - 78, PAGE_W, 78, stroke=0, fill=1)

    # Марка «два яруса».
    canvas_obj.setFillColor(colors.HexColor("#F8F1E3"))
    canvas_obj.roundRect(34, PAGE_H - 47, 25, 9, 2, stroke=0, fill=1)
    canvas_obj.setFillColor(colors.HexColor("#F3C46F"))
    canvas_obj.roundRect(38, PAGE_H - 59, 17, 8, 2, stroke=0, fill=1)

    title = "ПРЕДВАРИТЕЛЬНЫЙ СЧЁТ" if variant == "preliminary" else "УЧЕБНЫЙ СЧЁТ"
    canvas_obj.setFillColor(colors.HexColor("#F8F1E3"))
    canvas_obj.setFont("PTSans-Bold", 21)
    canvas_obj.drawString(70, PAGE_H - 48, title)

    small = (
        "Заявка № 853933 · 19 декабря 2026"
        if variant == "preliminary"
        else "Заявка № 853933 · 20 декабря 2026"
    )
    canvas_obj.setFillColor(colors.HexColor("#CFE0D6"))
    canvas_obj.setFont("PTSans", 9)
    canvas_obj.drawString(70, PAGE_H - 63, small)

    canvas_obj.setFillColor(colors.HexColor("#F8F1E3"))
    canvas_obj.setFont("PTSans", 8)
    canvas_obj.drawRightString(PAGE_W - 34, PAGE_H - 34, "УЧЕБНЫЙ ПОСТАВЩИК")
    canvas_obj.setFont("PTSans-Bold", 12)
    canvas_obj.drawRightString(PAGE_W - 34, PAGE_H - 49, "№ DEMO-853933")
    canvas_obj.setFont("PTSans", 8)
    canvas_obj.setFillColor(colors.HexColor("#CFE0D6"))
    canvas_obj.drawRightString(
        PAGE_W - 34,
        PAGE_H - 63,
        "Учебный документ · вымышленные данные",
    )

    # Учебная плашка.
    canvas_obj.setFillColor(WARM)
    canvas_obj.rect(0, PAGE_H - 104, PAGE_W, 26, stroke=0, fill=1)
    canvas_obj.setFillColor(AMBER_INK)
    canvas_obj.setFont("PTSans-Bold", 7.4)
    warning = "УЧЕБНЫЙ ДОКУМЕНТ · ВЫМЫШЛЕННЫЕ РЕКВИЗИТЫ · НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ"
    if variant == "preliminary":
        warning += " · НЕ ДЛЯ ОПЛАТЫ"
    canvas_obj.drawString(34, PAGE_H - 96, warning)

    # Подвал.
    canvas_obj.setStrokeColor(LINE)
    canvas_obj.setLineWidth(0.5)
    canvas_obj.line(34, 36, PAGE_W - 34, 36)
    canvas_obj.setFillColor(MUTED)
    canvas_obj.setFont("PTSans", 7)
    canvas_obj.drawString(
        34,
        24,
        "Сформировано в учебном прототипе. Не является офертой или платёжным документом.",
    )
    canvas_obj.drawRightString(PAGE_W - 34, 24, "Страница 1")

    canvas_obj.restoreState()


def make_styles() -> dict[str, ParagraphStyle]:
    return {
        "label": ParagraphStyle(
            "label",
            fontName="PTSans-Bold",
            fontSize=6.8,
            leading=9,
            textColor=MUTED,
            spaceAfter=3,
        ),
        "value": ParagraphStyle(
            "value",
            fontName="PTSans",
            fontSize=8.6,
            leading=11.2,
            textColor=INK,
            spaceAfter=1,
        ),
        "name": ParagraphStyle(
            "name",
            fontName="PTSans-Bold",
            fontSize=9.4,
            leading=12,
            textColor=INK,
            spaceAfter=1,
        ),
        "small": ParagraphStyle(
            "small",
            fontName="PTSans",
            fontSize=7.4,
            leading=9.6,
            textColor=MUTED,
        ),
        "table_head": ParagraphStyle(
            "table_head",
            fontName="PTSans-Bold",
            fontSize=7.4,
            leading=9.5,
            textColor=BRAND_DARK,
        ),
        "table_head_right": ParagraphStyle(
            "table_head_right",
            fontName="PTSans-Bold",
            fontSize=7.4,
            leading=9.5,
            textColor=BRAND_DARK,
            alignment=TA_RIGHT,
        ),
        "item": ParagraphStyle(
            "item",
            fontName="PTSans-Bold",
            fontSize=8.0,
            leading=10,
            textColor=INK,
        ),
        "item_secondary": ParagraphStyle(
            "item_secondary",
            fontName="PTSans",
            fontSize=6.7,
            leading=8.6,
            textColor=MUTED,
        ),
        "cell": ParagraphStyle(
            "cell",
            fontName="PTSans",
            fontSize=8.1,
            leading=10,
            textColor=INK,
        ),
        "cell_right": ParagraphStyle(
            "cell_right",
            fontName="PTSans",
            fontSize=8.1,
            leading=10,
            textColor=INK,
            alignment=TA_RIGHT,
        ),
        "cell_bold_right": ParagraphStyle(
            "cell_bold_right",
            fontName="PTSans-Bold",
            fontSize=8.4,
            leading=10.4,
            textColor=INK,
            alignment=TA_RIGHT,
        ),
        "total_label": ParagraphStyle(
            "total_label",
            fontName="PTSans-Bold",
            fontSize=9.2,
            leading=12,
            textColor=INK,
            alignment=TA_RIGHT,
        ),
        "total_value": ParagraphStyle(
            "total_value",
            fontName="PTSans-Bold",
            fontSize=16,
            leading=20,
            textColor=BRAND_DARK,
            alignment=TA_RIGHT,
        ),
        "total_note": ParagraphStyle(
            "total_note",
            fontName="PTSans",
            fontSize=7.2,
            leading=9.4,
            textColor=MUTED,
            alignment=TA_RIGHT,
        ),
        "notice": ParagraphStyle(
            "notice",
            fontName="PTSans",
            fontSize=7.8,
            leading=10.4,
            textColor=AMBER_INK,
        ),
        "notice_title": ParagraphStyle(
            "notice_title",
            fontName="PTSans-Bold",
            fontSize=7.8,
            leading=10.4,
            textColor=AMBER_INK,
        ),
    }


def parties_table(order: dict, styles: dict[str, ParagraphStyle]) -> Table:
    payer = order["payer"]
    left = [
        Paragraph("ПОСТАВЩИК", styles["label"]),
        Paragraph("ООО «Учебный поставщик»", styles["name"]),
        Paragraph("Вымышленная организация", styles["small"]),
        Paragraph("Учебные реквизиты, не для реальных платежей", styles["small"]),
    ]
    right = [
        Paragraph("ПОКУПАТЕЛЬ И ПЛАТЕЛЬЩИК", styles["label"]),
        Paragraph(payer["name"], styles["name"]),
        Paragraph(
            f"ИНН {payer['inn']} · КПП {payer['kpp']}",
            styles["value"],
        ),
        Paragraph(f"{payer['address']} · {payer['email']}", styles["value"]),
    ]

    table = Table([[left, right]], colWidths=[(PAGE_W - 68) * 0.43, (PAGE_W - 68) * 0.57])
    table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (0, 0), 16),
                ("RIGHTPADDING", (1, 0), (1, 0), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return table


def items_table(items: list[dict], variant: str, styles: dict[str, ParagraphStyle]) -> Table:
    head = [
        Paragraph("№", styles["table_head"]),
        Paragraph("ТОВАР ПОСТАВЩИКА И ПОЗИЦИЯ ЗАЯВКИ", styles["table_head"]),
        Paragraph("КОЛ-ВО", styles["table_head_right"]),
        Paragraph("ЦЕНА", styles["table_head_right"]),
        Paragraph("СУММА", styles["table_head_right"]),
    ]

    rows: list[list] = [head]
    for item in items:
        product = [
            Paragraph(item["supplierName"], styles["item"]),
            Paragraph(
                f"Позиция заявки: {item['clientName']} · Арт. {item['supplierSku']}",
                styles["item_secondary"],
            ),
        ]
        rows.append(
            [
                Paragraph(str(item["id"]), styles["cell"]),
                product,
                Paragraph(f"{item['quantity']} {item['unit']}", styles["cell_right"]),
                Paragraph(rub(item["unitPriceKopecks"]), styles["cell_right"]),
                Paragraph(rub(item["lineTotalKopecks"]), styles["cell_bold_right"]),
            ]
        )

    available = PAGE_W - 68
    widths = [24, available - 24 - 48 - 76 - 86, 48, 76, 86]
    table = Table(rows, colWidths=widths, repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8F0EA")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, 0), 7),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 7),
        ("TOPPADDING", (0, 1), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 5),
        ("LINEBELOW", (0, 0), (-1, 0), 0.8, BRAND),
        ("LINEBELOW", (0, 1), (-1, -1), 0.35, LINE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FBF9F4")]),
    ]
    table.setStyle(TableStyle(style))
    return table


def total_block(
    items: list[dict],
    total_kopecks: int,
    variant: str,
    total_count: int,
    styles: dict[str, ParagraphStyle],
) -> Table:
    if variant == "preliminary":
        label = "Предварительный итог"
        note = f"В итог включены {len(items)} из {total_count} позиций. Сумма может измениться."
    else:
        label = "Итого к оплате"
        note = "В итог включены все позиции. Сумма окончательная."

    data = [
        [Paragraph(label, styles["total_label"]), Paragraph(rub(total_kopecks), styles["total_value"])],
        ["", Paragraph(note, styles["total_note"])],
    ]
    table = Table(data, colWidths=[(PAGE_W - 68) * 0.58, (PAGE_W - 68) * 0.42])
    table.setStyle(
        TableStyle(
            [
                ("ALIGN", (0, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ("SPAN", (0, 1), (-1, 1)),
                ("TOPPADDING", (0, 1), (-1, 1), 2),
            ]
        )
    )
    return table


def notice_box(
    preliminary_count: int,
    total_count: int,
    variant: str,
    styles: dict[str, ParagraphStyle],
) -> Table:
    if variant == "preliminary":
        pending = total_count - preliminary_count
        pending_word = plural_ru(pending, "позиция", "позиции", "позиций")
        pending_verb = plural_ru(pending, "ожидает", "ожидают", "ожидают")
        pending_pronoun = plural_ru(
            pending,
            "Она остаётся",
            "Они остаются",
            "Они остаются",
        )
        pending_not = plural_ru(pending, "не входит", "не входят", "не входят")
        pending_add = plural_ru(pending, "мы добавим её", "мы добавим их", "мы добавим их")
        text = (
            f"<b>Ещё {pending} {pending_word} {pending_verb} подбора.</b> "
            f"{pending_pronoun} в заявке, но {pending_not} в этот предварительный счёт и в итог. "
            f"После подбора {pending_add}, пересчитаем сумму и сформируем окончательный счёт. "
            "Оплачивать предварительный документ не нужно."
        )
    else:
        text = (
            "<b>Все позиции подобраны.</b> Сроки отгрузки по каждой позиции указаны в кабинете "
            "покупателя. Оплата — отдельный от обработки этап: после поступления оплаты заявка "
            "передаётся поставщику. Статус оплаты: не оплачено."
        )

    table = Table(
        [[Paragraph(text, styles["notice"])]],
        colWidths=[PAGE_W - 68],
    )
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), WARM),
                ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#E8D4B0")),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    return table


def generate(order: dict, variant: str) -> Path:
    items = build_items(order, variant)
    total_kopecks = sum(int(item["lineTotalKopecks"]) for item in items)
    all_items = build_items(order, "final")
    total_count = len(all_items)

    filename = (
        "preliminary-invoice-853933.pdf"
        if variant == "preliminary"
        else "invoice-853933.pdf"
    )
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUTPUT_DIR / filename

    doc = SimpleDocTemplate(
        str(target),
        pagesize=A4,
        leftMargin=34,
        rightMargin=34,
        topMargin=118,
        bottomMargin=50,
        title=f"{'Предварительный счёт' if variant == 'preliminary' else 'Учебный счёт'} DEMO-853933",
        author="Учебный прототип",
        subject="Учебный документ. Не для реальных платежей.",
    )

    styles = make_styles()
    story = [
        parties_table(order, styles),
        Spacer(1, 5 * mm),
        items_table(items, variant, styles),
        Spacer(1, 3 * mm),
        total_block(items, total_kopecks, variant, total_count, styles),
        Spacer(1, 4 * mm),
        KeepTogether(notice_box(len(items), total_count, variant, styles)),
    ]

    doc.build(
        story,
        onFirstPage=lambda c, d: header_and_footer(c, d, variant),
        onLaterPages=lambda c, d: header_and_footer(c, d, variant),
    )
    return target


def main() -> None:
    register_fonts()
    order = json.loads(SOURCE_PATH.read_text(encoding="utf-8"))
    preliminary = generate(order, "preliminary")
    final = generate(order, "final")
    print(f"Сформирован: {preliminary}")
    print(f"Сформирован: {final}")


if __name__ == "__main__":
    main()
