import React, { useState, useRef, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

interface SwipeableRowProps {
  children: React.ReactNode;
  onDelete: () => void | Promise<void>;
  revealWidth?: number;
  className?: string;
  roundedClass?: string;
  disabled?: boolean;
}

export const SwipeableRow: React.FC<SwipeableRowProps> = ({
  children,
  onDelete,
  revealWidth = 84,
  className = '',
  roundedClass = 'rounded-2xl',
  disabled = false,
}) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  const [offset, setOffset] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isDraggingRef = useRef(false);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const currentOffsetRef = useRef(0);

  // Синхронизация текущего смещения в ref
  useEffect(() => {
    currentOffsetRef.current = offset;
  }, [offset]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled || isDeleting) return;
    // Игнорируем клик правой кнопкой мыши
    if (e.button !== 0) return;

    // Предотвращаем всплытие к родительским свайпаемым элементам (например, карточке упражнения)
    e.stopPropagation();

    // Если кликнули на интерактивный инпут/кнопку внутри развернутого элемента, не перехватываем
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'BUTTON' ||
      target.tagName === 'TEXTAREA' ||
      target.closest('button') ||
      target.closest('input')
    ) {
      if (!isOpen) return;
    }

    isDraggingRef.current = true;
    isHorizontalSwipeRef.current = null;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Игнорируем ошибки захвата указателя
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || disabled || isDeleting) return;

    const deltaX = e.clientX - startXRef.current;
    const deltaY = e.clientY - startYRef.current;

    // Определение направления свайпа (горизонтальный vs вертикальный)
    if (isHorizontalSwipeRef.current === null) {
      if (Math.abs(deltaY) > 8 && Math.abs(deltaY) > Math.abs(deltaX)) {
        // Вертикальный скролл — отменяем горизонтальный перехват
        isHorizontalSwipeRef.current = false;
        isDraggingRef.current = false;
        return;
      }
      if (Math.abs(deltaX) > 6 && Math.abs(deltaX) >= Math.abs(deltaY)) {
        isHorizontalSwipeRef.current = true;
      }
    }

    if (isHorizontalSwipeRef.current !== true) return;

    let targetOffset = (isOpen ? -revealWidth : 0) + deltaX;

    // Ограничение свайпа вправо
    if (targetOffset > 0) {
      targetOffset = targetOffset * 0.2; // сопротивление
    }

    // Ограничение свайпа влево за точку остановки
    if (targetOffset < -revealWidth) {
      const extra = targetOffset + revealWidth;
      targetOffset = -revealWidth + extra * 0.25; // упругое сопротивление после точки остановки
    }

    setOffset(targetOffset);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    try {
      if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      }
    } catch {
      // Игнорируем
    }

    if (isHorizontalSwipeRef.current === true) {
      // Точка остановки: если сдвинули более чем на 35px влево, фиксируем на остановке revealWidth
      if (offset < -35) {
        setOffset(-revealWidth);
        setIsOpen(true);
      } else {
        // Иначе возвращаем в исходное закрытое положение
        setOffset(0);
        setIsOpen(false);
      }
    }
  };

  const handlePointerCancel = () => {
    isDraggingRef.current = false;
    isHorizontalSwipeRef.current = null;
    setOffset(isOpen ? -revealWidth : 0);
  };

  const handleContentClick = (e: React.MouseEvent) => {
    // Если ряд открыт на удаление, клик по нему просто закрывает его без срабатывания дочерних действий
    if (isOpen) {
      e.stopPropagation();
      setOffset(0);
      setIsOpen(false);
    }
  };

  const handleDeleteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleting(true);
    try {
      await onDelete();
    } catch {
      setIsDeleting(false);
      setOffset(0);
      setIsOpen(false);
    }
  };

  return (
    <div
      className={clsx('relative overflow-hidden select-none', roundedClass, className)}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      {/* Задняя плашка действия удаления */}
      <div
        className={clsx(
          'absolute inset-y-0 right-0 flex items-center justify-center bg-rose-600/90 hover:bg-rose-600 active:bg-rose-700 text-white font-bold transition-colors cursor-pointer z-0',
          roundedClass
        )}
        style={{ width: `${revealWidth}px` }}
        onClick={handleDeleteClick}
        title={isEn ? 'Delete' : 'Удалить'}
      >
        <div className="flex flex-col items-center justify-center gap-1 text-center py-1">
          <Trash2 className="w-5 h-5 text-white animate-in zoom-in-50 duration-150" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-100">
            {isDeleting ? '...' : (isEn ? 'Delete' : 'Удалить')}
          </span>
        </div>
      </div>

      {/* Передняя плашка с содержимым элемента */}
      <div
        onClick={handleContentClick}
        className={clsx('relative z-10 w-full transition-transform', isDraggingRef.current ? 'duration-0' : 'duration-200')}
        style={{
          transform: `translateX(${offset}px)`,
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
