import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { RowGap } from './RowGap';
import { Button } from '@/components/ui/button';
import { Range } from './Range';
import { StepButtons } from './StepButtons';
import { useTapBPM } from '@/hooks';
import { useApp } from '@/AppContext';
import { cn, isEditableEventTarget } from '@/lib/utils';
import { sendEvent, sendOneEvent } from '@/tracking';
import { bpmMin, bpmMax, float } from '@/lib/numbers';

const FAST_PAIR_MS = 250;
const buttonMax = 300;

export function BPMControls() {
  const { bpm, updateBPM, clicker, started, setStarted } = useApp();
  const [editingBPM, setEditingBPM] = useState(false);
  const {
    bpm: tappedBPM,
    confidence: tapConfidence,
    handleTap,
    reset: resetTap,
    lastTapAt,
    lastInterval,
  } = useTapBPM(bpm);
  const bpmRef = useRef<HTMLInputElement | null>(null);
  const lastStep = useRef<{ direction: number; time: number; bpm: number } | null>(null);
  const tapStartThreshold = 0.8;
  const tapStartTimeoutRef = useRef<number | null>(null);

  function stepBpm(direction: 1 | -1, { timeStamp, detail }: MouseEvent<HTMLButtonElement>) {
    const previous = lastStep.current;
    // Keyboard activations have detail zero. The first click already moved one BPM.
    const pair =
      detail > 0 &&
      previous?.direction === direction &&
      previous.bpm === bpm &&
      timeStamp - previous.time <= FAST_PAIR_MS;
    const next = bpm + direction * (pair ? 4 : 1);
    lastStep.current = pair || !detail ? null : { direction, time: timeStamp, bpm: next };
    updateBPM(direction === 1 ? Math.min(buttonMax, next) : Math.max(bpmMin, next));
  }

  useEffect(() => {
    updateBPM(float(tappedBPM) || bpm);
  }, [tappedBPM]);

  useEffect(() => {
    if (!started && tapConfidence >= tapStartThreshold) {
      const interval = lastInterval ?? 0;
      const tapAt = lastTapAt ?? 0;
      const now = Date.now();
      const delay = interval > 0 ? Math.max(0, interval - (now - tapAt)) : 0;
      if (tapStartTimeoutRef.current) {
        window.clearTimeout(tapStartTimeoutRef.current);
      }
      tapStartTimeoutRef.current = window.setTimeout(() => {
        setStarted(true);
        sendEvent('tap_auto_start', 'BPMControls', tapConfidence, 1);
        resetTap();
        tapStartTimeoutRef.current = null;
      }, delay);
    }
  }, [started, tapConfidence, setStarted, resetTap, lastInterval, lastTapAt]);

  useEffect(() => {
    if (started && tapStartTimeoutRef.current) {
      window.clearTimeout(tapStartTimeoutRef.current);
      tapStartTimeoutRef.current = null;
    }
  }, [started]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableEventTarget(event.target)) return;
      if (event.key.toLowerCase() === 't') {
        handleTap();
        clicker?.click();
        sendOneEvent('tap');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap, clicker]);

  useEffect(() => {
    if (editingBPM && bpmRef.current) {
      bpmRef.current.value = String(bpm);
      bpmRef.current.focus();
      bpmRef.current.select();
    }
  }, [editingBPM]);

  return (
    <div className="contents *:mx-[18px] *:self-stretch">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 max-[420px]:gap-1 max-[420px]:px-0 px-1 pt-4! *:first:justify-self-start *:last:justify-self-end">
        <Button
          type="button"
          variant="outline"
          className="h-[46px] w-24 max-[380px]:w-20 rounded-full p-0 text-2xl pointer-fine:text-xl"
          title="Tap tempo"
          aria-label="Tap tempo"
          onClick={() => handleTap()}
          onMouseDown={() => {
            clicker.click();
            sendOneEvent('tap');
          }}
        >
          Tap
        </Button>

        <div className="flex justify-center">
          {editingBPM ? (
            <input
              ref={bpmRef}
              type="number"
              min={bpmMin}
              max={bpmMax}
              defaultValue={bpm}
              size={5}
              className={cn(
                'h-10 w-[140px] max-[420px]:w-[30vw] border-b border-dotted border-slate-500 dark:border-slate-400 bg-transparent px-1',
                'text-center text-4xl max-[420px]:text-[6.5vw] leading-none outline-none pointer-fine:text-3xl',
              )}
              onBlur={event => {
                const target = event.target as HTMLInputElement;
                updateBPM(float(target.value) || bpm);
                setEditingBPM(false);
              }}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  const target = event.target as HTMLInputElement;
                  updateBPM(float(target.value) || bpm);
                  setEditingBPM(false);
                }
              }}
            />
          ) : (
            <button
              type="button"
              className={cn(
                'whitespace-nowrap border-b border-dotted border-slate-500 dark:border-slate-400',
                'text-4xl max-[420px]:text-[6.5vw] leading-none pointer-fine:text-3xl',
              )}
              onClick={() => {
                setEditingBPM(true);
                sendEvent('edit_bpm');
              }}
            >
              {bpm} BPM
            </button>
          )}
        </div>

        <StepButtons
          onIncrement={event => stepBpm(1, event)}
          onDecrement={event => stepBpm(-1, event)}
          disableIncrement={bpm >= buttonMax}
          disableDecrement={bpm <= bpmMin}
          incrementLabel="Increase BPM"
          decrementLabel="Decrease BPM"
          // Tap and this pair are both 96px wide, so the readout is centered between them (Tap
          // is a pill as tall as these buttons).
          buttonClassName="touch-manipulation size-[46px] max-[380px]:size-[38px] p-2 sm:size-[46px]"
        />
      </div>

      <RowGap />
      <div className="px-5 pt-0! pb-0.5!">
        <Range
          min={bpmMin}
          max={bpmMax}
          step={1}
          value={bpm}
          onDrag={updateBPM}
          labelRotation={-60}
          tickClassName="text-px-19 max-[400px]:text-[4.5vw] sm:text-px-18"
          ticks={[50, 80, 100, 120, 140, 160, 180, 200, 220, 240, bpmMax]}
        />
      </div>
    </div>
  );
}
