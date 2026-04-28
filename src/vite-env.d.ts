/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ONR_TOKEN: string
  readonly VITE_ONR_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
