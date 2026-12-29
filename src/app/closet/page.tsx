import { ClosetScreen } from "@/components/closet/closet-screen";
import { WardrobeReady } from "@/components/wardrobe/wardrobe-ready";

export default function Page() {
  return (
    <WardrobeReady>
      <ClosetScreen />
    </WardrobeReady>
  );
}
