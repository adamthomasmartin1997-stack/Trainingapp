import { ScreenHeader } from "@/components/screen";
import { HistoryView } from "./history-view";

export const metadata = { title: "History · Training Log" };

export default function HistoryPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Training Log" title="History" />
      <HistoryView />
    </div>
  );
}
