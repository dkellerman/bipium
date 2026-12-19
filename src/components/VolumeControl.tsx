import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Range } from './Range';
import { useApp } from '@/AppContext';
import { sendOneEvent } from '@/tracking';
import { int } from '@/lib/numbers';

export function VolumeControl() {
  const { muted, setMuted, volume, setVolume } = useApp();
  const VolumeIcon = muted ? VolumeX : Volume2;

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={muted ? 'Unmute' : 'Mute'}
        onClick={() => {
          setMuted(value => !value);
          sendOneEvent(`set_mute_${muted ? 'off' : 'on'}`);
        }}
      >
        <VolumeIcon className="size-5" />
      </Button>
      <div className="min-w-0 flex-1">
        <Range
          min={0}
          max={100}
          step={1}
          value={volume}
          onDrag={value => {
            const next = int(value);
            setVolume(next);
            sendOneEvent('set_volume', '', value, next);
          }}
        />
      </div>
    </div>
  );
}
