export const DEFAULT_PORT = 4455

type Check<T> = { ok: true; value: T } | { ok: false; message: string }

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
const LOCAL_NAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+local$/i

function isPrivateIPv4([a, b]: number[]): boolean {
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}

/** Accepts only a private IPv4 address or a .local name, as the laptop is on the same Wi-Fi. */
export function validateHost(input: string): Check<string> {
  const host = input.trim()

  if (!host) {
    return { ok: false, message: "Enter the OBS laptop's IP address." }
  }
  if (/^[a-z]+:\/\//i.test(host) || host.includes('/')) {
    return { ok: false, message: 'Enter only the address, without ws:// or http://. For example 192.168.1.20.' }
  }
  if (host.includes(':')) {
    return { ok: false, message: 'Put the port in the Port field. Enter only the address here, for example 192.168.1.20.' }
  }

  const match = IPV4.exec(host)
  if (match) {
    const parts = match.slice(1).map(Number)
    if (parts.some((part) => part > 255)) {
      return { ok: false, message: `${host} isn't a valid IP address. Each number must be between 0 and 255.` }
    }
    if (!isPrivateIPv4(parts)) {
      return {
        ok: false,
        message: `${host} isn't a local Wi-Fi address. The laptop's IP usually starts with 192.168., 10. or 172.16–31.`,
      }
    }
    // Rebuild from numbers so "192.168.001.020" can't be read as octal by the URL parser.
    return { ok: true, value: parts.join('.') }
  }

  if (LOCAL_NAME.test(host)) {
    return { ok: true, value: host.toLowerCase() }
  }

  return { ok: false, message: 'Enter a local IP like 192.168.1.20, or a name ending in .local.' }
}

export function validatePort(input: string): Check<number> {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, message: `Enter the port. OBS uses ${DEFAULT_PORT} unless someone changed it.` }
  }
  const port = Number(trimmed)
  if (!/^\d+$/.test(trimmed) || port < 1 || port > 65535) {
    return { ok: false, message: 'The port must be a number between 1 and 65535.' }
  }
  return { ok: true, value: port }
}

export function buildObsUrl(host: string, port: number): string {
  return `ws://${host}:${port}`
}
