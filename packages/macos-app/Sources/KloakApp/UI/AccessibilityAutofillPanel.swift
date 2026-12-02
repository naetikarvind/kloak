import SwiftUI
import AppKit

// MARK: - Resize Geometry & Threshold Constants

private enum QuickAutofillLayoutMetrics {
    static let minWidth: CGFloat = 340
    static let minHeight: CGFloat = 340
    static let defaultWidth: CGFloat = 360
    static let defaultCompactHeight: CGFloat = 515
    static let lockedHeight: CGFloat = 340

    // Layout transition thresholds:
    // - width >= horizontalGridMinWidth (while height < verticalSplitHeightThreshold and inspector off) -> multi-column passwords
    // - Keep clean stacked look while resizing vertically until verticalSplitHeightThreshold is reached -> opens right detail pane
    static let horizontalGridMinWidth: CGFloat = 540
    static let verticalDetailThreshold: CGFloat = 635
    static let verticalSplitHeightThreshold: CGFloat = 635
    static let splitMinWidth: CGFloat = 620
    static let splitWidthThreshold: CGFloat = 620
    static let recommendedSplitWidth: CGFloat = 760
}

private enum ResizeEdge: CaseIterable {
    case left, right, top, bottom
    case topLeft, topRight, bottomLeft, bottomRight
}

public enum QuickAutofillMoveDirection {
    case left, right, up, down
}

// MARK: - Floating Non-Activating Dynamic Island NSPanel

public final class AccessibilityAutofillPanel: NSPanel {
    public init(contentRect: NSRect) {
        super.init(
            contentRect: contentRect,
            // Omit `.resizable` because AppKit draws rectangular corner frames on resizable borderless windows;
            // interactive 8-edge/corner resizing is handled directly by PanelResizeEdgeOverlay.
            styleMask: [.nonactivatingPanel, .borderless, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        self.isFloatingPanel = true
        self.becomesKeyOnlyIfNeeded = false
        self.level = .popUpMenu
        self.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .transient]
        self.isOpaque = false
        self.backgroundColor = .clear
        self.hasShadow = true
        self.isMovableByWindowBackground = false
        self.hidesOnDeactivate = false
        self.tabbingMode = .disallowed
        self.minSize = NSSize(width: QuickAutofillLayoutMetrics.minWidth, height: QuickAutofillLayoutMetrics.minHeight)
    }

    public override var canBecomeKey: Bool {
        // Returning true lets TextField / SecureField inside this non-activating NSPanel
        // accept keyboard focus and search typing without activating Kloak's main window.
        return true
    }

    public override var canBecomeMain: Bool {
        return false
    }

    public override func sendEvent(_ event: NSEvent) {
        // Ensure any click inside the floating island grants key status to its responder chain
        // so the search bar or password unlock field receives typing immediately.
        if event.type == .leftMouseDown && !self.isKeyWindow {
            self.makeKey()
        }

        if event.type == .keyDown && VaultStore.shared.isUnlocked {
            let mods = event.modifierFlags.intersection(.deviceIndependentFlagsMask)
            let manager = AccessibilityAutofillPanelManager.shared

            // Spacebar opens Kloak main app with the selected credential on the All Items tab
            if event.keyCode == 49 && mods.isEmpty && !event.isARepeat {
                if manager.shouldSpaceOpenKloak(in: self) {
                    manager.onOpenKloakAllItems?()
                    return
                }
            }

            // When a card was clicked (firstResponder is not an NSTextView), keep ←↑↓→ / Enter working seamlessly
            if !(self.firstResponder is NSTextView) {
                if event.keyCode == 123 { // Left arrow
                    manager.onMoveSelection?(.left)
                    return
                }
                if event.keyCode == 124 { // Right arrow
                    manager.onMoveSelection?(.right)
                    return
                }
                if event.keyCode == 126 { // Up arrow
                    manager.onMoveSelection?(.up)
                    return
                }
                if event.keyCode == 125 { // Down arrow
                    manager.onMoveSelection?(.down)
                    return
                }
                if (event.keyCode == 36 || event.keyCode == 76) && mods.isEmpty && !event.isARepeat { // Return / Enter
                    manager.onActivateSelection?()
                    return
                }
            }
        }

        super.sendEvent(event)
    }

    public override func cancelOperation(_ sender: Any?) {
        AccessibilityAutofillService.shared.hidePanel()
        if let target = AccessibilityAutofillService.shared.currentTargetApp {
            target.activate()
        }
    }

    public override func performKeyEquivalent(with event: NSEvent) -> Bool {
        // Non-activating panels can bypass standard app Edit-menu shortcuts when NSApp is inactive.
        // Forward Cmd+A/C/V/X/Z directly to the active field editor so search typing works seamlessly.
        let mods = event.modifierFlags.intersection(.deviceIndependentFlagsMask)
        if mods == .command, let chars = event.charactersIgnoringModifiers?.lowercased() {
            if chars == "0" {
                AccessibilityAutofillPanelManager.shared.resetToCompactSize()
                return true
            }
            let selector: Selector? = switch chars {
            case "a": #selector(NSText.selectAll(_:))
            case "c": #selector(NSText.copy(_:))
            case "v": #selector(NSText.paste(_:))
            case "x": #selector(NSText.cut(_:))
            case "z": Selector(("undo:"))
            default: nil
            }
            if let action = selector {
                if let responder = self.firstResponder, responder.tryToPerform(action, with: self) {
                    return true
                }
                if NSApp.sendAction(action, to: nil, from: self) {
                    return true
                }
            }
        }
        return super.performKeyEquivalent(with: event)
    }
}

// MARK: - Panel Manager

@MainActor
public final class AccessibilityAutofillPanelManager: ObservableObject {
    public static let shared = AccessibilityAutofillPanelManager()

    public private(set) var panel: AccessibilityAutofillPanel? = nil
    private var hostingView: NSHostingView<AccessibilityAutofillPopupView>? = nil
    private var resizeContainer: PanelResizeContainerView? = nil

    @Published public private(set) var currentSize: CGSize = CGSize(
        width: QuickAutofillLayoutMetrics.defaultWidth,
        height: 500
    )
    @Published public private(set) var hasCustomSize: Bool = false
    @Published public var inspectorOverride: Bool? = nil

    public var isNavigatedInList: Bool = false
    public var currentSearchIsEmpty: Bool = true
    public var onMoveSelection: ((QuickAutofillMoveDirection) -> Void)?
    public var onActivateSelection: (() -> Void)?
    public var onOpenKloakAllItems: (() -> Void)?

    private var currentAnchorRect: NSRect? = nil
    private var centerAtAnchor: Bool = false
    private var autoWidenedForSplit: Bool = false
    private var dragStartHadDetailPanel: Bool = false
    private var preSplitWidth: CGFloat = QuickAutofillLayoutMetrics.defaultWidth
    private var targetWidthAnimationInFlight: Bool = false

    private static let savedWidthKey = "kloak.quickAutofill.savedWidth"
    private static let savedHeightKey = "kloak.quickAutofill.savedHeight"

    private init() {
        let savedW = UserDefaults.standard.double(forKey: Self.savedWidthKey)
        let savedH = UserDefaults.standard.double(forKey: Self.savedHeightKey)
        if savedW >= QuickAutofillLayoutMetrics.minWidth && savedH >= QuickAutofillLayoutMetrics.minHeight {
            self.currentSize = CGSize(width: savedW, height: savedH)
            self.hasCustomSize = true
        }
    }

    public func isDetailInspectorVisible(for size: CGSize) -> Bool {
        if size.width < QuickAutofillLayoutMetrics.splitMinWidth {
            return false
        }
        if let explicit = inspectorOverride {
            return explicit
        }
        return size.height >= QuickAutofillLayoutMetrics.verticalSplitHeightThreshold
    }

    public func shouldSpaceOpenKloak(in panel: NSPanel) -> Bool {
        if !(panel.firstResponder is NSTextView) {
            return true
        }
        return isNavigatedInList || currentSearchIsEmpty
    }

    public func toggleInspector() {
        let currentlyVisible = isDetailInspectorVisible(for: currentSize)
        let nextVisible = !currentlyVisible
        inspectorOverride = nextVisible

        guard let p = panel else { return }
        let maxSize = maxScreenPanelSize(for: currentAnchorRect)
        if nextVisible {
            if currentSize.width < QuickAutofillLayoutMetrics.recommendedSplitWidth - 40 {
                if !autoWidenedForSplit {
                    preSplitWidth = currentSize.width
                }
                autoWidenedForSplit = true
                let expandedW = min(maxSize.width, QuickAutofillLayoutMetrics.recommendedSplitWidth)
                animatePanelWidth(to: expandedW)
            }
        } else if autoWidenedForSplit {
            autoWidenedForSplit = false
            let restoredW = min(maxSize.width, max(QuickAutofillLayoutMetrics.minWidth, preSplitWidth))
            animatePanelWidth(to: restoredW)
        }
        p.invalidateShadow()
    }

    public func show(anchoredTo rect: NSRect?, targetAppName: String, centerAtAnchor: Bool = false) {
        self.currentAnchorRect = rect
        self.centerAtAnchor = centerAtAnchor
        self.isNavigatedInList = false
        self.currentSearchIsEmpty = true
        let initialSize = resolvedInitialSize(for: rect)
        // If reopening below split width, keep horizontal resizing purely in multi-column password mode
        // unless the user explicitly toggles the Details sidebar or drags vertically past threshold.
        self.inspectorOverride = (initialSize.width >= QuickAutofillLayoutMetrics.splitMinWidth &&
            initialSize.height >= QuickAutofillLayoutMetrics.verticalSplitHeightThreshold) ? nil : false
        self.currentSize = initialSize
        let panelRect = calculateFrame(anchoredTo: rect, size: initialSize)

        if panel == nil {
            let newPanel = AccessibilityAutofillPanel(contentRect: panelRect)
            let container = PanelResizeContainerView(frame: NSRect(origin: .zero, size: initialSize))
            container.autoresizingMask = [.width, .height]
            container.wantsLayer = true
            container.layer?.backgroundColor = NSColor.clear.cgColor

            let view = AccessibilityAutofillPopupView()
            let hosting = NSHostingView(rootView: view)
            hosting.frame = container.bounds
            hosting.autoresizingMask = [.width, .height]
            hosting.wantsLayer = true
            hosting.layer?.backgroundColor = NSColor.clear.cgColor

            container.install(contentView: hosting)
            newPanel.contentView = container

            self.panel = newPanel
            self.hostingView = hosting
            self.resizeContainer = container
        }

        guard let p = panel else { return }
        resizeContainer?.frame = NSRect(origin: .zero, size: panelRect.size)
        hostingView?.frame = resizeContainer?.bounds ?? NSRect(origin: .zero, size: panelRect.size)
        p.maxSize = maxScreenPanelSize(for: rect)
        p.setFrame(panelRect, display: true, animate: false)
        p.invalidateShadow()
        p.orderFrontRegardless()
        p.makeKey()
    }

    public func updateHeight(_ newHeight: CGFloat) {
        // Respect explicit user-resized dimensions once the user drags an edge/corner.
        if hasCustomSize && VaultStore.shared.isUnlocked {
            return
        }

        let maxSize = maxScreenPanelSize(for: currentAnchorRect)
        let clampedHeight = max(QuickAutofillLayoutMetrics.minHeight, min(maxSize.height, newHeight))
        let targetWidth = hasCustomSize ? min(maxSize.width, max(QuickAutofillLayoutMetrics.minWidth, currentSize.width)) : QuickAutofillLayoutMetrics.defaultWidth
        guard let p = panel else { return }

        if abs(currentSize.height - clampedHeight) <= 3 && abs(p.frame.height - clampedHeight) <= 3 {
            return
        }

        let targetSize = CGSize(width: targetWidth, height: clampedHeight)
        currentSize = targetSize
        let newFrame = calculateFrame(anchoredTo: currentAnchorRect, size: targetSize)

        NSAnimationContext.runAnimationGroup({ context in
            context.duration = 0.22
            context.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
            p.animator().setFrame(newFrame, display: true)
        }, completionHandler: { [weak p] in
            Task { @MainActor in
                p?.invalidateShadow()
            }
        })
    }

