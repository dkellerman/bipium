import type { MouseEventHandler } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StepButtonsProps {
  onIncrement: MouseEventHandler<HTMLButtonElement>;
  onDecrement: MouseEventHandler<HTMLButtonElement>;
  disableIncrement: boolean;
  disableDecrement: boolean;
  incrementLabel: string;
  decrementLabel: string;
  /** Extra classes for both buttons (e.g. a size override). */
  buttonClassName?: string;
}

export function StepButtons({
  onIncrement,
  onDecrement,
  disableIncrement,
  disableDecrement,
  incrementLabel,
  decrementLabel,
  buttonClassName,
}: StepButtonsProps) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn('size-14 p-3 text-3xl pointer-fine:text-2xl', 'sm:size-12 sm:p-2', buttonClassName)}
        disabled={disableIncrement}
        title={incrementLabel}
        aria-label={incrementLabel}
        onClick={onIncrement}
      >
        +
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn('size-14 p-3 text-3xl pointer-fine:text-2xl', 'sm:size-12 sm:p-2', buttonClassName)}
        disabled={disableDecrement}
        title={decrementLabel}
        aria-label={decrementLabel}
        onClick={onDecrement}
      >
        -
      </Button>
    </div>
  );
}
