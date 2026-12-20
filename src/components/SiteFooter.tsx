import { Icon } from './Icon';

interface SiteFooterProps {
  repositoryUrl: string;
}

export function SiteFooter({ repositoryUrl }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p className="site-footer__disclaimer">
          Учебный прототип · {year}. Реквизиты, статусы и документы
          демонстрационные; счёт не предназначен для оплаты.
        </p>

        <div className="site-footer__links">
          <a href={repositoryUrl} target="_blank" rel="noreferrer">
            Исходный код на GitHub
            <span className="visually-hidden"> (откроется в новой вкладке)</span>
            <Icon name="external" size={14} />
          </a>
          <span>Заявка № 853933</span>
        </div>
      </div>
    </footer>
  );
}
