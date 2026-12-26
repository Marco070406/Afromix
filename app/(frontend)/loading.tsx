import { PlayingBars } from "@/app/(frontend)/components/ui/playing-bars";

export default function Loading() {
  return (
    <div role="status" aria-label="AfroMix" className="flex h-full min-h-[50vh] items-center justify-center text-purple-300">
      <PlayingBars className="scale-[2]" />
    </div>
  );
}
