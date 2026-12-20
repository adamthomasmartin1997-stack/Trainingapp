import { ComingSoon, ScreenHeader } from "@/components/screen";

export const metadata = { title: "Progress · Training Log" };

export default function ProgressPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Training Log" title="Progress" />
      <ComingSoon step="Later step">Strength, muscle volume, runs and PRs.</ComingSoon>
    </div>
  );
}