    public func resetToCompactSize() {
        UserDefaults.standard.removeObject(forKey: Self.savedWidthKey)
        UserDefaults.standard.removeObject(forKey: Self.savedHeightKey)
        hasCustomSize = false
        autoWidenedForSplit = false
        inspectorOverride = nil
        isNavigatedInList = false
        preSplitWidth = QuickAutofillLayoutMetrics.defaultWidth

        let resetHeight = recommendedInitialCompactHeight(for: currentAnchorRect)
        let targetSize = CGSize(width: QuickAutofillLayoutMetrics.defaultWidth, height: resetHeight)
        currentSize = targetSize
        guard let p = panel else { return }

        let anchorFrame = currentTopLeftPinnedFrame(from: p.frame, newSize: targetSize)
        NSAnimationContext.runAnimationGroup({ context in
            context.duration = 0.22
            context.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
            p.animator().setFrame(anchorFrame, display: true)
        }, completionHandler: { [weak p] in
            Task { @MainActor in
                p?.invalidateShadow()
            }
        })
    }

    public func hide() {
        panel?.resignKey()
        panel?.orderOut(nil)
    }

    // MARK: - Interactive Edge & Header Dragging

    fileprivate func movePanel(from startOrigin: NSPoint, delta: NSPoint) {
        guard let p = panel else { return }
        let screen = screenForFrame(p.frame)
        let visible = screen.visibleFrame
        let rawX = startOrigin.x + delta.x
        let rawY = startOrigin.y + delta.y

        let clampedX = min(max(rawX, visible.minX + 8), visible.maxX - p.frame.width - 8)
        let clampedY = min(max(rawY, visible.minY + 8), visible.maxY - p.frame.height - 8)
        p.setFrameOrigin(NSPoint(x: clampedX, y: clampedY))
    }

    fileprivate func applyInteractiveResize(edge: ResizeEdge, startFrame: NSRect, deltaX: CGFloat, deltaY: CGFloat) {
        guard let p = panel else { return }
        let screen = screenForFrame(startFrame)
        let visible = screen.visibleFrame
        let maxW = min(1180, visible.width - 24)
        let maxH = min(880, visible.height - 24)

        let modifiesWidth = (edge != .top && edge != .bottom)
        let modifiesHeight = (edge != .left && edge != .right)

        // Start from live width when dragging purely vertical edges so animated split widening is preserved.
        var newX = startFrame.origin.x
        var newY = startFrame.origin.y
        var newW = modifiesWidth ? startFrame.width : p.frame.width
        var newH = modifiesHeight ? startFrame.height : p.frame.height

        if edge == .right || edge == .topRight || edge == .bottomRight {
            newW = min(maxW, max(QuickAutofillLayoutMetrics.minWidth, startFrame.width + deltaX))
            if newX + newW > visible.maxX - 8 {
                newW = max(QuickAutofillLayoutMetrics.minWidth, visible.maxX - 8 - newX)
            }
        }
        if edge == .left || edge == .topLeft || edge == .bottomLeft {
            let maxRight = startFrame.maxX
            let proposedW = min(maxW, max(QuickAutofillLayoutMetrics.minWidth, startFrame.width - deltaX))
            newW = proposedW
            newX = maxRight - proposedW
            if newX < visible.minX + 8 {
                newX = visible.minX + 8
                newW = max(QuickAutofillLayoutMetrics.minWidth, maxRight - newX)
            }
        }
        if edge == .top || edge == .topLeft || edge == .topRight {
            newH = min(maxH, max(QuickAutofillLayoutMetrics.minHeight, startFrame.height + deltaY))
            if newY + newH > visible.maxY - 8 {
                newH = max(QuickAutofillLayoutMetrics.minHeight, visible.maxY - 8 - newY)
            }
        }
        if edge == .bottom || edge == .bottomLeft || edge == .bottomRight {
            let maxTop = startFrame.maxY
            let proposedH = min(maxH, max(QuickAutofillLayoutMetrics.minHeight, startFrame.height - deltaY))
            newH = proposedH
            newY = maxTop - proposedH
            if newY < visible.minY + 8 {
                newY = visible.minY + 8
                newH = max(QuickAutofillLayoutMetrics.minHeight, maxTop - newY)
            }
        }

        hasCustomSize = true
        if modifiesWidth {
            // Manual horizontal drags override auto-split memory cleanly.
            autoWidenedForSplit = false
            preSplitWidth = newW
            if newW < QuickAutofillLayoutMetrics.splitMinWidth {
                inspectorOverride = false
            }
        }

        let targetFrame = NSRect(x: newX, y: newY, width: newW, height: newH)
        p.setFrame(targetFrame, display: true, animate: false)
        p.invalidateShadow()
        currentSize = targetFrame.size

        if modifiesWidth && !modifiesHeight {
            // Increasing or decreasing width horizontally shows more/fewer password columns,
            // and never spontaneously activates the Detailed Pane when it wasn't open.
            if !dragStartHadDetailPanel {
                inspectorOverride = false
            }
        } else if !modifiesWidth && modifiesHeight {
            if newH >= QuickAutofillLayoutMetrics.verticalSplitHeightThreshold {
                inspectorOverride = nil
                if !targetWidthAnimationInFlight &&
                    newW < QuickAutofillLayoutMetrics.recommendedSplitWidth - 40 &&
                    !autoWidenedForSplit {
                    preSplitWidth = newW
                    autoWidenedForSplit = true
                    let expandedW = min(maxW, QuickAutofillLayoutMetrics.recommendedSplitWidth)
                    animatePanelWidth(to: expandedW)
                }
            } else if newH < QuickAutofillLayoutMetrics.verticalSplitHeightThreshold - 28 {
                inspectorOverride = nil
                if !targetWidthAnimationInFlight && autoWidenedForSplit {
                    autoWidenedForSplit = false
                    let restoredW = min(maxW, max(QuickAutofillLayoutMetrics.minWidth, preSplitWidth))
                    animatePanelWidth(to: restoredW)
                }
            }
        } else if modifiesWidth && modifiesHeight {
            // Corner drag: only cross into or out of auto-Details when actually crossing the vertical threshold,
            // leaving manual horizontal expansion cleanly in multi-column password mode.
            if !dragStartHadDetailPanel {
                let crossedVerticalThreshold = startFrame.height < QuickAutofillLayoutMetrics.verticalSplitHeightThreshold &&
                    newH >= QuickAutofillLayoutMetrics.verticalSplitHeightThreshold &&
                    abs(deltaY) >= abs(deltaX)
                inspectorOverride = (crossedVerticalThreshold && newW >= QuickAutofillLayoutMetrics.splitMinWidth) ? nil : false
            } else if startFrame.height >= QuickAutofillLayoutMetrics.verticalSplitHeightThreshold &&
                newH < QuickAutofillLayoutMetrics.verticalSplitHeightThreshold - 28 {
                inspectorOverride = nil
            }
        }
    }

    fileprivate func beginInteractiveResize() {
        dragStartHadDetailPanel = isDetailInspectorVisible(for: currentSize)
    }

    fileprivate func persistCurrentSize() {
        guard hasCustomSize else { return }
        UserDefaults.standard.set(Double(currentSize.width), forKey: Self.savedWidthKey)
        UserDefaults.standard.set(Double(currentSize.height), forKey: Self.savedHeightKey)
    }

    private func animatePanelWidth(to targetWidth: CGFloat) {
        guard let p = panel else { return }
        targetWidthAnimationInFlight = true
        let nextSize = CGSize(width: targetWidth, height: p.frame.height)
        let targetFrame = currentTopLeftPinnedFrame(from: p.frame, newSize: nextSize)
        currentSize = targetFrame.size

        NSAnimationContext.runAnimationGroup({ context in
            context.duration = 0.20
            context.timingFunction = CAMediaTimingFunction(name: .easeOut)
            p.animator().setFrame(targetFrame, display: true)
        }, completionHandler: { [weak self, weak p] in
            Task { @MainActor in
                p?.invalidateShadow()
                self?.targetWidthAnimationInFlight = false
                self?.persistCurrentSize()
            }
        })
    }

    private func currentTopLeftPinnedFrame(from existing: NSRect, newSize: CGSize) -> NSRect {
        let screen = screenForFrame(existing)
        let visible = screen.visibleFrame
        var x = existing.origin.x
        var y = existing.maxY - newSize.height

        x = min(max(x, visible.minX + 12), visible.maxX - newSize.width - 12)
        y = min(max(y, visible.minY + 12), visible.maxY - newSize.height - 12)
        return NSRect(x: x, y: y, width: newSize.width, height: newSize.height)
    }

    // MARK: - Frame & Screen Helpers

    private func resolvedInitialSize(for targetRect: NSRect?) -> CGSize {
        let maxSize = maxScreenPanelSize(for: targetRect)
        if !VaultStore.shared.isUnlocked {
            return CGSize(
                width: min(maxSize.width, max(QuickAutofillLayoutMetrics.defaultWidth, hasCustomSize ? currentSize.width : QuickAutofillLayoutMetrics.defaultWidth)),
                height: min(maxSize.height, QuickAutofillLayoutMetrics.lockedHeight)
            )
        }
        if hasCustomSize {
            return CGSize(
                width: min(maxSize.width, max(QuickAutofillLayoutMetrics.minWidth, currentSize.width)),
                height: min(maxSize.height, max(QuickAutofillLayoutMetrics.minHeight, currentSize.height))
            )
        }
        return CGSize(
            width: QuickAutofillLayoutMetrics.defaultWidth,
            height: recommendedInitialCompactHeight(for: targetRect)
        )
    }

    private func recommendedInitialCompactHeight(for targetRect: NSRect?) -> CGFloat {
        let maxAllowed = maxScreenPanelSize(for: targetRect).height
        if !VaultStore.shared.isUnlocked {
            return min(QuickAutofillLayoutMetrics.lockedHeight, maxAllowed)
        }
        return min(QuickAutofillLayoutMetrics.defaultCompactHeight, maxAllowed)
    }

    private func maxScreenPanelSize(for targetRect: NSRect?) -> CGSize {
        let screen = targetScreen(for: targetRect)
        return CGSize(
            width: max(QuickAutofillLayoutMetrics.defaultWidth, min(1180, screen.visibleFrame.width - 24)),
            height: max(360, min(880, screen.visibleFrame.height - 24))
        )
    }

    private func targetScreen(for targetRect: NSRect?) -> NSScreen {
        let screens = NSScreen.screens
        let primaryScreen = screens.first ?? NSScreen.main!
        if let rect = targetRect {
            return screens.first(where: { NSPointInRect(rect.origin, $0.frame) }) ?? primaryScreen
        }
        let mouse = NSEvent.mouseLocation
        return screens.first(where: { NSPointInRect(mouse, $0.frame) }) ?? primaryScreen
    }

    private func screenForFrame(_ frame: NSRect) -> NSScreen {
        let screens = NSScreen.screens
        let primaryScreen = screens.first ?? NSScreen.main!
        let center = NSPoint(x: frame.midX, y: frame.midY)
        return screens.first(where: { NSPointInRect(center, $0.frame) }) ?? primaryScreen
    }

    private func calculateFrame(anchoredTo targetRect: NSRect?, size: CGSize? = nil) -> NSRect {
        let activeSize = size ?? currentSize
        let screen = targetScreen(for: targetRect)
        let screenFrame = screen.visibleFrame

        if let rect = targetRect {
            var x = centerAtAnchor ? (rect.midX - (activeSize.width / 2)) : rect.origin.x
            var y = rect.origin.y - activeSize.height - (centerAtAnchor ? 6 : 8)

            if centerAtAnchor {
                y = min(y, screenFrame.maxY - activeSize.height - 6)
            } else if y < screenFrame.minY + 8 {
                let aboveY = rect.origin.y + rect.height + 8
                if aboveY + activeSize.height <= screenFrame.maxY - 8 {
                    y = aboveY
                } else {
                    y = max(screenFrame.minY + 12, screenFrame.maxY - activeSize.height - 12)
                }
            }

            let topPadding: CGFloat = centerAtAnchor ? 6 : 12
            x = min(max(x, screenFrame.minX + 12), screenFrame.maxX - activeSize.width - 12)
            y = min(max(y, screenFrame.minY + 12), screenFrame.maxY - activeSize.height - topPadding)

            return NSRect(x: x, y: y, width: activeSize.width, height: activeSize.height)
        } else {
            let mouse = NSEvent.mouseLocation
            var x = mouse.x - (activeSize.width / 2)
            var y = mouse.y - activeSize.height - 12

            if y < screenFrame.minY + 8 {
                y = mouse.y + 16
            }

            x = min(max(x, screenFrame.minX + 12), screenFrame.maxX - activeSize.width - 12)
            y = min(max(y, screenFrame.minY + 12), screenFrame.maxY - activeSize.height - 12)

            return NSRect(x: x, y: y, width: activeSize.width, height: activeSize.height)
        }
    }
}

// MARK: - Borderless Resize Edge Overlay Container (AppKit Screen-Coordinate Tracking)

private final class PanelResizeContainerView: NSView {
    private var hostedContent: NSView?
    private let edgeOverlay = PanelResizeEdgeOverlay()

