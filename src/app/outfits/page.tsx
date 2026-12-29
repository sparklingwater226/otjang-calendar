import { OutfitsScreen } from "@/components/outfits/outfits-screen";
import { WardrobeReady } from "@/components/wardrobe/wardrobe-ready";

export default function Page() {
  return (
    <WardrobeReady>
      <OutfitsScreen />
    </WardrobeReady>
  );
}
