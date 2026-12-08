import { useEffect } from 'react';
import { useLabStore } from '../store/useLabStore';
import { playerRuntime } from '../store/playerRuntime';

const MOVE_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

/** Global keyboard map: WASD/arrows move, B grid edit, R rotate, E focus, Esc step back. */
export function useLabHotkeys() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (MOVE_CODES.has(e.code)) {
        playerRuntime.keys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault();
        return;
      }
      if (e.repeat) return;
      const s = useLabStore.getState();
      switch (e.code) {
        case 'KeyB':
          s.toggleGridEdit();
          break;
        case 'KeyR':
          if (s.cameraMode === 'GRID_EDIT' && s.gridSelectedId) s.rotateGridItem(s.gridSelectedId);
          break;
        case 'KeyE':
        case 'Enter':
          if (s.cameraMode === 'ROOM_WALK' && s.nearStationId) s.focusStation(s.nearStationId);
          break;
        case 'Escape':
          s.stepBack();
          break;
      }
    };
    const up = (e: KeyboardEvent) => playerRuntime.keys.delete(e.code);
    const clear = () => playerRuntime.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []);
}
