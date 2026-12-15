import { get, set, del } from 'idb-keyval';
import type { GameState } from '../core/types.ts';

const SAVE_KEY = 'game_diablo_save_v1';

export async function loadSavedState(): Promise<GameState | null> {
  try {
    const data = await get<GameState>(SAVE_KEY);
    return data ?? null;
  } catch {
    return null;
  }
}

export async function persistState(state: GameState): Promise<void> {
  try {
    await set(SAVE_KEY, {
      ...state,
      lastSavedAt: Date.now(),
      floatingTexts: [],
      lootBeams: [],
    });
  } catch {
    // 瀏覽器隱私模式或配額限制時靜默忽略
  }
}

export async function clearSavedState(): Promise<void> {
  try {
    await del(SAVE_KEY);
  } catch {
    // ignore
  }
}
