import { ComingSoon, ScreenHeader } from "@/components/screen";

export const metadata = { title: "History · Training Log" };

export default function HistoryPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Training Log" title="History" />
      <ComingSoon step="Step 2">Your logged sessions, with an arrow on every lift that went up.</ComingSoon>
    </div>
  );
}
