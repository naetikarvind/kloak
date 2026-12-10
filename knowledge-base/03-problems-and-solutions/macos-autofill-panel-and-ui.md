# Problems & Solutions: Global HotKey, Quick Autofill Panel & Desktop UI

UI, AppKit window-management, and OS Accessibility fixes accumulated across the macOS Quick Autofill Overlay (`⌘\`) and Liquid Glass main app.

---

## 1. Global Shortcut (`⌘\`) Dead or Intercepted & ISO Backslash Failure (`41fb866`, `f91b1e5`, `6a30f06`)
- **Problem**: Pressing `⌘\` failed to open the Quick Autofill Popup inside external apps, broke on ISO European keyboards, or triggered macOS's native window tab-overview shortcut instead.
- **Root Cause**:
  - `NSEvent.addGlobalMonitorForEvents` is passive-only (cannot swallow system shortcuts) and fails entirely without Accessibility trust.
  - Hardcoded US ANSI `keyCode 42` didn't register on ISO keyboard backslash scancodes when only one code was registered, and macOS Accessibility permission checks (`AXIsProcessTrusted`) cached stale TCC state across ad-hoc re-signs.
- **Solution ([`AccessibilityAutofillService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/AccessibilityAutofillService.swift))**:
  - Switched global shortcut capture to Carbon **`RegisterEventHotKey`** (`EventHotKeyRef` with signature `'KLOA'`), registering both standard ANSI `keyCode 42` (`carbonHotKeyRef`) and the ISO scancode (`carbonHotKeyRefISO`).
  - Configured explicit designated requirements (`=designated => identifier "com.kloak.app"`) so TCC permissions stay stable, added `window.tabbingMode = .disallowed` (`WindowSizeManager.swift`) to stop `⌘\` from invoking AppKit Tab Overview (`6a30f06`), and built a live hotkey recorder in Settings (`c63be05`).

---

## 2. Quick Autofill Popup Not Appearing / Focus-Stealing Loop (`842cecd` -> `fdc2b31`)
- **Problem**: Triggering autofill either failed to display the floating panel, left stale `isPanelVisible = true` state blocking re-triggers, or stole window focus away from the browser/app text input before credentials could be pasted.
- **Root Cause**: Calling `NSApp.activate()` or `makeKeyAndOrderFront()` deactivated the target application before reading `AXUIElement` focus context.
- **Solution ([`AccessibilityAutofillPanel.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/UI/AccessibilityAutofillPanel.swift))**:
  - Built a custom `NSPanel` subclass with `styleMask = [.nonactivatingPanel, .borderless, .fullSizeContentView]` and `orderFrontRegardless()` placement (`842cecd`).
  - Cached `lastExternalApp` as fallback context whenever Kloak itself was momentarily frontmost, later refining `canBecomeKey = true` / `canBecomeMain = false` so users can type search queries / unlock passwords or use **Spacebar** (`keyCode 49`) and arrows inside the floating panel without ever activating Kloak's full main window (`61b19a3`).
  - Added menu bar icon anchoring (`menuBarAnchorProvider`, `52b1f05`) so clicking or hotkey-spawning docks the compact panel near the Kloak status icon or cursor/input bounds cleanly.

---

## 3. Cross-Direction Corner Resizing Glitch & Vertical Drag Opening Details (`7a04a43`, `fdc2b31`)
- **Problem** *(reported via Screen Recording `2026-12-02 at 6.37.46 PM.mov`)*:
  1. Dragging corners across directions (diagonal or edge-to-edge) jittered or snapped back instead of resizing smoothly.
  2. Resizing the popup **vertically** unexpectedly triggered the wide right-side **Detailed Inspector Panel** (`ItemDetail`).
- **Root Cause**:
  - AppKit `NSWindow` combined `.resizable` with borderless SwiftUI content constraints (`NSHostingView`), fighting SwiftUI's frame calculations during `PanelResizeEdgeOverlay` mouse drags — causing opposite corners to jump.
  - `AccessibilityAutofillPanel` contained an implicit `verticalSplitHeightThreshold = 635` and automatic width heuristic that flipped `inspectorOverride` on whenever height or diagonal size crossed thresholds.
- **Solution ([`fdc2b31`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/UI/AccessibilityAutofillPanel.swift))**:
  - Removed `.resizable` from `NSWindow.styleMask` (`[.nonactivatingPanel, .borderless, .fullSizeContentView]`) and decoupled SwiftUI layout min-size constraints from AppKit during drags so all 8 directions (`PanelResizeEdgeOverlay` N/S/E/W/NE/NW/SE/SW) resize deterministically.
  - Removed `verticalSplitHeightThreshold` and replaced automatic triggers with explicit user state `isInspectorOpen: Bool = false` (toggled only via the top-right inspector button or Space/Details shortcut, and strictly gated on `size.width >= splitMinWidth (620)`).

---

## 4. Password Health Visual Inconsistency & Container Asymmetry (`770a697`, `d15ec7d`)
- **Problem**: Filter tabs in `PasswordHealthView` rendered with a light/gray segmented pill control that clashed ("why different color to rest of ui") with Kloak's dark obsidian Liquid Glass cards, and item containers/buttons shifted height when toggling password reveal (`04342ab`, `d739386`, `7219b9c`).
- **Solution**:
  - Replaced native segmented picker styling with matching translucent dark-glass filter pills (`d15ec7d`), standardized unlock action button heights to `38pt` (`7219b9c`), unified multi-column grid card heights (`a95861e`), and aligned sidebar/header toggles with native Apple Finder split behavior (`814fdf1`, `4ac6b0f`).
