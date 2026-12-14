# OBS Remote: Sunday morning guide

OBS Remote lets you control OBS on the media laptop from your phone: switch scenes, mute microphones, and start or stop the stream and the recording. The phone talks to the laptop over the church Wi-Fi. Your phone and the laptop **must be on the same Wi-Fi**.

**App address:** `https://YOUR-APP.vercel.app` ← *replace with the real address*

**Phone:** Android with Chrome. iPhones are not supported yet.

---

## 1. On the laptop (before the service)

1. Open **OBS**.
2. Go to **Tools → WebSocket Server Settings**.
3. Make sure **Enable WebSocket server** is ticked.
4. Click **Apply** in the below left corner of the dialog, to apply your change.
5. Click **Show Connect Info**. Leave this window open: you need the **Server IP** and **Server Password** in the next step.

## 2. On your phone

1. Connect the phone to the **church Wi-Fi**, the same one as the laptop. Mobile data will not work.
2. Open the app in **Chrome**.
   - **First time only:** open the app address, then tap Chrome's **⋮** menu → **Add to Home screen** (or **Install app**). From then on, open it from the **OBS Remote** icon on your home screen. It opens even if the church internet is down, as long as the Wi-Fi is on.
3. Type the laptop's **IP address** (for example `192.168.1.20`) and the **password**. Leave the port as **4455**.
4. Tick **Remember password on this phone** if this is your own phone. Next time the app connects by itself.
5. Tap **Connect**. If Chrome asks to **access devices on your local network**, tap **Allow**.

At the top you should see **● Connected**. The screen stays on while the app is connected.

## 3. During the service

| To… | Do this |
|---|---|
| **Change scene** | **Studio Mode** (laptop shows two pictures): tap a scene to put it in **Preview** (green), check the picture, then tap **Transition to live**. **Without Studio Mode:** tapping a scene puts it **live** (red) straight away. |
| **Show or hide a source** (lyrics, lower third, logo…) | Tap the **layers** icon on the scene, then the switch beside the source. If the scene is live, the app asks first. |
| **Mute a microphone** | Open **Audio** and tap the microphone. Red means **muted**. |
| **Start or stop the stream / recording** | Open **Stream & record**, tap the button, then confirm. A red **LIVE** or **REC** badge shows at the top while it runs. |
| **Hide the pictures** | Tap **Hide** on a picture. Do this if the laptop or Wi-Fi feels slow. |

**Red = live** (what everyone sees). **Green = preview** (only you see it).

## 4. If something goes wrong

| You see | What to do |
|---|---|
| **Reconnecting to OBS** (yellow bar at the bottom) | Wait. The app keeps trying by itself. Check that the phone is on the church Wi-Fi and that OBS is still open. Tap **Try now** to retry straight away. |
| **This phone was disconnected from the laptop** | Someone clicked **Kick** for this phone in OBS (**Tools → WebSocket Server Settings**). If it was a mistake, tap **Connect**. To keep a phone out, change the OBS password as well. |
| **Can't reach the OBS laptop** | Check that the phone and the laptop are on the **same Wi-Fi** and OBS is open. The laptop's IP may have changed: check **Show Connect Info** again (step 1). |
| **Wrong password** or **OBS needs a password** | Type the password exactly as shown in **Show Connect Info**. |
| **Chrome is blocking access to the local network** | Tap the icon left of the address bar → **Permissions** → allow **Local network access**, then reload. |
| **Transition stopped halfway** | The slider on the laptop was left in the middle, so Live shows two scenes mixed. Tap **Finish** to go fully to the new scene, or **Undo** to go back, then confirm. Or drag the slider on the laptop all the way to one end. |
| **OBS couldn't start the stream** | Look at the laptop: OBS shows the reason. Usually it is the stream key or the internet. |
| **The phone would not keep the screen on** | Turn off battery saver, or set the screen timeout to 10 minutes or more. |
| Anything else | Use the laptop directly. OBS Remote is only a remote control; the stream runs on the laptop. |

## 5. After the service

1. Stop the **stream** and the **recording** (confirm both).
2. Tap **Disconnect** at the bottom of the app, then confirm.

---

<sub>For developers: Vite + React + TypeScript, deployed as a static site on Vercel. Run `npm install`, then `npm run dev` to develop or `npm run build` to build. Project rules are in `CLAUDE.md`</sub>
