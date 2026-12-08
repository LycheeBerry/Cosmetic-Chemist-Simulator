import { LabCanvas } from './scene/LabCanvas';
import { TitleOverlay } from './ui/TitleOverlay';
import { GameHud } from './ui/GameHud';
import { useLabStore } from './store/useLabStore';
import { useLabHotkeys } from './hooks/useLabHotkeys';

export default function App() {
  useLabHotkeys();
  const mode = useLabStore((s) => s.cameraMode);
  return (
    <div className="relative h-full w-full">
      <LabCanvas />
      {mode === 'TITLE_DESK' ? <TitleOverlay /> : <GameHud />}
    </div>
  );
}
