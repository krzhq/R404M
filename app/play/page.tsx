import { PlayScreen } from "@/components/game/PlayScreen";

export default function Page({ searchParams }: { searchParams: { leader?: string } }) {
  return <PlayScreen leaderId={searchParams.leader ?? "aidana"} />;
}