    override var acceptsFirstResponder: Bool { false }

    func install(contentView: NSView) {
        hostedContent?.removeFromSuperview()
        edgeOverlay.removeFromSuperview()
        hostedContent = contentView
        addSubview(contentView)
        edgeOverlay.frame = bounds
        edgeOverlay.autoresizingMask = [.width, .height]
        addSubview(edgeOverlay)
    }

    override func layout() {
        super.layout()
        hostedContent?.frame = bounds
        edgeOverlay.frame = bounds
    }
}

private final class PanelResizeEdgeOverlay: NSView {
    private let edgeThickness: CGFloat = 7
    private let cornerSize: CGFloat = 18

    private var activeEdge: ResizeEdge? = nil
    private var isDraggingHeader: Bool = false
    private var dragStartMouse: NSPoint = .zero
    private var dragStartFrame: NSRect = .zero

    override var acceptsFirstResponder: Bool { false }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        for area in trackingAreas {
            removeTrackingArea(area)
        }
        let area = NSTrackingArea(
            rect: bounds,
            options: [.mouseMoved, .mouseEnteredAndExited, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil
        )
        addTrackingArea(area)
    }

    override func hitTest(_ point: NSPoint) -> NSView? {
        let local = convert(point, from: superview)
        guard bounds.contains(local) else { return nil }
        if detectEdge(at: local) != nil {
            return self
        }
        let isTopGrabberBar = local.y >= bounds.height - 14 && local.x > 48 && local.x < bounds.width - 48
        if isTopGrabberBar {
            return self
        }
        return nil
    }

    override func mouseMoved(with event: NSEvent) {
        let local = convert(event.locationInWindow, from: nil)
        applyCursor(for: detectEdge(at: local))
    }

    override func mouseExited(with event: NSEvent) {
        if activeEdge == nil {
            NSCursor.arrow.set()
        }
    }

    override func mouseDown(with event: NSEvent) {
        guard let win = self.window else { return }
        if !win.isKeyWindow { win.makeKey() }
        dragStartMouse = NSEvent.mouseLocation
        dragStartFrame = win.frame

        let local = convert(event.locationInWindow, from: nil)
        if let edge = detectEdge(at: local) {
            activeEdge = edge
            applyCursor(for: edge)
            MainActor.assumeIsolated {
                AccessibilityAutofillPanelManager.shared.beginInteractiveResize()
            }
        } else {
            isDraggingHeader = true
            NSCursor.closedHand.set()
        }
    }

    override func mouseDragged(with event: NSEvent) {
        let currentMouse = NSEvent.mouseLocation
        let dx = currentMouse.x - dragStartMouse.x
        let dy = currentMouse.y - dragStartMouse.y

        if let edge = activeEdge {
            MainActor.assumeIsolated {
                AccessibilityAutofillPanelManager.shared.applyInteractiveResize(
                    edge: edge,
                    startFrame: dragStartFrame,
                    deltaX: dx,
                    deltaY: dy
                )
            }
        } else if isDraggingHeader {
            MainActor.assumeIsolated {
                AccessibilityAutofillPanelManager.shared.movePanel(
                    from: dragStartFrame.origin,
                    delta: NSPoint(x: dx, y: dy)
                )
            }
        }
    }

    override func mouseUp(with event: NSEvent) {
        if activeEdge != nil {
            MainActor.assumeIsolated {
                AccessibilityAutofillPanelManager.shared.persistCurrentSize()
            }
        }
        activeEdge = nil
        isDraggingHeader = false
        let local = convert(event.locationInWindow, from: nil)
        applyCursor(for: detectEdge(at: local))
    }

    private func detectEdge(at pt: NSPoint) -> ResizeEdge? {
        let w = bounds.width
        let h = bounds.height

        let onLeft = pt.x <= edgeThickness
        let onRight = pt.x >= w - edgeThickness
        let onBottom = pt.y <= edgeThickness
        let onTop = pt.y >= h - edgeThickness

        let nearLeft = pt.x <= cornerSize
        let nearRight = pt.x >= w - cornerSize
        let nearBottom = pt.y <= cornerSize
        let nearTop = pt.y >= h - cornerSize

        if (nearLeft && nearBottom) && (onLeft || onBottom) { return .bottomLeft }
        if (nearRight && nearBottom) && (onRight || onBottom) { return .bottomRight }
        if (nearLeft && nearTop) && (onLeft || onTop) { return .topLeft }
        if (nearRight && nearTop) && (onRight || onTop) { return .topRight }

        if onRight { return .right }
        if onLeft { return .left }
        if onBottom { return .bottom }
        if onTop { return .top }
        return nil
    }

    private func applyCursor(for edge: ResizeEdge?) {
        guard let edge = edge else {
            NSCursor.arrow.set()
            return
        }
        switch edge {
        case .left, .right:
            NSCursor.resizeLeftRight.set()
        case .top, .bottom:
            NSCursor.resizeUpDown.set()
        case .bottomRight, .topLeft:
            if #available(macOS 15.0, *) {
                NSCursor.frameResize(position: edge == .bottomRight ? .bottomRight : .topLeft, directions: .all).set()
            } else {
                NSCursor.crosshair.set()
            }
        case .bottomLeft, .topRight:
            if #available(macOS 15.0, *) {
                NSCursor.frameResize(position: edge == .bottomLeft ? .bottomLeft : .topRight, directions: .all).set()
            } else {
                NSCursor.crosshair.set()
            }
        }
    }
}

// MARK: - AppKit Frosted Glass Backing View (Rounded Squircle Masked)

private struct DynamicIslandGlassBackdrop: NSViewRepresentable {
    private static let continuousSquircleMaskImage: NSImage = {
        let side: CGFloat = 68
        let inset: CGFloat = 30
        let image = NSImage(size: NSSize(width: side, height: side), flipped: false) { rect in
            guard let ctx = NSGraphicsContext.current?.cgContext else { return false }
            let layer = CALayer()
            layer.frame = CGRect(origin: .zero, size: rect.size)
            layer.backgroundColor = NSColor.black.cgColor
            layer.cornerRadius = 28
            layer.cornerCurve = .continuous
            layer.masksToBounds = true
            layer.render(in: ctx)
            return true
        }
        image.capInsets = NSEdgeInsets(top: inset, left: inset, bottom: inset, right: inset)
        image.resizingMode = .stretch
        return image
    }()

    private func applySquircleStyling(to view: NSVisualEffectView) {
        view.material = .popover
        view.blendingMode = .behindWindow
        view.state = .active
        view.appearance = NSAppearance(named: .darkAqua)
        view.maskImage = Self.continuousSquircleMaskImage
        view.wantsLayer = true
        view.layer?.backgroundColor = NSColor.clear.cgColor
        view.layer?.cornerRadius = 28
        view.layer?.cornerCurve = .continuous
        view.layer?.masksToBounds = true
    }

    func makeNSView(context: Context) -> NSVisualEffectView {
        let view = NSVisualEffectView()
        applySquircleStyling(to: view)
        return view
    }

    func updateNSView(_ nsView: NSVisualEffectView, context: Context) {
        applySquircleStyling(to: nsView)
    }
}

// MARK: - Reliable AppKit Search Input for Non-Activating NSPanel

private final class IslandSearchNSTextField: NSTextField {
    override var acceptsFirstResponder: Bool { true }

    override func mouseDown(with event: NSEvent) {
        if let panel = self.window, !panel.isKeyWindow {
            panel.makeKey()
        }
        super.mouseDown(with: event)
        self.window?.makeFirstResponder(self)
    }
}

private struct DynamicIslandSearchField: NSViewRepresentable {
    @Binding var text: String
    @Binding var isFocused: Bool
    var focusSessionId: UUID
    var placeholder: String
    var onMoveUp: () -> Void
    var onMoveDown: () -> Void
    var onMoveLeft: () -> Void
    var onMoveRight: () -> Void
    var onSubmit: () -> Void
    var onEscape: () -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }

    func makeNSView(context: Context) -> NSTextField {
        let field = IslandSearchNSTextField()
        field.delegate = context.coordinator
        field.isBordered = false
        field.isBezeled = false
        field.drawsBackground = false
        field.backgroundColor = .clear
        field.focusRingType = .none
        field.font = NSFont.systemFont(ofSize: 13, weight: .regular)
        field.textColor = .white
        field.maximumNumberOfLines = 1
        field.cell?.wraps = false
        field.cell?.isScrollable = true
        field.placeholderAttributedString = NSAttributedString(
            string: placeholder,
            attributes: [
                .foregroundColor: NSColor.white.withAlphaComponent(0.42),
                .font: NSFont.systemFont(ofSize: 13, weight: .regular)
            ]
        )
        return field
    }

    func updateNSView(_ nsView: NSTextField, context: Context) {
        context.coordinator.parent = self
        if nsView.stringValue != text {
            nsView.stringValue = text
        }

        if context.coordinator.lastSessionId != focusSessionId {
            context.coordinator.lastSessionId = focusSessionId
            DispatchQueue.main.async {
                if let win = nsView.window {
                    if !win.isKeyWindow { win.makeKey() }
                    win.makeFirstResponder(nsView)
                }
            }
        }
    }

    final class Coordinator: NSObject, NSTextFieldDelegate {
        var parent: DynamicIslandSearchField
        var lastSessionId: UUID? = nil

        init(_ parent: DynamicIslandSearchField) {
            self.parent = parent
        }

        func controlTextDidBeginEditing(_ obj: Notification) {
            DispatchQueue.main.async {
                self.parent.isFocused = true
            }
        }

        func controlTextDidEndEditing(_ obj: Notification) {
            DispatchQueue.main.async {
                self.parent.isFocused = false
            }
        }

        func controlTextDidChange(_ obj: Notification) {
            guard let field = obj.object as? NSTextField else { return }
            let newVal = field.stringValue
            AccessibilityAutofillPanelManager.shared.isNavigatedInList = false
            AccessibilityAutofillPanelManager.shared.currentSearchIsEmpty = newVal.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            if self.parent.text != newVal {
                DispatchQueue.main.async {
                    self.parent.text = newVal
                }
            }
        }

        func control(_ control: NSControl, textView: NSTextView, doCommandBy commandSelector: Selector) -> Bool {
            if commandSelector == #selector(NSResponder.moveUp(_:)) {
                parent.onMoveUp()
                return true
            }
            if commandSelector == #selector(NSResponder.moveDown(_:)) {
                parent.onMoveDown()
                return true
            }
            if commandSelector == #selector(NSResponder.moveLeft(_:)) {
                let manager = AccessibilityAutofillPanelManager.shared
                if manager.currentSearchIsEmpty || manager.isNavigatedInList {
                    parent.onMoveLeft()
                    return true
                }
                return false
            }
            if commandSelector == #selector(NSResponder.moveRight(_:)) {
                let manager = AccessibilityAutofillPanelManager.shared
                if manager.currentSearchIsEmpty || manager.isNavigatedInList {
                    parent.onMoveRight()
                    return true
                }
                return false
            }
            if commandSelector == #selector(NSResponder.insertNewline(_:)) ||
                commandSelector == #selector(NSResponder.insertNewlineIgnoringFieldEditor(_:)) {
                parent.onSubmit()
                return true
            }
            if commandSelector == #selector(NSResponder.cancelOperation(_:)) {
                parent.onEscape()
                return true
            }
            return false
        }
    }
}

// MARK: - SwiftUI Overlay Popup View (Adaptive & Resizable Dynamic Island)

public struct AccessibilityAutofillPopupView: View {
    @ObservedObject private var autofillService = AccessibilityAutofillService.shared
    @ObservedObject private var vaultStore = VaultStore.shared
    @ObservedObject private var panelManager = AccessibilityAutofillPanelManager.shared

    @State private var searchText: String = ""
    @State private var isSearchFocused: Bool = false
    @State private var selectedIndex: Int = 0
    @State private var unlockPassword: String = ""
    @State private var unlockError: String? = nil
    @State private var isUnlocking: Bool = false
    @State private var revealedPasswords: Set<String> = []
    @State private var totpTick: Int = 0
    @State private var copiedFeedback: String? = nil

