interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Знак «два яруса»: стилизованные короба/слои поставки.
 * Тот же знак используется в favicon.
 */
export function BrandMark({ size = 40, className }: BrandMarkProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="16" fill="#15543F" />
      <rect x="15" y="20" width="34" height="11" rx="3" fill="#F8F1E3" />
      <rect x="20" y="35" width="24" height="10" rx="3" fill="#F7C66F" />
    </svg>
  );
}
