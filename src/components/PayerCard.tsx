import type { Payer } from '../api/types';
import { Icon } from './Icon';

interface PayerCardProps {
  payer: Payer;
}

export function PayerCard({ payer }: PayerCardProps) {
  return (
    <section
      className="panel payer-card"
      id="payer"
      aria-labelledby="payer-title"
    >
      <div className="panel__head">
        <div>
          <p className="eyebrow">Реквизиты</p>
          <h2 id="payer-title" className="panel__title">
            Покупатель и плательщик
          </h2>
        </div>
        <span className="badge badge--neutral">Учебные данные</span>
      </div>

      <p className="payer-card__name">{payer.name}</p>

      <dl className="requisites">
        <div className="requisites__item">
          <dt>ИНН</dt>
          <dd>{payer.inn}</dd>
        </div>
        <div className="requisites__item">
          <dt>КПП</dt>
          <dd>{payer.kpp}</dd>
        </div>
        <div className="requisites__item requisites__item--wide">
          <dt>Адрес</dt>
          <dd>{payer.address}</dd>
        </div>
        <div className="requisites__item requisites__item--wide">
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${payer.email}`}>{payer.email}</a>
          </dd>
        </div>
      </dl>

      <div className="panel__footnote payer-card__note">
        <Icon name="shield" size={16} />
        <p>{payer.note}</p>
      </div>
    </section>
  );
}