    private let islandRadius: CGFloat = 28

    public init() {}

    private var targetAppName: String {
        autofillService.currentTargetApp?.localizedName ??
        autofillService.currentContext?.appName ??
        "Active App"
    }

    private var targetDomain: String? {
        autofillService.currentContext?.activeDomain
    }

    private var filteredItems: [VaultItem] {
        let all = vaultStore.items.filter { !$0.trashed }
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty {
            return all
        }
        let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        let matching = all.filter { item in
            let title = item.title.lowercased()
            let username = item.username?.lowercased() ?? ""
            let urls = item.urls.map { $0.lowercased() }
            let tags = item.tags.map { $0.lowercased() }
            return terms.allSatisfy { term in
                title.contains(term) ||
                username.contains(term) ||
                urls.contains { $0.contains(term) } ||
                tags.contains { $0.contains(term) }
            }
        }

        let queryLower = trimmed.lowercased()
        return matching.sorted { a, b in
            let aStarts = a.title.lowercased().hasPrefix(queryLower)
            let bStarts = b.title.lowercased().hasPrefix(queryLower)
            if aStarts != bStarts { return aStarts }
            if a.favorite != b.favorite { return a.favorite }
            return a.title.localizedCaseInsensitiveCompare(b.title) == .orderedAscending
        }
    }

