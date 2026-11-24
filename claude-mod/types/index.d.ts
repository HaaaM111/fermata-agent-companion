export type FermataState = 'idle' | 'thinking' | 'tool' | 'generation' | 'creation'

declare module 'claude-code' {
  interface PluginState {
    'fermata-companion': { state: Shaped<FermataState> }
  }
}
