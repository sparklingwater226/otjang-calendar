import { SettingsScreen } from "@/components/settings/settings-screen";
import { WardrobeReady } from "@/components/wardrobe/wardrobe-ready";

export default function Page() {
  return (
    <WardrobeReady>
      <SettingsScreen />
    </WardrobeReady>
  );
}
