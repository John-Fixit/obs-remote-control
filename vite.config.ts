import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Writes sw.js with the exact list of built files, so the installed app can open with no internet.
 * The version is a hash of that list: any change to the app gives a new cache and the old one is removed.
 */
function serviceWorker(): Plugin {
  const publicFiles = ['/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png']
  return {
    name: 'obs-remote-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.values(bundle).map((file) => `/${file.fileName}`)
      const precache = [...new Set(['/index.html', ...built, ...publicFiles])].sort()
      const template = readFileSync(new URL('./pwa/service-worker.js', import.meta.url), 'utf8')
      const version = createHash('sha256')
        .update(template)
        .update(Object.values(bundle).map((file) => (file.type === 'chunk' ? file.code : String(file.source))).join(''))
        .digest('hex')
        .slice(0, 12)
      const source = template
        .replace('const PRECACHE = __PRECACHE__', `const PRECACHE = ${JSON.stringify(precache)}`)
        .replace('const CACHE_NAME = `obs-remote-${__VERSION__}`', `const CACHE_NAME = 'obs-remote-${version}'`)
      if (source.includes('__PRECACHE__ =') || source.includes('${__VERSION__}')) this.error('service-worker.js placeholders were not replaced')
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
})
