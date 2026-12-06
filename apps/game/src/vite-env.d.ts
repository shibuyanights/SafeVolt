/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Debug access (`window.safevolt`). On unless "false"; switch off for the pilot (M7). */
  readonly VITE_ENABLE_DEBUG?: string;
}

declare module '*.yaml' {
  const value: unknown;
  export default value;
}
