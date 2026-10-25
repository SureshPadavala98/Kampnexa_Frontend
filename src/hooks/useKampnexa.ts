import { useSyncExternalStore } from "react";
import { subscribe, getState, getServerState, type KampnexaState } from "@/services/store";

/** Reactive access to the local Kampnexa demo state. */
export function useKampnexa(): KampnexaState {
  return useSyncExternalStore(subscribe, getState, getServerState);
}
