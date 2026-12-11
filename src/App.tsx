import { ConnectedScreen } from './components/ConnectedScreen'
import { ConnectScreen } from './components/ConnectScreen'
import { useAutoConnect } from './hooks/useAutoConnect'
import { useObsConnection } from './hooks/useObsConnection'

export default function App() {
  const { state } = useObsConnection()
  useAutoConnect()

  // overflow-x-clip, not overflow-x-hidden: hidden would make this a scroll container and break every sticky bar.
  return (
    <div className="relative isolate min-h-dvh overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[28rem] bg-[radial-gradient(60%_100%_at_20%_0%,oklch(0.82_0.12_192/0.12),transparent_70%)]"
      />
      <main className="px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] sm:px-8 lg:pt-14">
        {state.status === 'connected' || state.status === 'reconnecting' ? <ConnectedScreen /> : <ConnectScreen />}
      </main>
    </div>
  )
}
