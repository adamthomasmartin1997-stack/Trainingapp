import { ComingSoon, ScreenHeader } from "@/components/screen";

export const metadata = { title: "Food · Training Log" };

export default function FoodPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Training Log" title="Food" />
      <ComingSoon step="Later step">Macros and fibre against your goal.</ComingSoon>
    </div>
  );
}
