# iOS Performance & Thermal Investigation — 2026-11-29

## Executive Summary

The investigation uncovered **two critical root causes** and **five compounding high/medium issues** in the codebase and installed dependencies that directly explain why the standalone native iOS build overheats significantly more than Expo Go:

1. **Custom Native iOS Module `@softsurgery/mobile-monitor` (`MobileMonitorModule.swift`) — Present ONLY in standalone iOS builds (`null` in Expo Go) and enabled by default (`monitorEnabled: true`):**
   - Attaches an uncapped `CADisplayLink` to `.main` RunLoop (`.common` mode) with no `preferredFrameRateRange`, locking ProMotion iPhones at **120Hz continuously** even when the UI is completely static.
   - Contains a **confirmed Mach port kernel leak** in `readAppCpuUsage()`: calls `task_threads()` every second and frees the array with `vm_deallocate`, **never calling `mach_port_deallocate`** on each thread port (~25–40 Mach send rights leaked per second).
   - Retains an `MTLDevice` (`MTLCreateSystemDefaultDevice()`) and renders a translucent shadowed floating overlay (`bg-popover/95` + `shadow-lg`) that re-renders every second.
   - Activates automatically in `__DEV__` (e.g., `expo run:ios` / dev-client builds) **and** in Release builds whenever signed in as an **Admin** user.

