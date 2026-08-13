import { get, set, del, keys, createStore } from "idb-keyval";

const store = createStore("mc2-worlds", "kv");

export const kv = {
  get: <T>(k: string) => get<T>(k, store),
  set: (k: string, v: unknown) => set(k, v, store),
  del: (k: string) => del(k, store),
  keys: () => keys(store) as Promise<string[]>,
};
