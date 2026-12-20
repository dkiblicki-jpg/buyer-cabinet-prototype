import { PAYER } from '../data/order';
import { Icon } from './Icon';

export function PayerCard() {
  return (
    <section className="panel payer-card" aria-labelledby="payer-title">
      <div className="panel__head">
        <div>
          <p className="eyebrow">Реквизиты</p>
          <h2 id="payer-title" className="panel__title">
            Покупатель и плательщик
          </h2>
        </div>
        <span className="badge badge--neutral">Учебные данные</span>
      </div>

      <p className="payer-card__name">{PAYER.name}</p>

      <dl className="requisites">
        <div className="requisites__item">
          <dt>ИНН</dt>
          <dd>{PAYER.inn}</dd>
        </div>
        <div className="requisites__item">
          <dt>КПП</dt>
          <dd>{PAYER.kpp}</dd>
        </div>
        <div className="requisites__item requisites__item--wide">
          <dt>Адрес</dt>
          <dd>{PAYER.address}</dd>
        </div>
        <div className="requisites__item requisites__item--wide">
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${PAYER.email}`}>{PAYER.email}</a>
          </dd>
        </div>
      </dl>

      <div className="panel__footnote payer-card__note">
        <Icon name="shield" size={16} />
        <p>{PAYER.note}</p>
      </div>
    </section>
  );
}
