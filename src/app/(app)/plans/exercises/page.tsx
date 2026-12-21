import { ScreenHeader } from "@/components/screen";
import { LibraryView } from "./library-view";

export const metadata = { title: "Exercise library · Training Log" };

export default function ExercisesPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Plans" title="Exercises" />
      <LibraryView />
    </div>
  );
}
