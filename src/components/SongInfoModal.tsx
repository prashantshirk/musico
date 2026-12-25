import { usePlayerStore } from '../store/playerStore';
import { formatTime } from '../utils/time';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from './ui/drawer';

interface SongInfoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SongInfoModal({ open, onOpenChange }: SongInfoModalProps) {
  const currentSong = usePlayerStore((state) => state.currentSong);

  if (!currentSong) return null;

  const sections: { heading: string; rows: [string, string | null][] }[] = [
    {
      heading: 'Track',
      rows: [
        ['Title', currentSong.title],
        ['Artist', currentSong.artist],
        ['Album', currentSong.album || null],
        ['Position', currentSong.track ? `#${currentSong.track}` : null],
        ['Duration', formatTime(currentSong.duration)],
      ],
    },
    {
      heading: 'Release',
      rows: [
        ['Year', currentSong.year ? String(currentSong.year) : null],
        ['Genre', currentSong.genre || null],
      ],
    },
    {
      heading: 'File',
      rows: [
        ['Format', currentSong.suffix?.toUpperCase() || null],
        ['Bitrate', currentSong.bitRate ? `${currentSong.bitRate} kbps` : null],
        ['Size', currentSong.size ? `${(currentSong.size / 1048576).toFixed(2)} MB` : null],
      ],
    },
  ];

  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="px-6 pb-2 text-left">
          <DrawerTitle>Track details</DrawerTitle>
          <DrawerDescription className="mt-1 truncate">{currentSong.title}</DrawerDescription>
        </DrawerHeader>

        <div className="pb-safe-6 overflow-y-auto px-6">
          {sections.map((section) => {
            const rows = section.rows.filter((row): row is [string, string] => !!row[1]);
            if (rows.length === 0) return null;

            return (
              <section key={section.heading} className="mt-6 first:mt-2">
                <h3 className="board-label mb-2">
                  {section.heading}
                </h3>
                <dl className="divide-y divide-rule border-y border-rule">
                  {rows.map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-6 py-3">
                      <dt className="board-label shrink-0">{label}</dt>
                      <dd className="min-w-0 truncate text-right font-mono text-[13px] tabular-nums text-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          })}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
