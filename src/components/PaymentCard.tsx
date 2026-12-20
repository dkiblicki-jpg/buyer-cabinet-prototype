import {
  getPublicInvoiceUrl,
  type PaymentState,
  type ScenarioView,
} from '../domain/order';
import { Icon } from './Icon';

interface PaymentCardProps {
  view: ScenarioView;
}

function getBadgeClass(tone: 'neutral' | 'warning' | 'success'): string {
  if (tone === 'success') return 'badge badge--success';
  if (tone === 'warning') return 'badge badge--warning';
  return 'badge badge--neutral';
}

function getDownloadLabel(state: PaymentState): string {
  switch (state) {
    case 'preliminary':
      return 'Скачать предварительный счёт';
    case 'awaiting_payment':
      return 'Скачать счёт для оплаты';
    case 'paid':
      return 'Скачать счёт PDF';
    case 'not_issued':
      return 'Счёт ещё не сформирован';
  }
}

export function PaymentCard({ view }: PaymentCardProps) {
  const { invoice, payment } = view;

  return (
    <section className="panel payment-card" aria-labelledby="payment-title">
      <div className="panel__head">
        <div>
          <p className="eyebrow">Оплата</p>
          <h2 id="payment-title" className="panel__title">
            Счёт и оплата
          </h2>
        </div>
        <span className={getBadgeClass(payment.tone)}>{payment.label}</span>
      </div>

      <p className="panel__lead">{payment.note}</p>

      {invoice ? (
        <div className="invoice-box">
          <div className="invoice-box__head">
            <span className="invoice-box__icon" aria-hidden="true">
              <Icon name="file" size={20} />
            </span>
            <div className="invoice-box__identity">
              <strong>
                {invoice.title} № {invoice.number}
              </strong>
              <span>{invoice.createdAtLabel} · PDF, 1 страница</span>
            </div>
            <span className="invoice-box__tag">Учебный</span>
          </div>

          <div className="invoice-box__actions">
            <a
              className="button button--secondary invoice-box__button"
              href={getPublicInvoiceUrl(invoice.file)}
              download={invoice.downloadName}
            >
              <Icon name="download" size={17} />
              <span>{getDownloadLabel(payment.state)}</span>
            </a>
            <a
              className="text-link"
              href={getPublicInvoiceUrl(invoice.file)}
              target="_blank"
              rel="noreferrer"
            >
              Открыть PDF
              <span className="visually-hidden"> в новой вкладке</span>
              <Icon name="external" size={14} />
            </a>
          </div>
        </div>
      ) : (
        <div className="invoice-empty">
          <span className="invoice-empty__icon" aria-hidden="true">
            <Icon name="file" size={20} />
          </span>
          <div>
            <strong>Счёт ещё не сформирован</strong>
            <span>Он появится здесь, когда начнётся подбор товаров.</span>
          </div>
        </div>
      )}

      {payment.state === 'paid' && payment.paidAtLabel && (
        <p className="payment-card__paid">
          <Icon name="check" size={16} />
          <span>Оплата получена: {payment.paidAtLabel}</span>
        </p>
      )}

      <div className="panel__footnote payment-card__rule">
        <Icon name="card" size={16} />
        <p>Оплата — отдельный процесс. Она не заменяет этап обработки заявки.</p>
      </div>
    </section>
  );
}
