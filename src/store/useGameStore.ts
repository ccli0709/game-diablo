import { create } from 'zustand';
import {
  applyOfflineProgress,
  autoEquipBestFromInventory,
  buyFlaskFromMerchant,
  chooseNodeEvent,
  createInitialState,
  equipItem,
  jumpToStageBoss,
  leaveMerchant,
  manualParryOrStrike,
  registerToCodex,
  reincarnateRun,
  salvageItem,
  stepGame,
  toggleLockItem,
  unequipSlot,
  upgradeTalent,
  useSkill,
} from '../engine/gameEngine.ts';
import { clearSavedState, loadSavedState, persistState } from '../engine/save.ts';
import type { AutoEquipPriority, AutoEventChoice, AutoFlaskMode, EquipSlot, GameState, Rarity } from '../core/types.ts';

export type ActiveTab = 'battle' | 'gear' | 'talent' | 'camp';

interface GameStore {
  game: GameState;
  activeTab: ActiveTab;
  hydrated: boolean;
  setActiveTab: (tab: ActiveTab) => void;
  hydrate: () => Promise<void>;
  tick: (dtSec: number) => void;
  parryOrStrike: () => void;
  triggerSkill: (skillId: 'cleave' | 'ward' | 'flask') => void;
  pickEvent: (optionId: string) => void;
  equip: (itemId: string) => void;
  unequip: (slot: EquipSlot) => void;
  salvage: (itemId: string) => void;
  buyTalent: (talentId: string) => void;
  reincarnate: () => void;
  toggleAutoSkills: () => void;
  toggleAutoBlock: () => void;
  toggleAutoEquip: () => void;
  setAutoEquipPriority: (priority: AutoEquipPriority) => void;
  oneClickEquip: () => void;
  setAutoEventChoice: (choice: AutoEventChoice) => void;
  setAutoFlaskMode: (mode: AutoFlaskMode) => void;
  jumpToBoss: () => void;
  buyFlask: () => void;
  closeMerchant: () => void;
  toggleLock: (itemId: string) => void;
  registerCodex: (itemId: string) => void;
  togglePowerSave: () => void;
  setAutoSalvage: (rarity: Rarity | 'none') => void;
  dismissOfflineBanner: () => void;
  resetAll: () => Promise<void>;
}

let saveAccum = 0;

export const useGameStore = create<GameStore>((set, get) => ({
  game: createInitialState(),
  activeTab: 'battle',
  hydrated: false,

  setActiveTab: (tab) => set({ activeTab: tab }),

  hydrate: async () => {
    const saved = await loadSavedState();
    if (saved) {
      const initial = createInitialState();
      const merged = applyOfflineProgress(
        {
          ...initial,
          ...saved,
          equipped: {
            ...initial.equipped,
            ...(saved.equipped ?? {}),
          },
          floatingTexts: [],
          lootBeams: [],
        },
        Date.now()
      );
      set({ game: merged, hydrated: true });
    } else {
      set({ hydrated: true });
    }
  },

  tick: (dtSec) => {
    const current = get().game;
    const next = stepGame(current, dtSec, Math.random);
    set({ game: next });
    saveAccum += dtSec;
    if (saveAccum >= 5) {
      saveAccum = 0;
      void persistState(next);
    }
  },

  parryOrStrike: () => {
    set((s) => ({ game: manualParryOrStrike(s.game, Math.random) }));
  },

  triggerSkill: (skillId) => {
    set((s) => {
      const clone: GameState = {
        ...s.game,
        skills: s.game.skills.map((sk) => ({ ...sk })),
        enemy: s.game.enemy ? { ...s.game.enemy } : null,
        floatingTexts: s.game.floatingTexts.map((f) => ({ ...f })),
        lootBeams: s.game.lootBeams.map((b) => ({ ...b })),
      };
      return { game: useSkill(clone, skillId, Math.random) };
    });
  },

  pickEvent: (optionId) => {
    set((s) => ({ game: chooseNodeEvent(s.game, optionId, Math.random) }));
  },

  equip: (itemId) => {
    set((s) => ({ game: equipItem(s.game, itemId) }));
  },

  unequip: (slot) => {
    set((s) => ({ game: unequipSlot(s.game, slot) }));
  },

  salvage: (itemId) => {
    set((s) => ({ game: salvageItem(s.game, itemId) }));
  },

  buyTalent: (talentId) => {
    set((s) => ({ game: upgradeTalent(s.game, talentId) }));
  },

  reincarnate: () => {
    set((s) => {
      const next = reincarnateRun(s.game);
      void persistState(next);
      return { game: next, activeTab: 'battle' };
    });
  },

  toggleAutoSkills: () => {
    set((s) => ({ game: { ...s.game, autoSkills: !s.game.autoSkills } }));
  },

  toggleAutoBlock: () => {
    set((s) => ({ game: { ...s.game, autoBlock: !s.game.autoBlock } }));
  },

  toggleAutoEquip: () => {
    set((s) => ({ game: { ...s.game, autoEquipEnabled: !s.game.autoEquipEnabled } }));
  },

  setAutoEquipPriority: (priority) => {
    set((s) => ({ game: { ...s.game, autoEquipPriority: priority } }));
  },

  oneClickEquip: () => {
    set((s) => {
      const next = autoEquipBestFromInventory(s.game);
      void persistState(next);
      return { game: next };
    });
  },

  setAutoEventChoice: (choice) => {
    set((s) => {
      const next = { ...s.game, autoEventChoice: choice };
      void persistState(next);
      return { game: next };
    });
  },

  setAutoFlaskMode: (mode) => {
    set((s) => {
      const next = { ...s.game, autoFlaskMode: mode };
      void persistState(next);
      return { game: next };
    });
  },

  jumpToBoss: () => {
    set((s) => ({ game: jumpToStageBoss(s.game, Math.random) }));
  },

  buyFlask: () => {
    set((s) => ({ game: buyFlaskFromMerchant(s.game) }));
  },

  closeMerchant: () => {
    set((s) => ({ game: leaveMerchant(s.game) }));
  },

  toggleLock: (itemId) => {
    set((s) => ({ game: toggleLockItem(s.game, itemId) }));
  },

  registerCodex: (itemId) => {
    set((s) => ({ game: registerToCodex(s.game, itemId) }));
  },

  togglePowerSave: () => {
    set((s) => ({ game: { ...s.game, powerSaveMode: !s.game.powerSaveMode } }));
  },

  setAutoSalvage: (rarity) => {
    set((s) => ({ game: { ...s.game, autoSalvageMaxRarity: rarity } }));
  },

  dismissOfflineBanner: () => {
    set((s) => ({ game: { ...s.game, lastOfflineGain: null } }));
  },

  resetAll: async () => {
    await clearSavedState();
    set({ game: createInitialState(), activeTab: 'battle' });
  },
}));
