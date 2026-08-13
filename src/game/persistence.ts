import { useGame } from "./store";
import { HOTBAR_SIZE } from "./store";
import { getActiveSession, type SavedPlayer } from "./save/WorldSaveSystem";

let saveTimer: ReturnType<typeof setTimeout> | null = null;

export async function loadPlayerForWorld() {
  const sess = getActiveSession();
  if (!sess) return;
  const data = await sess.loadPlayer();
  if (!data) return;
  const patch: Partial<ReturnType<typeof useGame.getState>> = {};
  if (Array.isArray(data.inventory)) patch.inventory = data.inventory as never;
  if (Array.isArray(data.hotbar))
    patch.hotbar = (data.hotbar as number[]).slice(0, HOTBAR_SIZE) as never;
  if (Array.isArray(data.hotbarCounts)) {
    const arr = (data.hotbarCounts as number[]).slice(0, HOTBAR_SIZE);
    while (arr.length < HOTBAR_SIZE) arr.push(0);
    patch.hotbarCounts = arr as never;
  }
  if (data.armor) patch.armor = data.armor as never;
  if (typeof data.health === "number") patch.health = data.health;
  if (typeof data.hunger === "number") patch.hunger = data.hunger;
  useGame.setState(patch as never);
}

export function startInventoryAutosave() {
  const flush = () => {
    const sess = getActiveSession();
    if (!sess) return;
    const s = useGame.getState();
    const data: SavedPlayer = {
      pos: s.playerPos,
      yaw: 0,
      pitch: 0,
      inventory: s.inventory as never,
      hotbar: s.hotbar as never,
      hotbarCounts: s.hotbarCounts as never,
      armor: s.armor as never,
      health: s.health,
      hunger: s.hunger,
    };
    sess.savePlayer(data);
  };
  const unsub = useGame.subscribe((state, prev) => {
    if (
      state.inventory === prev.inventory &&
      state.hotbar === prev.hotbar &&
      state.hotbarCounts === prev.hotbarCounts &&
      state.armor === prev.armor &&
      state.health === prev.health &&
      state.hunger === prev.hunger &&
      state.playerPos === prev.playerPos
    )
      return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 600);
  });
  const onUnload = () => {
    flush();
  };
  window.addEventListener("beforeunload", onUnload);
  return () => {
    unsub();
    if (saveTimer) clearTimeout(saveTimer);
    flush();
    window.removeEventListener("beforeunload", onUnload);
  };
}
