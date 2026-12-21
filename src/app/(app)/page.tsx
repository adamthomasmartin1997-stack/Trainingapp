import { ScreenHeader } from "@/components/screen";
import { SignOutButton } from "./sign-out-button";
import { TodayView } from "./today-view";

export default function TodayPage() {
  const now = new Date();
  const day = now.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Europe/London" });
  const month = now.toLocaleDateString("en-GB", { month: "long", timeZone: "Europe/London" });

  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label={month} title={day} aside={<SignOutButton />} />
      <TodayView />
    </div>
  );
}
