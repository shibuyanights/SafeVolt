/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Debug access (`window.safevolt`). On unless "false"; switch off for the pilot (M7). */
  readonly VITE_ENABLE_DEBUG?: string;
}

declare module 'virtual:safevolt-content' {
  import type { ContentBundle } from '@safevolt/schema';
  /** The content bundle plus URLs of the images it refers to (content-plugin.ts). */
  const bundle: ContentBundle & { readonly imageUrls: Readonly<Record<string, string>> };
  export default bundle;
}
