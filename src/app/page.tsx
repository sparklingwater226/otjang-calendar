import { CalendarScreen } from "@/components/calendar/calendar-screen";
import { WardrobeReady } from "@/components/wardrobe/wardrobe-ready";

export default function Page() {
  return (
    <WardrobeReady>
      <CalendarScreen />
    </WardrobeReady>
  );
}
