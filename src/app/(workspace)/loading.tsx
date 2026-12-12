import { CapablLoadingScreen } from "@/components/brand/CapablLoadingScreen";

export default function WorkspaceLoading() {
  return (
    <CapablLoadingScreen
      label="Loading your Digital Twin workspace..."
      fullScreen={false}
      className="min-h-[60vh]"
    />
  );
}
