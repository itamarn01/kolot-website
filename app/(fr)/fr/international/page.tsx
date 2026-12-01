import WorldwidePage from "@/components/worldwide/WorldwidePage";
import { worldwideMetadata } from "@/components/worldwide/metadata";

export const metadata = worldwideMetadata("fr");
export default function Page() {
  return <WorldwidePage lang="fr" />;
}
