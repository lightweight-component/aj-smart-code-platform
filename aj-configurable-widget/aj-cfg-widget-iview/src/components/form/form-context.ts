import type { InjectionKey } from "vue";
export const closeFormKey: InjectionKey<() => void> = Symbol("closeForm");
