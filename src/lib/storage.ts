import { DEFAULT_PORT } from './address'

const STORAGE_KEY = 'obs-remote.connection'

export interface SavedConnection {
  host: string
  port: string
  password: string
  rememberPassword: boolean
  /** Connect by itself when the page opens: the last connection succeeded with details saved here. */
  autoConnect: boolean
}

const EMPTY: SavedConnection = {
  host: '',
  port: String(DEFAULT_PORT),
  password: '',
  rememberPassword: false,
  autoConnect: false,
}

export function loadSavedConnection(): SavedConnection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return EMPTY
    const saved = data as Partial<Record<keyof SavedConnection, unknown>>
    const rememberPassword = saved.rememberPassword === true
    return {
      host: typeof saved.host === 'string' ? saved.host : EMPTY.host,
      port: typeof saved.port === 'string' ? saved.port : EMPTY.port,
      password: rememberPassword && typeof saved.password === 'string' ? saved.password : '',
      rememberPassword,
      autoConnect: saved.autoConnect === true,
    }
  } catch {
    return EMPTY
  }
}

/** Always keeps the address; keeps the password only when the user opted in. */
export function saveConnection(connection: SavedConnection): void {
  const toStore: SavedConnection = {
    ...connection,
    password: connection.rememberPassword ? connection.password : '',
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore))
  } catch {
    // Storage can be unavailable (private browsing, quota). The app still works without it.
  }
}

export function forgetSavedPassword(): void {
  saveConnection({ ...loadSavedConnection(), password: '', rememberPassword: false, autoConnect: false })
}

export function setAutoConnect(autoConnect: boolean): void {
  saveConnection({ ...loadSavedConnection(), autoConnect })
}

const THUMBNAILS_KEY = 'obs-remote.thumbnails'

export type ThumbnailKind = 'preview' | 'program'
export type ThumbnailSettings = Record<ThumbnailKind, boolean>

/** Both thumbnails are on unless switched off on this phone. */
export function loadThumbnailSettings(): ThumbnailSettings {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(THUMBNAILS_KEY) ?? '{}')
    const saved = typeof data === 'object' && data !== null ? (data as Partial<Record<ThumbnailKind, unknown>>) : {}
    return { preview: saved.preview !== false, program: saved.program !== false }
  } catch {
    return { preview: true, program: true }
  }
}

export function saveThumbnailSettings(settings: ThumbnailSettings): void {
  try {
    localStorage.setItem(THUMBNAILS_KEY, JSON.stringify(settings))
  } catch {
    // Storage can be unavailable. The choice then lasts until the page closes.
  }
}

const SCENE_LAYOUT_KEY = 'obs-remote.scene-layout'

export type SceneLayout = 'grid' | 'compact' | 'list'

/** Grid unless this phone chose another layout. */
export function loadSceneLayout(): SceneLayout {
  try {
    const saved = localStorage.getItem(SCENE_LAYOUT_KEY)
    return saved === 'compact' || saved === 'list' ? saved : 'grid'
  } catch {
    return 'grid'
  }
}

export function saveSceneLayout(layout: SceneLayout): void {
  try {
    localStorage.setItem(SCENE_LAYOUT_KEY, layout)
  } catch {
    // Storage can be unavailable. The choice then lasts until the page closes.
  }
}
