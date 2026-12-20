import { COMPANY, PAYER } from '../data/order';
import { BrandMark } from './BrandMark';

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <div className="brand">
          <BrandMark size={42} className="brand__mark" />
          <div className="brand__copy">
            <span className="brand__name">{COMPANY.productName}</span>
            <span className="brand__cabinet">{COMPANY.cabinetName}</span>
          </div>
        </div>

        <div className="account-chip">
          <span className="account-chip__avatar" aria-hidden="true">
            УП
          </span>
          <span className="account-chip__text">
            <span className="account-chip__name">{PAYER.name}</span>
            <span className="account-chip__caption">Учебный покупатель</span>
          </span>
        </div>
      </div>
    </header>
  );
}
