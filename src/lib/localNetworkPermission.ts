export type LocalNetworkPermission = PermissionState | 'unsupported'

// Chrome has shipped this permission under more than one name; older or other browsers have neither.
const PERMISSION_NAMES = ['local-network-access', 'local-network']

export async function queryLocalNetworkPermission(): Promise<LocalNetworkPermission> {
  if (!navigator.permissions?.query) return 'unsupported'

  for (const name of PERMISSION_NAMES) {
    try {
      // The DOM typings don't list these names yet; unsupported names throw and we try the next one.
      const status = await navigator.permissions.query({ name: name as PermissionName })
      return status.state
    } catch {
      // Not supported under this name.
    }
  }
  return 'unsupported'
}
