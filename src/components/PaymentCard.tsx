import { invoiceDownloadUrl } from '../api/client';
import type { OrderView } from '../api/types';
import { Icon } from './Icon';

interface PaymentCardProps {
  view: OrderView;
}

function getBadgeClass(tone: 'neutral' | 'warning' | 'success'): string {
  if (tone === 'success') return 'badge badge--success';
  if (tone === 'warning') return 'badge badge--warning';
  return 'badge badge--neutral';
}

export function PaymentCard({ view }: PaymentCardProps) {
  const { invoice, payment } = view;

  return (
    <section
      className="panel payment-card"
      id="payment"
      aria-labelledby="payment-title"
    >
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
              className="button button--primary invoice-box__button"
              href={invoiceDownloadUrl(view.number)}
              download={invoice.downloadName}
            >
              <Icon name="download" size={17} />
              <span>{invoice.downloadLabel}</span>
            </a>
            <a
              className="text-link"
              href={invoiceDownloadUrl(view.number)}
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
        <Icon name="shield" size={16} />
        <p>Оплата — отдельный процесс. Она не заменяет этап обработки заявки.</p>
      </div>
    </section>
  );
}