    private var displayedSuggestions: [VaultItem] {
        if !searchText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            return []
        }
        return autofillService.smartSuggestions
    }

    private var displayedOthers: [VaultItem] {
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty {
            return filteredItems.filter { item in !displayedSuggestions.contains(where: { $0.id == item.id }) }
        }
        return filteredItems
    }

    private var visibleOrderedItems: [VaultItem] {
        displayedSuggestions + displayedOthers
    }

    private var selectedItem: VaultItem? {
        let ordered = visibleOrderedItems
        if ordered.indices.contains(selectedIndex) {
            return ordered[selectedIndex]
        }
        return ordered.first
    }

    private var smartCalculatedHeight: CGFloat {
        if !vaultStore.isUnlocked {
            return QuickAutofillLayoutMetrics.lockedHeight
        }
        let totalVisible = visibleOrderedItems.count
        if totalVisible == 0 {
            return 410
        }
        if totalVisible == 1 {
            return 460
        }
        return QuickAutofillLayoutMetrics.defaultCompactHeight
    }

    public var body: some View {
        GeometryReader { geo in
            let size = geo.size
            ZStack {
                // Unified full-capsule frosted glass backdrop fading linearly from pure OLED black at top
                // into clear translucent Liquid Glass at the bottom.
                DynamicIslandGlassBackdrop()

                LinearGradient(
                    stops: [
                        .init(color: .black, location: 0.0),
                        .init(color: .black, location: 0.56),
                        .init(color: Color.black.opacity(0.08), location: 1.0)
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )

                VStack(spacing: 0) {
                    blackDynamicIslandHeader(panelSize: size)

                    if !vaultStore.isUnlocked {
                        lockedVaultView
                            .frame(maxWidth: 420)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else {
                        searchAndContentView(panelSize: size)
                    }
                }
                .overlay(alignment: .bottom) {
                    footerBar(panelWidth: size.width)
                }
            }
            .frame(width: size.width, height: size.height)
            .overlay(alignment: .bottomTrailing) {
                resizeCornerGrip
                    .padding(.trailing, 7)
                    .padding(.bottom, 5)
                    .allowsHitTesting(false)
            }
            .clipShape(RoundedRectangle(cornerRadius: islandRadius, style: .continuous))
        }
        .environment(\.colorScheme, .dark)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .onChange(of: smartCalculatedHeight) { _, newH in
            AccessibilityAutofillPanelManager.shared.updateHeight(newH)
        }
        .onChange(of: autofillService.panelSessionId) { _, _ in
            searchText = ""
            selectedIndex = 0
            panelManager.currentSearchIsEmpty = true
            panelManager.isNavigatedInList = false
            AccessibilityAutofillPanelManager.shared.updateHeight(smartCalculatedHeight)
        }
        .onChange(of: searchText) { _, newSearch in
            selectedIndex = 0
            panelManager.currentSearchIsEmpty = newSearch.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        }
        .onAppear {
            panelManager.onMoveSelection = { direction in
                moveSelection(direction: direction)
            }
            panelManager.onActivateSelection = {
                if let item = selectedItem {
                    autofillService.performAutofill(item: item, mode: .all)
                }
            }
            panelManager.onOpenKloakAllItems = {
                openKloakToSelectedCredential(preferLoginsTab: false)
            }
            AccessibilityAutofillPanelManager.shared.updateHeight(smartCalculatedHeight)
        }
        .onExitCommand {
            dismissToTargetApp()
        }
        .onReceive(Timer.publish(every: 1.0, on: .main, in: .common).autoconnect()) { _ in
            totpTick &+= 1
            autofillService.checkAccessibilityPermission()
        }
    }

    private func moveSelection(direction: QuickAutofillMoveDirection) {
        let total = visibleOrderedItems.count
        guard total > 0 else { return }
        panelManager.isNavigatedInList = true

        let cols = max(1, layoutConfiguration(for: panelManager.currentSize).columnCount)
        let current = min(max(0, selectedIndex), total - 1)
        let nextIndex: Int

        switch direction {
        case .left:
            nextIndex = (current - 1 + total) % total
        case .right:
            nextIndex = (current + 1) % total
        case .up, .down:
            if cols <= 1 {
                nextIndex = direction == .down ? (current + 1) % total : (current - 1 + total) % total
            } else {
                let sugCount = displayedSuggestions.count
                let othCount = displayedOthers.count
                let step = direction == .down ? 1 : -1

                // Build unified 2-section coordinate navigation so up/down tracks column alignment cleanly
                if current < sugCount {
                    let row = current / cols
                    let col = current % cols
                    let totalRows = (sugCount + cols - 1) / cols
                    let targetRow = row + step
                    if targetRow >= 0 && targetRow < totalRows {
                        nextIndex = min(sugCount - 1, targetRow * cols + col)
                    } else if step > 0 && othCount > 0 {
                        nextIndex = sugCount + min(othCount - 1, col)
                    } else if step < 0 && othCount > 0 {
                        let lastOthRows = (othCount + cols - 1) / cols
                        nextIndex = sugCount + min(othCount - 1, (lastOthRows - 1) * cols + col)
                    } else {
                        nextIndex = direction == .down ? (current + 1) % total : (current - 1 + total) % total
                    }
                } else {
                    let localIdx = current - sugCount
                    let row = localIdx / cols
                    let col = localIdx % cols
                    let totalRows = max(1, (othCount + cols - 1) / cols)
                    let targetRow = row + step
                    if targetRow >= 0 && targetRow < totalRows {
                        nextIndex = sugCount + min(othCount - 1, targetRow * cols + col)
                    } else if step < 0 && sugCount > 0 {
                        let lastSugRows = (sugCount + cols - 1) / cols
                        nextIndex = min(sugCount - 1, (lastSugRows - 1) * cols + col)
                    } else if step > 0 && sugCount > 0 {
                        nextIndex = min(sugCount - 1, col)
                    } else {
                        nextIndex = direction == .down ? (current + 1) % total : (current - 1 + total) % total
                    }
                }
            }
        }

        withAnimation(.easeOut(duration: 0.14)) {
            selectedIndex = nextIndex
        }
    }

    private func openKloakToSelectedCredential(preferLoginsTab: Bool) {
        let targetItemId = selectedItem?.id
        autofillService.hidePanel()
        VaultStore.shared.requestOpenCredential(id: targetItemId, preferLoginsTab: preferLoginsTab)
        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)
        if let mainWin = WindowSizeManager.shared.mainWindow
            ?? WindowSizeManager.shared.currentWindow
            ?? NSApp.windows.first(where: {
                !($0 is NSPanel) &&
                $0.canBecomeMain &&
                $0.className != "_NSMenuBarExtraWindow" &&
                !$0.className.contains("StatusBar") &&
                !$0.className.contains("MenuBar")
            }) {
            if mainWin.isMiniaturized {
                mainWin.deminiaturize(nil)
            }
            mainWin.tabbingMode = .disallowed
            mainWin.makeKeyAndOrderFront(nil)
        }
    }

    private func dismissToTargetApp() {
        autofillService.hidePanel()
        if let target = autofillService.currentTargetApp {
            target.activate()
        }
    }

    // Subtle visual indicator showing the user they can resize from the bottom-right corner
    private var resizeCornerGrip: some View {
        Path { p in
            p.move(to: CGPoint(x: 3, y: 11))
            p.addLine(to: CGPoint(x: 11, y: 3))
            p.move(to: CGPoint(x: 7, y: 11))
            p.addLine(to: CGPoint(x: 11, y: 7))
        }
        .stroke(Color.white.opacity(0.26), style: StrokeStyle(lineWidth: 1.1, lineCap: .round))
        .frame(width: 12, height: 12)
    }

    // MARK: - Above Part: Pitch Black Dynamic Island Crown

    @ViewBuilder
    private func blackDynamicIslandHeader(panelSize: CGSize) -> some View {
        VStack(spacing: 6) {
            Capsule()
                .fill(Color.white.opacity(0.18))
                .frame(width: 40, height: 3.5)
                .padding(.top, 7)

            HStack(spacing: 10) {
                KloakLogoView(size: 28, glow: true)

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 5) {
                        Text("Kloak")
                            .font(.system(size: 12.5, weight: .bold, design: .rounded))
                            .foregroundColor(.white)

                        Circle()
                            .fill(LiquidGlassTheme.emeraldAccent)
                            .frame(width: 5, height: 5)

                        Text(targetAppName)
                            .font(.system(size: 11.5, weight: .semibold))
                            .foregroundColor(Color.white.opacity(0.88))
                            .lineLimit(1)
                    }

                    if let domain = targetDomain, !domain.isEmpty {
                        Text(domain)
                            .font(.system(size: 10, weight: .medium))
                            .foregroundColor(Color.white.opacity(0.55))
                            .lineLimit(1)
                    } else if let role = autofillService.focusedFieldRole {
                        Text("Field: \(role.replacingOccurrences(of: "AX", with: ""))")
                            .font(.system(size: 9.5, weight: .medium))
                            .foregroundColor(Color.white.opacity(0.55))
                            .lineLimit(1)
                    } else {
                        Text("All-App Quick Autofill")
                            .font(.system(size: 9.5, weight: .medium))
                            .foregroundColor(Color.white.opacity(0.50))
                    }
                }

                Spacer()

                if panelManager.hasCustomSize {
                    Button(action: {
                        panelManager.resetToCompactSize()
                    }) {
                        Image(systemName: "arrow.down.right.and.arrow.up.left")
                            .font(.system(size: 9.5, weight: .bold))
                            .foregroundColor(.white.opacity(0.72))
                            .frame(width: 24, height: 24)
                            .background(Color.white.opacity(0.10))
                            .clipShape(Circle())
                    }
                    .buttonStyle(.plain)
                    .help("Reset popup size (⌘0)")
                }

                if vaultStore.isUnlocked {
                    let matchCount = displayedSuggestions.count
                    if matchCount > 0 && searchText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                        Text("\(matchCount) match\(matchCount == 1 ? "" : "es")")
                            .font(.system(size: 9.5, weight: .bold))
                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                            .padding(.horizontal, 7)
                            .padding(.vertical, 3)
                            .background(LiquidGlassTheme.emeraldAccent.opacity(0.16))
                            .clipShape(Capsule())
                    }
                }

                Button(action: dismissToTargetApp) {
                    Image(systemName: "xmark")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundColor(.white.opacity(0.65))
                        .frame(width: 24, height: 24)
                        .background(Color.white.opacity(0.12))
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)
                .help("Close (Esc)")
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 10)
        }
    }

    // MARK: - Adaptive Layout Computation

    private func layoutConfiguration(for size: CGSize) -> (
        showRightDetailPanel: Bool,
        cardExpansion: CGFloat,
        columnCount: Int,
        listPaneWidth: CGFloat
    ) {
        let rightDetail = panelManager.isDetailInspectorVisible(for: size)
        let rawProgress = (size.height - QuickAutofillLayoutMetrics.defaultCompactHeight) /
            max(1, QuickAutofillLayoutMetrics.verticalSplitHeightThreshold - QuickAutofillLayoutMetrics.defaultCompactHeight)
        let cardExpansion = min(1.0, max(0.0, rawProgress))

        let availableListWidth: CGFloat = rightDetail
            ? (size.width >= 960 ? max(380, size.width * 0.50) : max(292, min(338, size.width * 0.43)))
            : size.width

        // Horizontal expansion shows multiple columns of password cards simultaneously when Details is collapsed;
        // keeps stacked single-column cards cleanly alongside the right Details Pane unless widened ultra-wide.
        let minCardColumnWidth: CGFloat = cardExpansion > 0.35 ? 275 : 245
        let cols: Int = {
            if availableListWidth >= 880 {
                return max(3, Int((availableListWidth - 28) / minCardColumnWidth))
            }
            if availableListWidth >= 520 {
                return 2
            }
            return 1
        }()

        return (rightDetail, cardExpansion, cols, availableListWidth)
    }

    // MARK: - Search & Adaptive Content Area

    @ViewBuilder
    private func searchAndContentView(panelSize: CGSize) -> some View {
        let config = layoutConfiguration(for: panelSize)
        let isDetailsOpen = config.showRightDetailPanel

        VStack(spacing: 10) {
            // Search Row: Clean iOS Spotlight-style Search Pill + Details Sidebar Toggle on the right
            HStack(spacing: 8) {
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundColor(isSearchFocused ? LiquidGlassTheme.primaryAccent : Color.white.opacity(0.55))

                    DynamicIslandSearchField(
                        text: $searchText,
                        isFocused: $isSearchFocused,
                        focusSessionId: autofillService.panelSessionId,
                        placeholder: "Search accounts, emails, or URLs...",
                        onMoveUp: {
                            moveSelection(direction: .up)
                        },
                        onMoveDown: {
                            moveSelection(direction: .down)
                        },
                        onMoveLeft: {
                            moveSelection(direction: .left)
                        },
                        onMoveRight: {
                            moveSelection(direction: .right)
                        },
                        onSubmit: {
                            if let item = selectedItem {
                                autofillService.performAutofill(item: item, mode: .all)
                            }
                        },
                        onEscape: {
                            if !searchText.isEmpty {
                                searchText = ""
                            } else {
                                dismissToTargetApp()
                            }
                        }
                    )
                    .frame(height: 20)

                    if !searchText.isEmpty {
                        Text("\(filteredItems.count)")
                            .font(.system(size: 10, weight: .semibold, design: .monospaced))
                            .foregroundColor(.white.opacity(0.55))

                        Button(action: { searchText = "" }) {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 12))
                                .foregroundColor(.white.opacity(0.55))
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 12)
                .frame(height: 36)
                .background(Color.white.opacity(isSearchFocused ? 0.11 : 0.08))
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))

                Button(action: {
                    panelManager.toggleInspector()
                }) {
                    Image(systemName: "sidebar.right")
                        .symbolVariant(isDetailsOpen ? .fill : .none)
                        .font(.system(size: 13.5, weight: .semibold))
                        .foregroundColor(isDetailsOpen ? .white : .white.opacity(0.76))
                        .frame(width: 36, height: 36)
                        .background(
                            isDetailsOpen
                                ? LiquidGlassTheme.primaryAccent.opacity(0.36)
                                : Color.white.opacity(0.08)
                        )
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                }
                .buttonStyle(.plain)
                .help(isDetailsOpen ? "Hide Details Sidebar" : "Show Details Sidebar")
            }
            .padding(.horizontal, 14)
            .padding(.top, 10)

            if !autofillService.isAccessibilityTrusted {
                accessibilityNoticeBanner
            }

            if config.showRightDetailPanel {
                HStack(spacing: 0) {
                    credentialListScrollView(
                        columnCount: config.columnCount,
                        cardExpansion: config.cardExpansion
                    )
                    .frame(width: config.listPaneWidth)

                    Rectangle()
                        .fill(Color.white.opacity(0.06))
                        .frame(width: 0.5)

                    detailInspectorPane(for: selectedItem)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .clipped()
                        .transition(
                            .asymmetric(
                                insertion: .move(edge: .trailing).combined(with: .opacity),
                                removal: .move(edge: .trailing).combined(with: .opacity)
                            )
                        )
                }
            } else {
                credentialListScrollView(
                    columnCount: config.columnCount,
                    cardExpansion: config.cardExpansion
                )
            }
        }
        .animation(.spring(response: 0.22, dampingFraction: 0.88), value: config.showRightDetailPanel)
        .animation(.spring(response: 0.22, dampingFraction: 0.88), value: selectedItem?.id)
        .animation(.easeOut(duration: 0.16), value: config.columnCount)
    }

    @ViewBuilder
    private func credentialListScrollView(columnCount: Int, cardExpansion: CGFloat) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 10) {
                    let suggestions = displayedSuggestions
                    let others = displayedOthers
                    let ordered = visibleOrderedItems
                    let selectedId = ordered.indices.contains(selectedIndex) ? ordered[selectedIndex].id : nil

                    if !suggestions.isEmpty {
                        VStack(alignment: .leading, spacing: 6) {
                            HStack(spacing: 5) {
                                Image(systemName: "sparkles")
                                    .font(.system(size: 10, weight: .bold))
                                    .foregroundColor(LiquidGlassTheme.purpleAccent)
                                Text("MATCHED FOR \(targetAppName.uppercased())")
                                    .font(.system(size: 10, weight: .bold))
                                    .foregroundColor(Color.white.opacity(0.65))
                            }
                            .padding(.horizontal, 4)

                            credentialGridSection(
                                items: suggestions,
                                columnCount: columnCount,
                                selectedId: selectedId,
                                isHighlighted: true,
                                cardExpansion: cardExpansion
                            )
                        }
                    }

                    if !others.isEmpty {
                        VStack(alignment: .leading, spacing: 6) {
                            HStack {
                                Text(searchText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                                    ? (suggestions.isEmpty ? "ALL ACCOUNTS (\(others.count))" : "OTHER ACCOUNTS (\(others.count))")
                                    : "SEARCH RESULTS (\(others.count))")
                                    .font(.system(size: 10, weight: .bold))
                                    .foregroundColor(Color.white.opacity(0.55))
                                Spacer()
                            }
                            .padding(.horizontal, 4)
                            .padding(.top, suggestions.isEmpty ? 0 : 4)

                            credentialGridSection(
                                items: others,
                                columnCount: columnCount,
                                selectedId: selectedId,
                                isHighlighted: false,
                                cardExpansion: cardExpansion
                            )
                        }
                    }

                    if suggestions.isEmpty && others.isEmpty {
                        emptyStateView
                    }
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 64)
            }
            .onChange(of: selectedIndex) { _, newIdx in
                let ordered = visibleOrderedItems
                if ordered.indices.contains(newIdx) {
                    withAnimation(.easeOut(duration: 0.14)) {
                        proxy.scrollTo(ordered[newIdx].id, anchor: .center)
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func credentialGridSection(
        items: [VaultItem],
        columnCount: Int,
        selectedId: String?,
        isHighlighted: Bool,
        cardExpansion: CGFloat
    ) -> some View {
        let cols = max(1, columnCount)
        if cols == 1 {
            LazyVStack(spacing: 8) {
                ForEach(items) { item in
                    autofillItemCard(
                        item,
                        isHighlighted: isHighlighted,
                        isSelected: item.id == selectedId,
                        expansion: cardExpansion
                    )
                    .id(item.id)
                }
            }
        } else {
            let rows: [[VaultItem]] = stride(from: 0, to: items.count, by: cols).map { start in
                Array(items[start..<min(start + cols, items.count)])
            }
            Grid(alignment: .topLeading, horizontalSpacing: 9, verticalSpacing: 8) {
                ForEach(rows, id: \.first!.id) { rowItems in
                    GridRow(alignment: .top) {
                        ForEach(rowItems) { item in
                            autofillItemCard(
                                item,
                                isHighlighted: isHighlighted,
                                isSelected: item.id == selectedId,
                                expansion: cardExpansion
                            )
                            .id(item.id)
                        }
                        if rowItems.count < cols {
                            ForEach(0..<(cols - rowItems.count), id: \.self) { _ in
                                Color.clear
                                    .frame(maxWidth: .infinity)
                                    .gridCellUnsizedAxes([.vertical])
                            }
                        }
                    }
                }
            }
        }
    }

    // MARK: - Individual Item Glass Bento Card (Scales smoothly with vertical expansion)

    @ViewBuilder
    private func autofillItemCard(
        _ item: VaultItem,
        isHighlighted: Bool,
        isSelected: Bool,
        expansion: CGFloat
    ) -> some View {
        let _ = totpTick // refresh live TOTP countdown once per second
        let horizontalPadding = 10.5 + (expansion * 1.5)
        let verticalPadding = 10 + (expansion * 3.5)
        let faviconSize = 26 + (expansion * 5)
        let titleFontSize = 12.5 + (expansion * 1.2)

        VStack(spacing: 7 + (expansion * 2)) {
            // Bento Header Compartment
            HStack(spacing: 8 + (expansion * 1.5)) {
                FaviconView(urls: item.urls, title: item.title, itemType: item.type, size: faviconSize)

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Text(item.title)
                            .font(.system(size: titleFontSize, weight: .bold))
                            .foregroundColor(.white)
                            .lineLimit(1)
                            .minimumScaleFactor(0.85)
                            .layoutPriority(1)

                        if item.favorite {
                            Image(systemName: "star.fill")
                                .font(.system(size: 9))
                                .foregroundColor(LiquidGlassTheme.amberAccent)
                        }
                    }

                    if let domain = item.urls.first {
                        let cleanHost = domain.replacingOccurrences(of: "https://", with: "")
                            .replacingOccurrences(of: "http://", with: "")
                            .components(separatedBy: "/").first ?? ""
                        Text(cleanHost)
                            .font(.system(size: 10 + (expansion * 0.8)))
                            .foregroundColor(Color.white.opacity(0.58))
                            .lineLimit(1)
                    } else if let user = item.username, !user.isEmpty {
                        Text(user)
                            .font(.system(size: 10 + (expansion * 0.8)))
                            .foregroundColor(Color.white.opacity(0.58))
                            .lineLimit(1)
                    }
                }

                Spacer(minLength: 4)

                // Primary 1-Click Master Fill All
                Button(action: {
                    autofillService.performAutofill(item: item, mode: .all)
                }) {
                    HStack(spacing: 4) {
                        Image(systemName: "bolt.fill")
                            .font(.system(size: 9))
                        Text("Fill All")
                            .font(.system(size: 10.5, weight: .bold))
                    }
                    .fixedSize(horizontal: true, vertical: false)
                    .padding(.horizontal, 9.5)
                    .padding(.vertical, 4.5)
                    .background(
                        LinearGradient(
                            colors: [LiquidGlassTheme.purpleAccent, LiquidGlassTheme.primaryAccent],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .foregroundColor(.white)
                    .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }

            // Horizontal Bento Compartments (User, Password, 2FA Code, Recovery)
            VStack(spacing: 5 + (expansion * 1.5)) {
                if let user = item.username, !user.isEmpty {
                    bentoCompartmentRow(
                        label: "USER",
                        value: user,
                        isMono: false,
                        expansion: expansion,
                        onFill: { autofillService.performAutofill(item: item, mode: .usernameOnly) },
                        onCopy: { copyString(user, label: "Username copied") }
                    )
                }

                if let pass = item.password, !pass.isEmpty {
                    let isRevealed = revealedPasswords.contains(item.id)
                    bentoCompartmentRow(
                        label: "PASS",
                        value: isRevealed ? pass : "••••••••",
                        isMono: true,
                        expansion: expansion,
                        revealAction: {
                            if isRevealed { revealedPasswords.remove(item.id) }
                            else { revealedPasswords.insert(item.id) }
                        },
                        isRevealed: isRevealed,
                        onFill: { autofillService.performAutofill(item: item, mode: .passwordOnly) },
                        onCopy: { copyString(pass, label: "Password copied") }
                    )
                }

                if let secret = item.totpSecret, !secret.isEmpty {
                    if let totp = TOTPEngine.shared.generate(secretBase32: secret) {
                        bentoTotpRow(
                            code: totp.token,
                            remainingSeconds: totp.secondsRemaining,
                            expansion: expansion,
                            onFill: { autofillService.performAutofill(item: item, mode: .totpOnly) },
                            onCopy: { copyString(totp.token, label: "2FA code copied") }
                        )
                    }
                }

                if item.isRecoveryCode || item.recoveryCodesCount > 0 {
                    bentoRecoveryCodesRow(item: item)
                }
            }

            // Optional non-recovery note snippet when card size expands vertically
            if expansion > 0.35,
               let notes = item.notes?.trimmingCharacters(in: .whitespacesAndNewlines),
               !notes.isEmpty,
               !item.isRecoveryCode {
                HStack(spacing: 6) {
                    Text(notes)
                        .font(.system(size: 9.5))
                        .foregroundColor(.white.opacity(0.52))
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer()
                }
            }
        }
        .padding(.horizontal, horizontalPadding)
        .padding(.vertical, verticalPadding)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(
            RoundedRectangle(cornerRadius: 16 + (expansion * 2), style: .continuous)
                .fill(
                    isSelected
                        ? AnyShapeStyle(
                            LinearGradient(
                                colors: [
                                    Color.white.opacity(0.15),
                                    LiquidGlassTheme.primaryAccent.opacity(0.18)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        : AnyShapeStyle(Color.white.opacity(isHighlighted ? 0.085 : 0.055))
                )
        )
        .contentShape(RoundedRectangle(cornerRadius: 16 + (expansion * 2), style: .continuous))
        .onTapGesture {
            panelManager.isNavigatedInList = true
            NSApp.keyWindow?.makeFirstResponder(NSApp.keyWindow)
            if let idx = visibleOrderedItems.firstIndex(where: { $0.id == item.id }) {
                withAnimation(.easeOut(duration: 0.14)) {
                    selectedIndex = idx
                }
            }
        }
    }

    @ViewBuilder
    private func bentoCompartmentRow(
        label: String,
        value: String,
        isMono: Bool,
        expansion: CGFloat = 0,
        revealAction: (() -> Void)? = nil,
        isRevealed: Bool = false,
        onFill: @escaping () -> Void,
        onCopy: @escaping () -> Void
    ) -> some View {
        HStack(spacing: 6) {
            Text(label)
                .font(.system(size: 8.5, weight: .bold))
                .foregroundColor(Color.white.opacity(0.50))
                .frame(width: 34, alignment: .leading)

            Text(value)
                .font(isMono
                    ? .system(size: 11.5 + (expansion * 0.8), weight: .medium, design: .monospaced)
                    : .system(size: 11.5 + (expansion * 0.8)))
                .foregroundColor(.white)
                .lineLimit(1)
                .minimumScaleFactor((revealAction != nil && !isRevealed) ? 0.75 : 1.0)
                .truncationMode((revealAction != nil && !isRevealed) ? .tail : .middle)

            Spacer()

            if let rev = revealAction {
                Button(action: rev) {
                    Image(systemName: isRevealed ? "eye.slash" : "eye")
                        .font(.system(size: 10.5))
                        .foregroundColor(.white.opacity(0.6))
                }
                .buttonStyle(.plain)
            }

            Button(action: onFill) {
                Text("⚡ Fill")
                    .font(.system(size: 9.5, weight: .semibold))
                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                    .fixedSize(horizontal: true, vertical: false)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2.5)
                    .background(LiquidGlassTheme.primaryAccent.opacity(0.15))
                    .clipShape(Capsule())
            }
            .buttonStyle(.plain)

            Button(action: onCopy) {
                Image(systemName: "doc.on.doc")
                    .font(.system(size: 10))
                    .foregroundColor(.white.opacity(0.6))
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6 + (expansion * 1.5))
        .background(Color.black.opacity(0.28))
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    @ViewBuilder
    private func bentoTotpRow(
        code: String,
        remainingSeconds: Int,
        expansion: CGFloat = 0,
        onFill: @escaping () -> Void,
        onCopy: @escaping () -> Void
    ) -> some View {
        HStack(spacing: 6) {
            Text("2FA Code")
                .font(.system(size: 8, weight: .bold))
                .foregroundColor(LiquidGlassTheme.amberAccent)
                .padding(.horizontal, 5)
                .padding(.vertical, 2)
                .background(LiquidGlassTheme.amberAccent.opacity(0.14))
                .clipShape(RoundedRectangle(cornerRadius: 4))

            Text(code)
                .font(.system(size: 12 + (expansion * 1), weight: .bold, design: .monospaced))
                .foregroundColor(LiquidGlassTheme.amberAccent)

            Text("\(remainingSeconds)s")
                .font(.system(size: 9.5, weight: .medium, design: .monospaced))
                .foregroundColor(.white.opacity(0.6))

            Spacer()

            Button(action: onFill) {
                Text("⚡ Fill")
                    .font(.system(size: 9.5, weight: .semibold))
                    .foregroundColor(LiquidGlassTheme.amberAccent)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2.5)
                    .background(LiquidGlassTheme.amberAccent.opacity(0.15))
                    .clipShape(Capsule())
            }
            .buttonStyle(.plain)

            Button(action: onCopy) {
                Image(systemName: "doc.on.doc")
                    .font(.system(size: 10))
                    .foregroundColor(.white.opacity(0.6))
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6 + (expansion * 1.5))
        .background(Color.black.opacity(0.28))
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    @ViewBuilder
    private func bentoRecoveryCodesRow(item: VaultItem) -> some View {
        let codes = item.recoveryCodesList
        let nextIndex = codes.indices.first(where: { !item.usedRecoveryCodes.contains($0) }) ?? 0
        let nextCode = codes.indices.contains(nextIndex) ? codes[nextIndex] : ""
        let isAllUsed = !codes.isEmpty && item.usedRecoveryCodes.count >= codes.count

        HStack(spacing: 6) {
            Text("2FA REC")
                .font(.system(size: 8, weight: .bold))
                .foregroundColor(LiquidGlassTheme.emeraldAccent)
                .padding(.horizontal, 5)
                .padding(.vertical, 2)
                .background(LiquidGlassTheme.emeraldAccent.opacity(0.14))
                .clipShape(RoundedRectangle(cornerRadius: 4))

            if !nextCode.isEmpty && !isAllUsed {
                Text("#\(nextIndex + 1): \(nextCode)")
                    .font(.system(size: 11, weight: .medium, design: .monospaced))
                    .foregroundColor(.white)
                    .lineLimit(1)
            } else {
                Text(isAllUsed ? "All codes used" : "Recovery codes")
                    .font(.system(size: 11))
                    .foregroundColor(.white.opacity(0.6))
            }

            Spacer()

            if !nextCode.isEmpty && !isAllUsed {
                Button(action: {
                    VaultStore.shared.toggleRecoveryCodeUsed(itemId: item.id, index: nextIndex)
                }) {
                    Image(systemName: "checkmark.circle")
                        .font(.system(size: 11.5))
                        .foregroundColor(LiquidGlassTheme.emeraldAccent)
                }
                .buttonStyle(.plain)
                .help("Mark code as used")

                Button(action: {
                    copyString(nextCode, label: "Recovery code copied")
                    VaultStore.shared.toggleRecoveryCodeUsed(itemId: item.id, index: nextIndex)
                }) {
                    Text("⚡ Fill")
                        .font(.system(size: 9.5, weight: .bold))
                        .foregroundColor(LiquidGlassTheme.emeraldAccent)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2.5)
                        .background(LiquidGlassTheme.emeraldAccent.opacity(0.15))
                        .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6)
        .background(Color.black.opacity(0.28))
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    // MARK: - Detailed Credential Inspector Panel (Bottom-Stacked or Right Split)

    @ViewBuilder
    private func detailInspectorPane(for item: VaultItem?) -> some View {
        let _ = totpTick
        ZStack {
            if let item = item {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                    // Inspector Header (Title gets full priority; badges scroll smoothly below)
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(alignment: .center, spacing: 11) {
                            FaviconView(urls: item.urls, title: item.title, itemType: item.type, size: 36)

                            HStack(spacing: 5) {
                                Text(item.title)
                                    .font(.system(size: 15.5, weight: .bold))
                                    .foregroundColor(.white)
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.82)
                                    .layoutPriority(1)

                                if item.favorite {
                                    Image(systemName: "star.fill")
                                        .font(.system(size: 10.5))
                                        .foregroundColor(LiquidGlassTheme.amberAccent)
                                }
                            }

                            Spacer(minLength: 6)

                            Button(action: {
                                autofillService.performAutofill(item: item, mode: .all)
                            }) {
                                HStack(spacing: 4) {
                                    Image(systemName: "bolt.fill")
                                        .font(.system(size: 9.5))
                                    Text("Fill All")
                                        .font(.system(size: 11, weight: .bold))
                                }
                                .fixedSize(horizontal: true, vertical: false)
                                .padding(.horizontal, 11)
                                .padding(.vertical, 6)
                                .background(
                                    LinearGradient(
                                        colors: [LiquidGlassTheme.purpleAccent, LiquidGlassTheme.primaryAccent],
                                        startPoint: .topLeading,
                                        endPoint: .bottomTrailing
                                    )
                                )
                                .foregroundColor(.white)
                                .clipShape(Capsule())
                            }
                            .buttonStyle(.plain)
                        }

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 5) {
                                Text(item.type.displayName)
                                    .font(.system(size: 9.5, weight: .semibold))
                                    .foregroundColor(.white.opacity(0.75))
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 2.5)
                                    .background(Color.white.opacity(0.08))
                                    .clipShape(Capsule())

                                if let folder = item.currentFolder(in: vaultStore.folders),
                                   !folder.name.lowercased().contains("bitwarden") {
                                    HStack(spacing: 3) {
                                        Image(systemName: "folder.fill")
                                            .font(.system(size: 8.5))
                                        Text(folder.name)
                                    }
                                    .font(.system(size: 9.5, weight: .semibold))
                                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 2.5)
                                    .background(LiquidGlassTheme.primaryAccent.opacity(0.16))
                                    .clipShape(Capsule())
                                }

                                if let tree = DomainTreeService.shared.connectedTree(for: item) {
                                    HStack(spacing: 3) {
                                        Image(systemName: "point.3.connected.trianglepath.dotted")
                                            .font(.system(size: 8.5))
                                        Text(tree.displayName)
                                    }
                                    .font(.system(size: 9.5, weight: .semibold))
                                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 2.5)
                                    .background(LiquidGlassTheme.primaryAccent.opacity(0.16))
                                    .clipShape(Capsule())
                                }
                            }
                        }
                    }

                    // Detailed Fields Group (Clean iOS Inset Compartments)
                    VStack(spacing: 8) {
                        if let user = item.username, !user.isEmpty {
                            detailFieldRow(
                                icon: "person.fill",
                                label: "USERNAME / EMAIL",
                                value: user,
                                isMono: false,
                                onFill: { autofillService.performAutofill(item: item, mode: .usernameOnly) },
                                onCopy: { copyString(user, label: "Username copied") }
                            )
                        }

                        if let pass = item.password, !pass.isEmpty {
                            let isRevealed = revealedPasswords.contains(item.id)
                            let strength = passwordHealthLabel(pass)
                            detailFieldRow(
                                icon: "key.fill",
                                label: "PASSWORD",
                                value: isRevealed ? pass : "••••••••",
                                isMono: true,
                                badgeText: strength.label,
                                badgeColor: strength.color,
                                revealAction: {
                                    if isRevealed { revealedPasswords.remove(item.id) }
                                    else { revealedPasswords.insert(item.id) }
                                },
                                isRevealed: isRevealed,
                                onFill: { autofillService.performAutofill(item: item, mode: .passwordOnly) },
                                onCopy: { copyString(pass, label: "Password copied") }
                            )
                        }

                        // Websites / URLs (Clickable blue links matching ItemDetailView)
                        if !item.urls.isEmpty {
                            VStack(alignment: .leading, spacing: 5) {
                                Text("WEBSITES / URLS")
                                    .font(.system(size: 9, weight: .bold))
                                    .foregroundColor(.white.opacity(0.5))

                                ForEach(item.urls, id: \.self) { urlStr in
                                    HStack(spacing: 7) {
                                        let parsedUrl = URL(string: urlStr)
                                            ?? URL(string: "https://\(urlStr.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? urlStr)")
                                        if let destination = parsedUrl {
                                            Link(destination: destination) {
                                                HStack(spacing: 6) {
                                                    Image(systemName: "safari")
                                                        .font(.system(size: 10.5))
                                                    Text(urlStr)
                                                        .font(.system(size: 11.5))
                                                        .underline()
                                                        .lineLimit(1)
                                                        .truncationMode(.middle)
                                                }
                                                .foregroundColor(LiquidGlassTheme.primaryAccent)
                                            }
                                        } else {
                                            HStack(spacing: 6) {
                                                Image(systemName: "globe")
                                                    .font(.system(size: 10.5))
                                                Text(urlStr)
                                                    .font(.system(size: 11.5))
                                                    .lineLimit(1)
                                                    .truncationMode(.middle)
                                            }
                                            .foregroundColor(LiquidGlassTheme.primaryAccent)
                                        }

                                        Spacer()

                                        Button(action: { copyString(urlStr, label: "URL copied") }) {
                                            Image(systemName: "doc.on.doc")
                                                .font(.system(size: 10.5))
                                                .foregroundColor(.white.opacity(0.55))
                                        }
                                        .buttonStyle(.plain)
                                    }
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 7)
                                    .background(Color.white.opacity(0.06))
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                                }
                            }
                        }

                        // Authenticator (2FA) Ring matching ItemDetailView / TOTPRingView
                        if let secret = item.totpSecret, !secret.isEmpty,
                           let totp = TOTPEngine.shared.generate(secretBase32: secret) {
                            let ringColor: Color = totp.secondsRemaining <= 5
                                ? LiquidGlassTheme.roseAccent
                                : (totp.secondsRemaining <= 10 ? LiquidGlassTheme.amberAccent : LiquidGlassTheme.emeraldAccent)

                            VStack(alignment: .leading, spacing: 5) {
                                Text("AUTHENTICATOR (2FA)")
                                    .font(.system(size: 9, weight: .bold))
                                    .foregroundColor(.white.opacity(0.5))

                                HStack(spacing: 11) {
                                    ZStack {
                                        Circle()
                                            .stroke(Color.white.opacity(0.12), lineWidth: 3.5)
                                            .frame(width: 38, height: 38)
                                        Circle()
                                            .trim(from: 0, to: CGFloat(totp.secondsRemaining) / CGFloat(max(1, totp.period)))
                                            .stroke(ringColor, style: StrokeStyle(lineWidth: 3.5, lineCap: .round))
                                            .frame(width: 38, height: 38)
                                            .rotationEffect(.degrees(-90))
                                        Text("\(totp.secondsRemaining)s")
                                            .font(.system(size: 10, weight: .bold, design: .monospaced))
                                            .foregroundColor(.white)
                                    }

                                    VStack(alignment: .leading, spacing: 1.5) {
                                        Text("2FA CODE")
                                            .font(.system(size: 8.5, weight: .bold))
                                            .foregroundColor(.white.opacity(0.52))
                                            .lineLimit(1)
                                        Text(formatGroupedCode(totp.token))
                                            .font(.system(size: 20, weight: .heavy, design: .monospaced))
                                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                                            .tracking(1.4)
                                            .lineLimit(1)
                                            .minimumScaleFactor(0.72)
                                            .fixedSize(horizontal: true, vertical: false)
                                    }

                                    Spacer(minLength: 4)

                                    Button(action: {
                                        autofillService.performAutofill(item: item, mode: .totpOnly)
                                    }) {
                                        Text("⚡ Fill")
                                            .font(.system(size: 10, weight: .semibold))
                                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                                            .fixedSize(horizontal: true, vertical: false)
                                            .padding(.horizontal, 8)
                                            .padding(.vertical, 4)
                                            .background(LiquidGlassTheme.emeraldAccent.opacity(0.15))
                                            .clipShape(Capsule())
                                    }
                                    .buttonStyle(.plain)

                                    Button(action: { copyString(totp.token, label: "2FA code copied") }) {
                                        Image(systemName: "doc.on.doc")
                                            .font(.system(size: 11))
                                            .foregroundColor(.white.opacity(0.68))
                                            .padding(5.5)
                                            .background(Color.white.opacity(0.08))
                                            .clipShape(Circle())
                                    }
                                    .buttonStyle(.plain)
                                }
                                .padding(10)
                                .background(Color.white.opacity(0.06))
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            }
                        }
                    }

                    // Custom Fields
                    if let fields = item.customFields, !fields.isEmpty {
                        detailCustomFieldsSection(fields: fields)
                    }

                    // Session Expiration & Auto-Reauth (Logins)
                    if item.type == .login {
                        VStack(alignment: .leading, spacing: 5) {
                            Text("SESSION EXPIRATION & AUTO-REAUTH")
                                .font(.system(size: 9, weight: .bold))
                                .foregroundColor(.white.opacity(0.5))

                            if let policy = item.sessionPolicy, policy.enabled {
                                VStack(alignment: .leading, spacing: 5) {
                                    HStack(spacing: 6) {
                                        Image(systemName: "clock.badge.checkmark.fill")
                                            .font(.system(size: 11.5))
                                            .foregroundColor(LiquidGlassTheme.cyanAccent)
                                        Text(policy.reauthMode.displayName)
                                            .font(.system(size: 11.5, weight: .semibold))
                                            .foregroundColor(.white)
                                        Spacer()
                                        Text(policy.authMechanism.displayName)
                                            .font(.system(size: 9.5, weight: .medium))
                                            .foregroundColor(.white.opacity(0.75))
                                            .padding(.horizontal, 6)
                                            .padding(.vertical, 2)
                                            .background(Color.white.opacity(0.08))
                                            .clipShape(Capsule())
                                    }

                                    HStack(spacing: 10) {
                                        Text(policy.sessionTtlMinutes > 0 ? "TTL: \(policy.sessionTtlMinutes)m" : "TTL: Auto-detect")
                                        Text("Warn: \(policy.notifyLeadMinutes)m before")
                                    }
                                    .font(.system(size: 10))
                                    .foregroundColor(.white.opacity(0.55))
                                }
                                .padding(10)
                                .background(Color.white.opacity(0.06))
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            } else {
                                Text("Automatic cookie/web-app passive monitoring (default: Notify & Prompt)")
                                    .font(.system(size: 11))
                                    .foregroundColor(.white.opacity(0.60))
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .padding(10)
                                    .background(Color.white.opacity(0.06))
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            }
                        }
                    }

                    // Connected Ecosystem & App Tree
                    if let tree = DomainTreeService.shared.connectedTree(for: item) {
                        VStack(alignment: .leading, spacing: 7) {
                            HStack(spacing: 5) {
                                Image(systemName: "point.3.connected.trianglepath.dotted")
                                    .font(.system(size: 10.5, weight: .bold))
                                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                                Text("CONNECTED ECOSYSTEM & APP TREE")
                                    .font(.system(size: 9, weight: .bold))
                                    .foregroundColor(.white.opacity(0.65))
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.78)
                                Spacer(minLength: 4)
                                Text("SSO Auto-Match")
                                    .font(.system(size: 8.5, weight: .semibold))
                                    .foregroundColor(LiquidGlassTheme.emeraldAccent)
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 6)
                                    .padding(.vertical, 2)
                                    .background(LiquidGlassTheme.emeraldAccent.opacity(0.14))
                                    .clipShape(Capsule())
                            }

                            Text(tree.description)
                                .font(.system(size: 10.5))
                                .foregroundColor(.white.opacity(0.65))

                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 6) {
                                    ForEach(tree.supportedHighlights, id: \.self) { highlight in
                                        HStack(spacing: 4) {
                                            Image(systemName: "checkmark.circle.fill")
                                                .font(.system(size: 8.5))
                                                .foregroundColor(LiquidGlassTheme.primaryAccent)
                                            Text(highlight)
                                                .font(.system(size: 9.5, weight: .medium))
                                                .foregroundColor(.white.opacity(0.9))
                                        }
                                        .padding(.horizontal, 7)
                                        .padding(.vertical, 4)
                                        .background(Color.white.opacity(0.07))
                                        .clipShape(Capsule())
                                    }
                                }
                            }
                        }
                        .padding(10)
                        .background(LiquidGlassTheme.primaryAccent.opacity(0.08))
                        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                    }

                    // Notes or Recovery Codes Summary
                    if let notes = item.notes?.trimmingCharacters(in: .whitespacesAndNewlines), !notes.isEmpty {
                        VStack(alignment: .leading, spacing: 5) {
                            HStack {
                                Text(item.isRecoveryCode ? "RECOVERY CODES (\(item.recoveryCodesCount - item.usedRecoveryCodes.count)/\(item.recoveryCodesCount) UNUSED)" : "NOTES")
                                    .font(.system(size: 9, weight: .bold))
                                    .foregroundColor(.white.opacity(0.5))
                                Spacer()
                                Button(action: { copyString(notes, label: "Notes copied") }) {
                                    Text("Copy")
                                        .font(.system(size: 9.5, weight: .semibold))
                                        .foregroundColor(.white.opacity(0.65))
                                }
                                .buttonStyle(.plain)
                            }
                            Text(notes)
                                .font(item.isRecoveryCode ? .system(size: 11, design: .monospaced) : .system(size: 11.5))
                                .foregroundColor(.white.opacity(0.82))
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(9)
                                .background(Color.white.opacity(0.06))
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                        }
                    }

                    let displayTags = item.tags.filter { rawTag in
                        let normalized = rawTag
                            .trimmingCharacters(in: .whitespacesAndNewlines)
                            .trimmingCharacters(in: CharacterSet(charactersIn: "#"))
                            .lowercased()
                        return !normalized.contains("bitwarden") &&
                            !["imported", "1password", "lastpass", "keepass", "chrome", "safari", "edge", "firefox"].contains(normalized)
                    }
                    if !displayTags.isEmpty {
                        HStack(spacing: 6) {
                            ForEach(displayTags.prefix(5), id: \.self) { tag in
                                Text(tag)
                                    .font(.system(size: 10, weight: .medium))
                                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 3)
                                    .background(LiquidGlassTheme.primaryAccent.opacity(0.14))
                                    .clipShape(Capsule())
                            }
                        }
                    }
                }
                .padding(.horizontal, 14)
                .padding(.top, 12)
                .padding(.bottom, 64)
            }
            .id(item.id)
            .transition(
                .asymmetric(
                    insertion: .opacity
                        .combined(with: .offset(x: 16))
                        .combined(with: .scale(scale: 0.985, anchor: .leading)),
                    removal: .opacity
                        .combined(with: .offset(x: -10))
                )
            )
            } else {
                VStack(spacing: 8) {
                    Spacer()
                    Image(systemName: "rectangle.and.text.magnifyingglass")
                        .font(.system(size: 24, weight: .light))
                        .foregroundColor(.white.opacity(0.35))
                    Text("Select a Credential")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundColor(.white.opacity(0.75))
                    Text("Click any card or press ↑↓ to inspect details.")
                        .font(.system(size: 11))
                        .foregroundColor(.white.opacity(0.45))
                    Spacer()
                }
                .padding(.bottom, 58)
                .transition(.opacity)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.black.opacity(0.16))
        .clipped()
        .animation(.spring(response: 0.22, dampingFraction: 0.88), value: item?.id)
    }

    @ViewBuilder
    private func detailCustomFieldsSection(fields: [CustomField]) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text("CUSTOM FIELDS")
                .font(.system(size: 9, weight: .bold))
                .foregroundColor(.white.opacity(0.5))
            ForEach(fields) { cf in
                let isSecret = cf.type.lowercased() == "hidden"
                let fieldValue = isSecret ? "••••••••" : cf.value
                detailFieldRow(
                    icon: "tag.fill",
                    label: cf.name.uppercased(),
                    value: fieldValue,
                    isMono: isSecret,
                    onFill: nil,
                    onCopy: { copyString(cf.value, label: "\(cf.name) copied") }
                )
            }
        }
    }

    @ViewBuilder
    private func detailFieldRow(
        icon: String,
        label: String,
        value: String,
        isMono: Bool,
        badgeText: String? = nil,
        badgeColor: Color = LiquidGlassTheme.emeraldAccent,
        revealAction: (() -> Void)? = nil,
        isRevealed: Bool = false,
        onFill: (() -> Void)?,
        onCopy: @escaping () -> Void
    ) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 6) {
                Text(label)
                    .font(.system(size: 9, weight: .bold))
                    .foregroundColor(.white.opacity(0.5))

                if let badge = badgeText {
                    Text(badge)
                        .font(.system(size: 8.5, weight: .bold))
                        .foregroundColor(badgeColor)
                        .fixedSize(horizontal: true, vertical: false)
                        .padding(.horizontal, 5.5)
                        .padding(.vertical, 1.5)
                        .background(badgeColor.opacity(0.15))
                        .clipShape(Capsule())
                }
            }

            HStack(spacing: 8) {
                Image(systemName: icon)
                    .font(.system(size: 11))
                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                    .frame(width: 15)

                Text(value)
                    .font(isMono ? .system(size: 12.5, weight: .medium, design: .monospaced) : .system(size: 12.5))
                    .foregroundColor(.white)
                    .lineLimit(1)
                    .truncationMode(.middle)

                Spacer(minLength: 4)

                if let rev = revealAction {
                    Button(action: rev) {
                        Image(systemName: isRevealed ? "eye.slash" : "eye")
                            .font(.system(size: 11))
                            .foregroundColor(.white.opacity(0.65))
                    }
                    .buttonStyle(.plain)
                }

                if let onFill = onFill {
                    Button(action: onFill) {
                        Text("⚡ Fill")
                            .font(.system(size: 9.5, weight: .semibold))
                            .foregroundColor(LiquidGlassTheme.primaryAccent)
                            .fixedSize(horizontal: true, vertical: false)
                            .padding(.horizontal, 7)
                            .padding(.vertical, 3)
                            .background(LiquidGlassTheme.primaryAccent.opacity(0.15))
                            .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }

                Button(action: onCopy) {
                    Image(systemName: "doc.on.doc")
                        .font(.system(size: 11))
                        .foregroundColor(.white.opacity(0.65))
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 8.5)
            .background(Color.white.opacity(0.06))
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
        }
    }

    private func formatGroupedCode(_ token: String) -> String {
        if token.count == 6 {
            let idx = token.index(token.startIndex, offsetBy: 3)
            return "\(token[..<idx]) \(token[idx...])"
        }
        return token
    }

    private func passwordHealthLabel(_ password: String) -> (label: String, color: Color) {
        var score = 0
        if password.count >= 8 { score += 1 }
        if password.count >= 14 { score += 1 }
        if password.rangeOfCharacter(from: .uppercaseLetters) != nil &&
            password.rangeOfCharacter(from: .lowercaseLetters) != nil { score += 1 }
        if password.rangeOfCharacter(from: .decimalDigits) != nil &&
            password.rangeOfCharacter(from: .punctuationCharacters.union(.symbols)) != nil { score += 1 }
        switch score {
        case 0, 1: return ("Weak", LiquidGlassTheme.roseAccent)
        case 2: return ("Fair", LiquidGlassTheme.amberAccent)
        case 3: return ("Good", .yellow)
        default: return ("Strong", LiquidGlassTheme.emeraldAccent)
        }
    }

    private func copyString(_ text: String, label: String? = nil) {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text, forType: .string)
        if let label = label {
            copiedFeedback = label
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                if self.copiedFeedback == label {
                    self.copiedFeedback = nil
                }
            }
        }
    }

    // MARK: - Empty State

    private var emptyStateView: some View {
        VStack(spacing: 10) {
            Spacer(minLength: 28)

            Image(systemName: "magnifyingglass")
                .font(.system(size: 28, weight: .light))
                .foregroundColor(.white.opacity(0.45))

            Text("No Matching Logins")
                .font(.system(size: 13.5, weight: .bold))
                .foregroundColor(.white)

            let queryForDisplay = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
            Text("No saved credentials found for \"\(queryForDisplay.isEmpty ? targetAppName : queryForDisplay)\".")
                .font(.system(size: 11.5))
                .foregroundColor(.white.opacity(0.60))
                .multilineTextAlignment(.center)
                .padding(.horizontal, 20)

            if !queryForDisplay.isEmpty {
                Button(action: { searchText = "" }) {
                    Text("Clear Search")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(.white)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 5)
                        .background(Color.white.opacity(0.12))
                        .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }

            Spacer(minLength: 28)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 16)
    }

    // MARK: - Accessibility Notice Banner

    private var accessibilityNoticeBanner: some View {
        HStack(spacing: 8) {
            Image(systemName: "exclamationmark.triangle.fill")
                .foregroundColor(LiquidGlassTheme.amberAccent)
                .font(.system(size: 13))

            VStack(alignment: .leading, spacing: 1) {
                Text("Accessibility not active")
                    .font(.system(size: 10.5, weight: .bold))
                    .foregroundColor(.white)
                Text("Auto-typing disabled. Click items to copy.")
                    .font(.system(size: 9.5))
                    .foregroundColor(.white.opacity(0.65))
            }

            Spacer()

            Button(action: {
                autofillService.requestAccessibilityPermission()
            }) {
                Text("Enable")
                    .font(.system(size: 10, weight: .bold))
                    .padding(.horizontal, 9)
                    .padding(.vertical, 4)
                    .background(LiquidGlassTheme.primaryAccent)
                    .foregroundColor(.white)
                    .clipShape(Capsule())
            }
            .buttonStyle(.plain)

            Button(action: {
                autofillService.checkAccessibilityPermission()
            }) {
                Image(systemName: "arrow.clockwise")
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundColor(.white.opacity(0.85))
                    .padding(5)
                    .background(Color.white.opacity(0.12))
                    .clipShape(Circle())
            }
            .buttonStyle(.plain)
            .help("Recheck accessibility status")
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .background(LiquidGlassTheme.amberAccent.opacity(0.14))
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
        .padding(.horizontal, 14)
    }

    // MARK: - Locked Vault View

    private var lockedVaultView: some View {
        VStack(spacing: 14) {
            Spacer()

            ZStack {
                Circle()
                    .fill(Color.white.opacity(0.10))
                    .frame(width: 48, height: 48)

                Image(systemName: "lock.fill")
                    .font(.system(size: 20))
                    .foregroundColor(.white)
            }

            VStack(spacing: 4) {
                Text("Vault Locked")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundColor(.white)

                Text("Unlock to autofill in \(targetAppName)")
                    .font(.system(size: 11))
                    .foregroundColor(.white.opacity(0.6))
            }

            SecureField("Enter Master Password", text: $unlockPassword)
                .textFieldStyle(.plain)
                .font(.system(size: 12.5))
                .foregroundColor(.white)
                .padding(.horizontal, 12)
                .padding(.vertical, 9)
                .background(Color.white.opacity(0.10))
                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .stroke(Color.white.opacity(0.16), lineWidth: 0.8)
                )
                .padding(.horizontal, 24)
                .onSubmit {
                    attemptUnlock()
                }

            if let err = unlockError {
                Text(err)
                    .font(.system(size: 11))
                    .foregroundColor(LiquidGlassTheme.roseAccent)
            }

            HStack(spacing: 10) {
                Button(action: attemptUnlock) {
                    HStack(spacing: 5) {
                        if isUnlocking {
                            ProgressView()
                                .scaleEffect(0.6)
                                .frame(width: 12, height: 12)
                        } else {
                            Image(systemName: "lock.open.fill")
                        }
                        Text("Unlock & Autofill")
                    }
                    .font(.system(size: 11.5, weight: .bold))
                    .padding(.horizontal, 16)
                    .padding(.vertical, 8)
                    .background(
                        LinearGradient(
                            colors: [LiquidGlassTheme.purpleAccent, LiquidGlassTheme.primaryAccent],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .foregroundColor(.white)
                    .clipShape(Capsule())
                }
                .buttonStyle(.plain)
                .disabled(unlockPassword.isEmpty || isUnlocking)

                if BiometricAuth.shared.canAuthenticateWithBiometrics() {
                    Button(action: {
                        Task {
                            let ok = await vaultStore.unlockWithBiometrics()
                            if ok {
                                autofillService.triggerAutofill()
                            }
                        }
                    }) {
                        Image(systemName: "touchid")
                            .font(.system(size: 17))
                            .foregroundColor(.white)
                            .padding(8)
                            .background(Color.white.opacity(0.12))
                            .clipShape(Circle())
                    }
                    .buttonStyle(.plain)
                    .help("Unlock with Touch ID")
                }
            }

            Spacer()
        }
        .padding(.horizontal, 16)
        .padding(.bottom, 56)
    }

    private func attemptUnlock() {
        guard !unlockPassword.isEmpty else { return }
        isUnlocking = true
        unlockError = nil

        Task {
            let ok = await vaultStore.unlock(password: unlockPassword)
            isUnlocking = false
            if ok {
                unlockPassword = ""
                autofillService.triggerAutofill()
            } else {
                unlockError = "Incorrect password."
            }
        }
    }

    // MARK: - Native Apple Liquid Glass 2-Container Floating Dock

    @ViewBuilder
    private func footerBar(panelWidth: CGFloat) -> some View {
        let isCompact = panelWidth < 460
        let shortcutText = isCompact
            ? "Arrows Select · Space Open · ↵ Fill"
            : "←↑↓→ Select  ·  Space All Items  ·  ↵ Fill  ·  Esc"

        ZStack(alignment: .bottom) {
            LinearGradient(
                stops: [
                    .init(color: .clear, location: 0.0),
                    .init(color: Color.black.opacity(0.45), location: 0.45),
                    .init(color: Color.black.opacity(0.72), location: 1.0)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
            .frame(height: 66)
            .allowsHitTesting(false)

            footerContainerGroup {
                HStack(spacing: 10) {
                    // Floating Liquid Glass Container 1: Shortcuts / Toast Status Pill
                    HStack(spacing: 5) {
                        if let toast = autofillService.toastMessage ?? copiedFeedback {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundColor(LiquidGlassTheme.emeraldAccent)
                            Text(toast)
                                .foregroundColor(LiquidGlassTheme.emeraldAccent)
                        } else {
                            Text(shortcutText)
                                .font(.system(size: 10.5, weight: .medium))
                                .foregroundColor(.white.opacity(0.92))
                        }
                    }
                    .font(.system(size: 10.5, weight: .semibold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 7)
                    .modifier(NativeLiquidGlassCapsuleModifier(tint: Color.black.opacity(0.42), interactive: false))
                    .animation(.easeOut(duration: 0.16), value: (autofillService.toastMessage ?? copiedFeedback) != nil)

                    Spacer(minLength: 4)

                    // Floating Liquid Glass Container 2: Interactive Open Kloak Action Pill
                    LiquidGlassFloatingOpenButton {
                        openKloakToSelectedCredential(preferLoginsTab: true)
                    }
                }
                .padding(.leading, 14)
                .padding(.trailing, 18)
                .padding(.bottom, 13)
            }
        }
    }

    @ViewBuilder
    private func footerContainerGroup<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        if #available(macOS 26.0, *) {
            SwiftUI.GlassEffectContainer(spacing: 10) {
                content()
            }
        } else {
            content()
        }
    }
}

private struct NativeLiquidGlassCapsuleModifier: ViewModifier {
    var tint: Color?
    var interactive: Bool

    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(macOS 26.0, *) {
            if let tint = tint {
                content.glassEffect(
                    interactive ? .regular.tint(tint).interactive() : .regular.tint(tint),
                    in: Capsule()
                )
            } else {
                content.glassEffect(
                    interactive ? .regular.interactive() : .regular,
                    in: Capsule()
                )
            }
        } else {
            content
                .background(
                    Capsule()
                        .fill(.ultraThinMaterial)
                        .overlay(
                            Capsule()
                                .fill((tint ?? Color.white).opacity(tint == nil ? 0.06 : 0.16))
                        )
                )
                .clipShape(Capsule())
                .shadow(color: Color.black.opacity(0.28), radius: 8, x: 0, y: 3)
        }
    }
}

private struct LiquidGlassFloatingOpenButton: View {
    let action: () -> Void
    @State private var isHovered = false

    var body: some View {
        Button(action: action) {
            HStack(spacing: 4) {
                Text("Open Kloak")
                Image(systemName: "arrow.up.right")
                    .font(.system(size: 9.5, weight: .bold))
            }
            .font(.system(size: 10.5, weight: .semibold))
            .foregroundColor(.white.opacity(0.96))
            .fixedSize(horizontal: true, vertical: false)
            .padding(.horizontal, 13)
            .padding(.vertical, 7)
            .modifier(
                NativeLiquidGlassCapsuleModifier(
                    tint: LiquidGlassTheme.primaryAccent.opacity(isHovered ? 0.36 : 0.24),
                    interactive: true
                )
            )
            .scaleEffect(isHovered ? 1.03 : 1.0)
            .animation(.easeOut(duration: 0.14), value: isHovered)
        }
        .buttonStyle(.plain)
        .onHover { hovering in
            isHovered = hovering
        }
    }
}
