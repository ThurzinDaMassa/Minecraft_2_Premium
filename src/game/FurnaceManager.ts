import { getActiveSession } from "./save/WorldSaveSystem";

let timer: ReturnType<typeof setInterval> | null = null;

export function startFurnaceTick() {
  if (timer) return () => {};
  // Background tick is a placeholder — UI does the live progression for now.
  // Persistence is handled by FurnaceUI on close via getActiveSession().
  timer = setInterval(() => {
    void getActiveSession();
  }, 4000);
  return () => {
    if (timer) clearInterval(timer);
    timer = null;
  };
}
