import React, { useEffect, useState } from 'react';

interface NumericInputProps {
  value: number;
  onChange: (value: number) => void;
  allowDecimal?: boolean;
  min?: number;
  max?: number;
  fallback?: number;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
}

function formatNum(n: number): string {
  return Number.isFinite(n) ? String(n) : '0';
}

/**
 * Контролируемое числовое поле без артефакта ведущего нуля («010») при очистке
 * или вводе числа поверх нуля, с поддержкой запятой на мобильной клавиатуре.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  allowDecimal = false,
  min,
  max,
  fallback,
  placeholder,
  className,
  'aria-label': ariaLabel,
}) => {
  const [raw, setRaw] = useState<string>(() => formatNum(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setRaw(formatNum(value));
    }
  }, [value, isFocused]);

  const resolvedFallback = fallback ?? min ?? 0;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let next = e.target.value;

    if (allowDecimal) {
      next = next.replace(',', '.').replace(/[^\d.]/g, '');
      const firstDot = next.indexOf('.');
      if (firstDot !== -1) {
        next = next.slice(0, firstDot + 1) + next.slice(firstDot + 1).replace(/\./g, '');
      }
      if (next.startsWith('.')) {
        next = `0${next}`;
      }
    } else {
      next = next.replace(/\D/g, '');
    }

    // Убираем лишние ведущие нули перед цифрой (010 -> 10), сохраняя 0.5 и одиночный 0
    next = next.replace(/^0+(?=\d)/, '');

    setRaw(next);

    if (next === '' || next === '.') {
      onChange(resolvedFallback);
      return;
    }

    const parsed = allowDecimal ? parseFloat(next) : parseInt(next, 10);
    if (!Number.isNaN(parsed)) {
      onChange(parsed);
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    e.currentTarget.select();
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = allowDecimal ? parseFloat(raw) : parseInt(raw, 10);
    let resolved = Number.isNaN(parsed) ? resolvedFallback : parsed;
    if (min !== undefined && resolved < min) resolved = min;
    if (max !== undefined && resolved > max) resolved = max;

    setRaw(formatNum(resolved));
    onChange(resolved);
  };

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      value={raw}
      placeholder={placeholder ?? '0'}
      aria-label={ariaLabel}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
      className={className}
    />
  );
};
