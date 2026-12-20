import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react';
import type { OrderView } from '../api/types';
import { BrandMark } from './BrandMark';
import { Icon } from './Icon';

interface SiteHeaderProps {
  view: OrderView | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
}

function SearchForm({
  inputId,
  inputRef,
  query,
  disabled,
  onChange,
  onSubmit,
  compact = false,
}: {
  inputId: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  query: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  compact?: boolean;
}) {
  return (
    <form
      className={compact ? 'mobile-search__form' : 'header-search'}
      role="search"
      onSubmit={onSubmit}
    >
      <label className="visually-hidden" htmlFor={inputId}>
        Поиск по позициям заявки
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className={compact ? 'mobile-search__input' : 'header-search__input'}
        type="search"
        placeholder="Поиск по названию или артикулу"
        value={query}
        disabled={disabled}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.currentTarget.blur();
          }
        }}
      />
      {!compact && (
        <span className="header-search__scope" aria-hidden="true">
          Заявка
        </span>
      )}
      <button
        className={compact ? 'mobile-search__submit' : 'header-search__submit'}
        type="submit"
        aria-label="Найти позиции"
        disabled={disabled}
      >
        <Icon name="search" size={compact ? 18 : 20} />
      </button>
    </form>
  );
}

export function SiteHeader({
  view,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
}: SiteHeaderProps) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mobileSearchOpen) mobileInputRef.current?.focus();
  }, [mobileSearchOpen]);

  const searchDisabled = view === null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchSubmit();
    setMobileSearchOpen(false);
  };

  const orderLabel = view ? `Заявка № ${view.number}` : 'Загрузка заявки…';

  return (
    <header className="site-top">
      <div className="utility-bar">
        <div className="container utility-bar__inner">
          <nav className="utility-nav" aria-label="Разделы заявки">
            <a href="#status">Статус заявки</a>
            <a href="#items">Товарные позиции</a>
            <a href="#payment">Оплата и счёт</a>
            <a href="#payer">Реквизиты</a>
          </nav>

          <div className="utility-bar__aside">
            <span className="utility-bar__order">{orderLabel}</span>
            <span className="utility-bar__badge">Учебные данные</span>
          </div>
        </div>
      </div>

      <div className="site-header">
        <div className="container site-header__inner">
          <a className="brand" href="#top">
            <BrandMark size={42} className="brand__mark" />
            <span className="brand__copy">
              <span className="brand__name">Учебный поставщик</span>
              <span className="brand__cabinet">кабинет покупателя</span>
            </span>
            <span className="visually-hidden"> — в начало страницы</span>
          </a>

          <a className="header-catalog" href="#payment">
            <Icon name="grid" size={20} />
            <span>Документы</span>
          </a>

          <SearchForm
            inputId="header-search-input"
            query={searchQuery}
            disabled={searchDisabled}
            onChange={onSearchChange}
            onSubmit={handleSubmit}
          />

          <nav className="header-actions" aria-label="Быстрые переходы">
            <a className="header-action header-action--positions" href="#items">
              <Icon name="list" size={21} />
              <span>Позиции</span>
            </a>
            <a
              className="header-action header-action--invoice"
              href="#payment"
              aria-label="Счёт и оплата"
            >
              <Icon name="file" size={21} />
              <span>Счёт</span>
            </a>
            <a className="header-action header-action--payer" href="#payer">
              <Icon name="user" size={21} />
              <span>Реквизиты</span>
            </a>
          </nav>

          <button
            className="header-search-toggle"
            type="button"
            aria-label={mobileSearchOpen ? 'Закрыть поиск' : 'Открыть поиск'}
            aria-expanded={mobileSearchOpen}
            aria-controls="mobile-search"
            disabled={searchDisabled}
            onClick={() => setMobileSearchOpen((open) => !open)}
          >
            <Icon name={mobileSearchOpen ? 'close' : 'search'} size={22} />
          </button>
        </div>

        {mobileSearchOpen && (
          <div className="mobile-search" id="mobile-search">
            <div className="container">
              <SearchForm
                inputId="mobile-search-input"
                inputRef={mobileInputRef}
                query={searchQuery}
                disabled={searchDisabled}
                onChange={onSearchChange}
                onSubmit={handleSubmit}
                compact
              />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
