import * as SliderPrimitive from '@radix-ui/react-slider';
import { Volume, Volume1, Volume2, VolumeX } from 'lucide-react';

interface VolumeSliderProps {
  volume: number;
  onVolumeChange: (vol: number) => void;
}

export function VolumeSlider({ volume, onVolumeChange }: VolumeSliderProps) {
  const muted = volume === 0;
  const VolumeIcon = muted ? VolumeX : volume < 0.3 ? Volume : volume < 0.7 ? Volume1 : Volume2;

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onVolumeChange(muted ? 1 : 0)}
        aria-label={muted ? 'Unmute' : 'Mute'}
        aria-pressed={muted}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:text-foreground active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <VolumeIcon size={20} aria-hidden="true" />
      </button>

      <SliderPrimitive.Root
        value={[Math.round(volume * 100)]}
        max={100}
        step={1}
        aria-label="Volume"
        onValueChange={([next]) => onVolumeChange(next / 100)}
        onPointerDown={(e) => e.stopPropagation()}
        className="group relative flex h-11 w-24 touch-none select-none items-center md:w-32"
      >
        <SliderPrimitive.Track className="relative h-[3px] w-full grow overflow-hidden bg-foreground/15">
          <SliderPrimitive.Range className="absolute h-full bg-foreground" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-4 w-[6px] bg-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background" />
      </SliderPrimitive.Root>
    </div>
  );
}
