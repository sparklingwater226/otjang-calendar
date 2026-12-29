import { BackupScreen } from "@/components/backup/backup-screen";
import { WardrobeReady } from "@/components/wardrobe/wardrobe-ready";

export default function Page() {
  return (
    <WardrobeReady>
      <BackupScreen />
    </WardrobeReady>
  );
}