2. **Confirmed NativeWind / `react-native-css-interop@0.2.7` Infinite Animation Leak on Unmount (Issue #1875):**
   - Verified directly in `node_modules/react-native-css-interop/dist/runtime/native/native-interop.js`: Tailwind `animate-pulse` (used by every `<Skeleton />`) and `animate-spin` (used across 9 screens) create Reanimated `makeMutable` shared values driven by `withRepeat(withSequence(...), -1)` **and never call `cancelAnimation()` when the component unmounts**.
   - Every skeleton or spinner that mounts and unmounts permanently adds another ghost 60/120Hz worklet callback to Reanimated's `AnimationFrameQueue.mm` (`FrameRateRange::BEST = 60..120Hz`), preventing the worklet `CADisplayLink` from ever pausing again for the entire app session.

3. **Compounding iOS thermal drains:**
   - Uncancelled 5-loop infinite Reanimated worklets + clipped `shadowRadius: 36` on `GlowingOrb` (shown immediately on the Explore tab when no session is active).
   - Unauthenticated `socket.io-client` infinite reconnect loop from `useChatPendingSync()` mounted in `MainLayout` before sign-in.
   - Continuous CoreLocation GPS (`Location.watchPositionAsync` with 5m distance filter) + geolocation socket running even when the user has **no active map session**.
   - TanStack Query `focusManager` not wired to `AppState` (so 15s `active-sessions` and 30s `checkHealth` polling never pause on backgrounding) plus full-cache `JSON.stringify` + `AsyncStorage` persistence triggered on every 15s poll.
   - `useScreenOrientation()` registering duplicate native `ScreenOrientation` + `Dimensions` listeners across 84 call sites.
   - Per-marker independent `Animated.loop` drivers on iOS Apple Maps (`UserMarker`), real-time GPU `<BlurView>` stacked over an already-blurred static image behind animated `<RadarRing>` (`MapLockedOverlay`), eager `AVPlayer`/`AVAudioSession` setup at root (`VideoThumbnailGeneratorHost`), and remaining translucent iOS shadow views in `mobile-ui`.

> **Environment limitation:** This workspace runs on Linux without macOS/Xcode/iOS hardware, so all code-level and dependency-level root causes are verified by direct source inspection, typechecks, and unit tests, while real-device thermal/CPU deltas must be confirmed via Xcode Instruments on a physical iPhone (see [Diagnostic Commands](#diagnostic-commands) and [Confidence Assessment](#confidence-assessment)).

---

## Confirmed Issues

### 1. Native iOS `MobileMonitorModule` — Uncapped 120Hz `CADisplayLink`, Kernel Mach Port Leak, and Always-On Default

- **Files:**
  - `packages/softsurgery-abstractions/mobile-monitor/ios/MobileMonitorModule.swift:74-202`
  - `packages/softsurgery-abstractions/hooks/src/stores/usePreferencePersistStore.ts:19-23`
  - `apps/mobile/components/monitor/AppMonitorOverlay.tsx:15-52`
  - `packages/softsurgery-abstractions/mobile-monitor/src/components/MonitorPill.tsx:71-74`
  - `packages/softsurgery-abstractions/mobile-monitor/src/components/MonitorCard.tsx:119-122`
- **Relevant original code:**

  ```swift
  // MobileMonitorModule.swift (before fix)
  let link = CADisplayLink(target: proxy, selector: #selector(DisplayLinkProxy.onTick(_:)))
  link.add(to: .main, forMode: .common)
  // ...
  let kr = task_threads(mach_task_self_, &threadList, &threadCount)
  defer {
    let size = vm_size_t(Int(threadCount) * MemoryLayout<thread_t>.stride)
    vm_deallocate(mach_task_self_, vm_address_t(bitPattern: threads), size)
  }
  ```

- **Why it causes overheating (specifically in standalone iOS vs Expo Go):**
  - `@softsurgery/mobile-monitor` is the **only custom native iOS module** in the repository (`MobileMonitor.podspec`, `expo-module.config.json`). In **Expo Go**, `requireOptionalNativeModule("MobileMonitor")` returns `null`. In **standalone iOS builds**, `MobileMonitorModule.swift` compiles into the binary and runs whenever `monitorEnabled` (defaulted to `true`!) is on in `__DEV__` or for Admin accounts in Release builds.
  - An active `CADisplayLink` with no `preferredFrameRateRange` prevents iOS ProMotion displays from dropping to 10–24Hz when idle, forcing 60–120Hz main-thread wakeups and `NSLock` contention continuously.
  - Omitting `mach_port_deallocate(mach_task_self_, threads[index])` after `task_threads()` leaks one Mach send right per thread every second (~30/sec = ~1,800/min).
  - `bg-popover/95` combined with `shadow-lg`/`shadow-xl` triggers CoreAnimation offscreen shadow-mask rendering every second.
- **Severity:** Critical | **Status:** Confirmed (code + Apple/Mach specification)

### 2. `react-native-css-interop@0.2.7` Unmount Leak of Infinite Reanimated Animations (`animate-pulse` / `animate-spin`)

- **Files:**
  - `node_modules/react-native-css-interop/dist/runtime/native/native-interop.js` (lines 161–168, 336–344)
  - `packages/softsurgery-abstractions/mobile-ui/src/skeleton.tsx:4-16`
  - 9 components using `animate-spin` (e.g., `apps/mobile/components/settings/privacy-security/devices/UserDevicesPortal.tsx:164`, `apps/mobile/components/settings/support/feedback/SendFeedbackPortal.tsx:142`)
- **Relevant original code:**

  ```js
  // react-native-css-interop@0.2.7 native-interop.js (before patch)
  sharedValue = makeMutable(initialValue);
  state.sharedValues.set(animationKey, sharedValue);
  sharedValue.value = withRepeat(withSequence(...sequence), -1);

  // On unmount:
  useEffect(() => {
    return () => {
      for (const state of states) {
        cleanupEffect(state.declarationTracking.effect);
        cleanupEffect(state.styleTracking.effect);
        // BUG: state.sharedValues are NEVER cancelled!
      }
    };
  }, []);
  ```

- **Why it causes overheating:**
  - Matches confirmed upstream bug **NativeWind / `react-native-css-interop` Issue #1875** for exact version `0.2.7`.
  - Every `<Skeleton />` (dozens mounted/unmounted during profile, bookmark, request, avatar, and video loading) permanently leaks an infinite `withRepeat(..., -1)` Reanimated worklet on the iOS UI thread.
  - Verified in `node_modules/react-native-worklets/apple/worklets/apple/AnimationFrameQueue.mm`: as long as even one worklet callback remains active, `AnimationFrameQueue` runs a ProMotion `CADisplayLink` at `FrameRateRange::BEST` (60–120Hz) and never pauses. As users navigate the app, leaked animations accumulate and heat the SoC continuously.
- **Severity:** Critical | **Status:** Confirmed (direct inspection of installed `node_modules`)

### 3. `GlowingOrb` — Missing Unmount Cleanup for 5 Simultaneous `withRepeat` Worklets + Clipped `shadowRadius: 36`

- **File:** `packages/softsurgery-abstractions/mobile-components/src/animation-based/GlowingOrb.tsx:49-215` (rendered on the landing Explore tab via `apps/mobile/components/session/SessionStarter.tsx:99-114`)
- **Why it causes overheating:**
  - `useEffect` started 5 infinite `withRepeat(..., -1)` animations (`gradientRotation`, `edgeRotation`, `orbScale`, `glowScale`, `glowOpacity`) rotating a `size * 1.7` `LinearGradient` and `<Svg>` gradients, with **no `return () => { cancelAnimation(...) }` cleanup on unmount**.
  - Set `shadowOpacity: 1, shadowRadius: 36` on an animated `overflow: "hidden"` container (iOS clips shadows when `clipsToBounds = true`, yet still pays CoreAnimation shadow overhead while scaling every frame).
- **Severity:** High | **Status:** Confirmed

### 4. Unauthenticated Infinite WebSocket Reconnect Loop & Idle CoreLocation GPS Tracking

- **Files:**
  - `packages/api-client/src/hooks/chat/useChatPendingSync.ts:25-32`
  - `apps/mobile/app/main/_layout.tsx:50-75`
  - `apps/mobile/components/explore/ExplorePortal.tsx:60-64`
  - `packages/api-client/src/hooks/geolocation/useLiveGeolocation.tsx:141-191`
- **Why it causes overheating:**
  - `MainLayout` called `useChatPendingSync()` unconditionally before authentication, opening a Socket.IO `/chat` connection with an empty token and `reconnectionAttempts: Infinity` — looping WebSocket handshakes every 2–10s while on onboarding/auth screens.
  - `MainLayout` and `ExplorePortal` started `Location.watchPositionAsync({ accuracy: Balanced, distanceInterval: 5 })` (`CLLocationManager.startUpdatingLocation()`) and a 30s geolocation heartbeat **even when the user had no active map session** (while neither Explore nor Map renders nearby users without an active session). Active GPS + cellular/Wi-Fi radio is one of the largest thermal contributors on iOS.
- **Severity:** High | **Status:** Confirmed

### 5. TanStack Query Background Polling & Full-Cache `AsyncStorage` Serialization Every 15s

- **Files:**
  - `apps/mobile/app/_layout.tsx:72-85`
  - `apps/mobile/lib/queryClient.ts:6-54`
  - `packages/api-client/src/hooks/content/sessions/useActiveSessions.ts:11-25`
  - `packages/api-client/src/hooks/content/useCheckHealth.ts:9-28`
- **Why it causes overheating:**
  - `focusManager` was never connected to `AppState`, so React Query did not know when the app moved out of the foreground, allowing `refetchInterval` timers (`15_000ms` and `30_000ms`) to keep firing.
  - `PersistQueryClientProvider` had no `shouldDehydrateQuery` filter, causing every 15s `active-sessions` and 30s `checkHealth` response to serialize the entire query cache (`JSON.stringify`, up to 1.5MB) and write it to `AsyncStorage`.
- **Severity:** High | **Status:** Confirmed

### 6. Duplicated Native Orientation Listeners Across 84 Call Sites (`useScreenOrientation`)

- **File:** `packages/softsurgery-abstractions/mobile-hooks/src/useScreenOrientation.ts:65-173`
- **Why it causes overheating / CPU spikes:**
  - Every component instance invoking `useScreenOrientation()` (including every `UserCard` in `ShuffleCardList`, `TabLayout`, `MapRenderer`, `BaseProfile`, chat bubbles, etc.) independently registered both `ScreenOrientation.addOrientationChangeListener` and `Dimensions.addEventListener("change")` and executed 2 native async bridge calls on mount.
- **Severity:** Medium–High | **Status:** Confirmed

### 7. iOS-Only Map Marker Animation Multiplication, Stacked Real-Time `BlurView`, Eager `AVPlayer`, and Translucent Shadow Views

- **Files:**
  - `apps/mobile/components/map/UserMarker.tsx:48-67` & `apps/mobile/components/map/MapRenderer.tsx:295-320`: On iOS only, every online `<UserMarker>` spawned its own independent `Animated.loop` inside `MKAnnotationView` subviews over Metal MapKit.
  - `apps/mobile/components/map/MaplLockedOverlay.tsx:68-80`: Stacked a full-screen live GPU `<BlurView>` (`UIVisualEffectView`) over a static `<Image blurRadius={5} />` behind 3 continuously animating `<RadarRing>` views.
  - `packages/softsurgery-abstractions/mobile-components/src/media/VideoThumbnailGeneratorHost.tsx:10-30`: Mounted at root `_layout.tsx`, eagerly instantiating `expo-video`'s `AVPlayer` and calling `VideoManager.shared.setAppropriateAudioSessionOrWarn()` (`AVAudioSession`) on every app launch even when no videos are viewed.
  - `packages/softsurgery-abstractions/mobile-ui/src/input.tsx:22`, `packages/softsurgery-abstractions/mobile-ui/src/textarea.tsx:14`, `packages/softsurgery-abstractions/mobile-ui/src/checkbox.tsx:24`: Translucent/transparent backgrounds (`bg-transparent`, `dark:bg-input/30`) paired with `shadow-sm shadow-black/5`, forcing iOS CoreAnimation offscreen shadow-mask passes.
- **Severity:** Medium–High | **Status:** Confirmed

---

## Potential Issues (Require Real-Device Profiling)

1. **`experiments.reactCompiler: true` with `react-native-reanimated@4.7.1`** (`apps/mobile/app.config.js:171-174`):
   - Known Reanimated + React Compiler interactions can occasionally mis-memoize worklets or re-trigger effects when mutating `.value`. **Not disabled proactively** (per investigation rules); profile with Instruments first, and if a specific animated component shows abnormal JS/UI worklet re-execution, test adding `'use no memo'` selectively or toggling `reactCompiler` in isolation.
2. **Active `UserCard` Infinite Pulse Animation** (`apps/mobile/components/explore/UserCard.tsx:141-167`):
   - Properly gated by `isActive={isScreenActive && isActive}` and cleans up with `cancelAnimation`, so it is not a leak — however, while sitting idle on an active Explore card, `withRepeat(..., -1)` keeps Reanimated's `AnimationFrameQueue` running at 60–120Hz continuously. Worth checking in Core Animation / Energy Log if thermal load persists while idle on Explore cards.
3. **Full-App Translucent Overdraw (`backgroundColor: "transparent"` + root `<Image>` background)** (`apps/mobile/app/_layout.tsx:89-111`, `apps/mobile/app/main/(tabs)/_layout.tsx:91-93`):
   - Every Stack screen and the tab bar (`hslToHex(palette.card, 0.4)`) alpha-blends over the root `704×1531` background image (`app-bg.png` / `app-bg-light.png`). This increases GPU fragment blending during scrolling and animations; verify GPU utilization in Xcode Metal / Core Animation instruments before altering visual design.
4. **Remote Push Notifications / `UIBackgroundModes: ["remote-notification"]`** (`apps/mobile/app.config.js:47-52`, `packages/api-client/src/hooks/content/notification/useNotifications.ts:71-110`):
   - Skipped in Expo Go via `isExpoGo()`, active in standalone builds. Unlikely to cause foreground overheating unless the backend sends silent push bursts; check iOS Console logs if device heats while backgrounded.
5. **Reanimated v4 / Worklets `AnimationFrameQueue.mm` Idle Frame Scheduling:**
   - Verified in installed `node_modules/react-native-worklets/apple/worklets/apple/AnimationFrameQueue.mm` (line 98) and `REANodesManager.mm` (line 116): both pause `CADisplayLink` when queues drain (`[displayLink_ setPaused:TRUE]`), meaning this version (`4.7.1` / `0.13.0`) already includes on-demand pausing — **provided no infinite animation is running or leaked**.

---

## Dependency Audit

| Package                                             | Installed Version              | Thermal / iOS Risk Assessment       | Evidence                                                                                                                                                                            |
| --------------------------------------------------- | ------------------------------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@softsurgery/mobile-monitor`                       | `workspace:*`                  | **Critical (Standalone-only)**      | Only custom Swift Expo module; uncapped `CADisplayLink`, `task_threads` Mach port leak, `MTLDevice`, enabled by default.                                                            |
| `react-native-css-interop` / `nativewind`           | `0.2.7` / `4.2.7`              | **Critical**                        | Verified unmount leak of infinite `makeMutable`/`withRepeat` animations (`animate-pulse`, `animate-spin`), matching Issue #1875.                                                    |
| `react-native-reanimated` / `react-native-worklets` | `4.7.1` / `0.13.0`             | **High (when driven continuously)** | `AnimationFrameQueue.mm` uses `CAFrameRateRange(60, 120, 120)` on ProMotion whenever any `withRepeat` worklet is active/leaked.                                                     |
| `expo-location`                                     | `58.0.23`                      | **High (usage-driven)**             | `LocationsStreamer.swift` calls `CLLocationManager.startUpdatingLocation()` whenever `watchPositionAsync` is active; previously ran even without an active session.                 |
| `react-native-maps` / `react-native-map-clustering` | `1.29.11` / `^4.0.0`           | **Medium–High (usage-driven)**      | Uses Apple Maps (`MKMapView`, Metal) on iOS. `tracksViewChanges={false}` is already set, but each online `UserMarker` ran an independent `Animated.loop` inside `MKAnnotationView`. |
| `expo-blur`                                         | `58.0.6`                       | **Medium**                          | Real-time `UIVisualEffectView` backdrop blur on iOS GPU when layered beneath animated views (`MapLockedOverlay`).                                                                   |
| `expo-video`                                        | `58.0.14`                      | **Medium (lifecycle)**              | Eager root `useVideoPlayer(null)` initialized `AVPlayer` + `AVAudioSession` on every launch.                                                                                        |
| `expo-audio`                                        | `58.0.12`                      | **Low**                             | Only instantiated inside `useConversationFeatures` when an active conversation screen is open.                                                                                      |
| `lottie-react-native`                               | `^7.5.0`                       | **Low**                             | `Loader.tsx` conditionally unmounts `<LottieView>` when `isPending` is false (and `ExplorePortal`/`MapPortal` pass `isScreenActive`).                                               |
| `expo` / `react-native` / `react`                   | `58.1.0` / `0.88.1` / `19.3.0` | **Baseline**                        | New Architecture (`newArchEnabled: true`) and Hermes are standard; no evidence implicating Hermes or New Arch themselves.                                                           |

---

## Expo Go vs iOS Build

Key concrete differences in **this project** between Expo Go and a standalone native iOS build:

1. **Custom Native Module `@softsurgery/mobile-monitor` (`MobileMonitorModule.swift`):**
   - **Expo Go:** Not compiled into Expo Go — `getNativeMonitorModule()` returns `null`.
   - **Standalone iOS build:** Compiled & autolinked — executes Swift `CADisplayLink` (120Hz ProMotion), `MTLCreateSystemDefaultDevice()`, and leaking `task_threads()` every 1s whenever `AppMonitorOverlay` is visible (dev builds or Admin accounts in preview/prod).
2. **Native Runtime Binaries (`react-native-reanimated@4.7.1`, `react-native-worklets@0.13.0`, `react-native-maps@1.29.11`, `expo-location@58.0.23`):**
   - **Standalone iOS build** compiles the exact pinned native binaries from `node_modules` (including `AnimationFrameQueue.mm` with `IOS_DYNAMIC_FRAMERATE_ENABLED` ProMotion 120Hz `CADisplayLink`, `expo-dev-launcher.patch`, and `react-native-actions-sheet.patch`), whereas Expo Go uses its prebuilt container binary.
3. **Push Notification Registration & `UIBackgroundModes`:**
   - **Expo Go:** `isExpoGo()` short-circuits `getExpoPushToken()` and `addPushTokenListener()`.
   - **Standalone iOS build:** Registers APNs/Expo push tokens and enables `remote-notification` background mode.
4. **Build Configuration (`__DEV__` & App Version Check):**
   - In `eas.json`: `development` profile sets `developmentClient: true` (`__DEV__ === true`, `AppMonitorOverlay` always visible if `monitorEnabled === true`); `preview`/`production` run with `__DEV__ === false` (Release Hermes bytecode, `AppMonitorOverlay` visible for Admin accounts, native version read via `Application.nativeApplicationVersion`).
   - `newArchEnabled: true`, `UIDesignRequiresCompatibility: true`, and `experiments.reactCompiler: true` are active in `app.config.js`.

---

## Fixes Applied

All changes preserve existing UI and application functionality. Typechecks passed with exit code 0 across `api-client`, `@softsurgery/hooks`, `@softsurgery/mobile-hooks`, `@softsurgery/mobile-ui`, `@softsurgery/mobile-components`, and `@softsurgery/mobile-monitor`, and all 12 unit tests in `apps/mobile` pass (the only 2 `tsc` errors in `apps/mobile` are pre-existing in untouched `contexts/ApiContext.tsx:12` and `NotificationEntry.tsx:7`).

### Root Repository (`instanct`)

- `patches/react-native-css-interop.patch` & `pnpm-workspace.yaml:94-97`: Added and applied a pnpm patch to `react-native-css-interop@0.2.7` (`native-interop.js`) that tracks latest `states` on `sharedState` and calls `cancelAnimation()` on every `state.sharedValues` entry on unmount.
- `apps/mobile/app/_layout.tsx:77-87`: Wired TanStack Query `focusManager` to `AppState` so polling queries pause when backgrounded; passed `shouldDehydrateQuery` to `PersistQueryClientProvider`.
- `apps/mobile/lib/queryClient.ts:6-15`: Added `shouldDehydrateQuery` excluding ephemeral `checkHealth` and `active-sessions` polling queries from full-cache `AsyncStorage` writes.
- `apps/mobile/app/main/_layout.tsx:50-79`: Gated `useChatPendingSync` on `authPersistStore.isAuthenticated` (stopping unauthenticated WebSocket reconnect loops) and gated `useLiveGeolocation` on `authPersistStore.isAuthenticated && Boolean(mapSession)` (stopping idle CoreLocation GPS tracking without an active session).
- `apps/mobile/components/explore/ExplorePortal.tsx:60-64`: Gated `useLiveGeolocation` on `Boolean(activeSession)`.
- `apps/mobile/components/map/MapRenderer.tsx:175-190` & `apps/mobile/components/map/UserMarker.tsx:13-73`: Replaced N per-marker `Animated.loop` instances on iOS with a single shared `usePulseAnimation` driver passed from `MapRenderer`.
- `apps/mobile/components/map/MaplLockedOverlay.tsx:68-96`: Replaced real-time GPU `<BlurView>` on iOS over the static locked-map image with static `blurRadius` + lightweight translucent scrim beneath the animated `<RadarRing>` views.
- `packages/api-client/src/hooks/chat/useChatPendingSync.ts:21-45`: Added `enabled` option and auth/token guard before opening the `/chat` socket.

### Submodule (`packages/softsurgery-abstractions`)

- `packages/softsurgery-abstractions/mobile-monitor/ios/MobileMonitorModule.swift:94-202`:
  - Fixed Mach port leak by calling `mach_port_deallocate(mach_task_self_, threads[index])` for every thread port before `vm_deallocate`.
  - Configured `CADisplayLink.preferredFrameRateRange` (`minimum: 10`, `maximum: 60`, `preferred: 60` on iOS 15+) so ProMotion displays aren't pinned to 120Hz.
  - Cleared `metalDevice = nil` on `stopTracking()`.
- `packages/softsurgery-abstractions/hooks/src/stores/usePreferencePersistStore.ts:19-23`: Changed default `monitorEnabled` from `true` to `false` (opt-in via Settings).
- `packages/softsurgery-abstractions/mobile-monitor/src/components/MonitorPill.tsx:71-74` & `packages/softsurgery-abstractions/mobile-monitor/src/components/MonitorCard.tsx:119-122`: Changed `bg-popover/95` to opaque `bg-popover` to avoid CoreAnimation offscreen shadow rendering on iOS.
- `packages/softsurgery-abstractions/mobile-ui/src/skeleton.tsx:1-41`: Replaced NativeWind `animate-pulse` with a self-contained native-driver `Animated.loop` that cleanly stops on unmount.
- `packages/softsurgery-abstractions/mobile-components/src/animation-based/GlowingOrb.tsx:69-215`: Added `useEffect` unmount cleanup cancelling all 5 `withRepeat` animations, fixed redundant reverse flag, and removed clipped `shadowRadius: 36` from the `overflow: "hidden"` orb container.
- `packages/softsurgery-abstractions/mobile-hooks/src/useScreenOrientation.ts:62-200`: Consolidated 84 per-component native listener registrations into a single reference-counted module-level subscription.
- `packages/softsurgery-abstractions/mobile-components/src/lib/video.ts:61-126` & `packages/softsurgery-abstractions/mobile-components/src/media/VideoThumbnailGeneratorHost.tsx:1-54`: Deferred `useVideoPlayer(null)` mount until `requestVideoThumbnail()` is actually called.
- `packages/softsurgery-abstractions/mobile-ui/src/input.tsx:22`, `packages/softsurgery-abstractions/mobile-ui/src/textarea.tsx:14`, `packages/softsurgery-abstractions/mobile-ui/src/checkbox.tsx:24`: Removed `shadow-sm shadow-black/5` from translucent/transparent form controls.

> **Note:** Remember to commit both the `packages/softsurgery-abstractions` submodule changes and the root repo (including `patches/react-native-css-interop.patch`, `pnpm-workspace.yaml`, and `pnpm-lock.yaml`) before triggering a new EAS iOS build so EAS applies the native Swift fix and `react-native-css-interop` patch.

---

## Diagnostic Commands

### 1. Rebuild standalone iOS cleanly (applying updated Swift module & patch)

```bash
# Re-verify workspace install & patch application
pnpm install

# Local native iOS Release build for accurate thermal profiling (NOT Debug!)
cd apps/mobile
npx expo prebuild --platform ios --clean
npx expo run:ios --device --configuration Release
```

### 2. Profile on physical iPhone with Xcode Instruments (`xctrace`)

```bash
# List connected iPhones
xcrun xctrace list devices

# Record Time Profiler (JS vs Native CPU) for 60s
xcrun xctrace record \
  --device "<YOUR_IPHONE_NAME>" \
  --template "Time Profiler" \
  --time-limit 60s \
  --attach "Instanct" \
  --output ~/Desktop/instanct-time-profiler.trace

# Record Energy Log (CPU, GPU, Display, Networking, Location breakdown)
xcrun xctrace record \
  --device "<YOUR_IPHONE_NAME>" \
  --template "Energy Log" \
  --time-limit 120s \
  --attach "Instanct" \
  --output ~/Desktop/instanct-energy.trace

# Stream live iOS Console logs (check CoreAnimation shadow warnings, socket loops, thermal state)
xcrun devicectl device info processes --device "<DEVICE_ID>"
log stream --style compact --predicate 'process == "Instanct"'
```

### 3. How to Distinguish Bottleneck Domains in Instruments

- **JS CPU consumption:** Time Profiler shows hot stacks inside `com.facebook.react.JavaScript` (`hermes::vm::Interpreter::execFunction`). Cross-check with React Native DevTools Profiler (`j` in Expo CLI) or Hermes sampling profiler.
- **Native / Reanimated UI-thread CPU:** Time Profiler shows hot stacks on `com.apple.main-thread` inside `REANodesManager`, `AnimationFrameQueue`, `WorkletRuntime::runSync`, `CADisplayLink`, or `MobileMonitorModule`.
- **GPU rendering load:** Xcode Debug Navigator → **FPS / GPU** gauge and Instruments **Core Animation / Metal System Trace** (`CA::Render`, `BlurView` / `UIVisualEffectView`, offscreen shadow passes, alpha-blending overdraw).
- **Background / Radio activity (Location / Network):** Instruments **Energy Log** shows separate bars for **Location (GPS)**, **Network (Wi-Fi/Cellular)**, **CPU**, and **Display** — immediately exposes `CLLocationManager` or WebSocket reconnect storms.
- **Memory & Mach Port Leaks:** Instruments **Allocations** & **Leaks** for heap growth; **Activity Monitor** instrument (`# Ports` column) to verify Mach port count stays flat (was growing ~30/sec before the `mach_port_deallocate` fix).

---

## Recommended Next Steps

1. **Rebuild a Release standalone iOS binary** (`eas build --platform ios --profile preview` or `npx expo run:ios --device --configuration Release`) with these fixes committed (ensure `packages/softsurgery-abstractions` submodule pointer is updated).
2. **Run a controlled 5-minute A/B thermal test** on the same physical iPhone (unplugged from charger, ~50% brightness):
   - **Test A (Idle on Onboarding/Auth):** Verify zero WebSocket traffic and `<2%` CPU.
   - **Test B (Idle on Explore tab, no active session):** Verify `GlowingOrb` CPU/GPU impact and that the GPS indicator is **off** and Energy Log shows zero Location draw.
   - **Test C (Navigate through Profile → Activities → Settings → back to Explore):** Mount/unmount skeletons and spinners, then sit idle for 60s and verify in Time Profiler that `AnimationFrameQueue` / `WorkletRuntime::runSync` drops to **0%** after screens settle (confirming the `react-native-css-interop` patch).
   - **Test D (Active Map Session + Map Tab):** Verify shared `UserMarker` pulse and MapKit GPU load stay reasonable; compare thermal state (`ProcessInfo.thermalState`) against Expo Go on the exact same screens.
   - **Test E (Toggle System Monitor ON in Settings):** Verify `# Ports` stays flat in Activity Monitor and ProMotion isn't pinned to 120Hz.
3. **Only if heating still occurs after Tests A–E:** Record a 60s **Time Profiler + Energy Log** trace on the offending screen, and test disabling `experiments.reactCompiler` or `UserCard`'s active idle pulse as single-variable experiments.

---

## Confidence Assessment

| Suspected Root Cause                                                                                                  | Confidence                                               | What Real-Device Evidence Confirms It                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`MobileMonitorModule.swift` (`CADisplayLink` 120Hz + Mach port leak + `monitorEnabled: true` default)**             | **Very High** (for dev-client & Admin standalone builds) | Instruments Activity Monitor `# Ports` flatlining instead of rising ~30/sec; Time Profiler showing `MobileMonitorModule.handleDisplayLinkTick` / `readAppCpuUsage` eliminated when disabled and bounded when enabled. |
| **`react-native-css-interop@0.2.7` unmount leak of `animate-pulse` / `animate-spin` worklets**                        | **Very High**                                            | Time Profiler on physical iPhone showing `WorkletRuntime::runSync` / `AnimationFrameQueue::executeQueue` dropping to 0% after skeleton/spinner screens unmount (vs climbing continuously before the patch).           |
| **Idle CoreLocation GPS (`watchPositionAsync`) & unauthenticated socket loop**                                        | **High**                                                 | Instruments Energy Log showing Location and Network energy bars dropping to zero while unauthenticated or without an active map session.                                                                              |
| **`GlowingOrb` uncancelled worklets & clipped `shadowRadius: 36`**                                                    | **High**                                                 | Time Profiler & Core Animation showing zero lingering worklet callbacks after leaving Explore/starting a session and lower GPU pass time on Explore idle screen.                                                      |
| **TanStack Query background polling + 15s full-cache `AsyncStorage` persistence**                                     | **Medium–High**                                          | Instruments File Activity / Energy Log showing eliminated periodic 15s/30s disk writes and paused timers in background.                                                                                               |
| **Per-marker iOS `Animated.loop` + `MapLockedOverlay` `BlurView` + 84× `useScreenOrientation` + translucent shadows** | **Medium–High**                                          | Core Animation / GPU gauge showing reduced offscreen passes and lower FPS frame time on Map tab and form screens.                                                                                                     |
| **`reactCompiler: true` or transparent Stack overdraw**                                                               | **Low–Medium** (Suspected only)                          | Would appear in Time Profiler (`hermes` JS re-render loops) or Metal System Trace (high fragment blending GPU%) if residual warmth remains after the above fixes.                                                     |
