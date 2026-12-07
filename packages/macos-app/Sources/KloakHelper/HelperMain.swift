import AppKit
import Foundation
import Darwin

@MainActor
final class KloakHelperDelegate: NSObject, NSApplicationDelegate {
    private var termSource: DispatchSourceSignal?
    private var intSource: DispatchSourceSignal?

    func applicationDidFinishLaunching(_ notification: Notification) {
        setbuf(stdout, nil)
        setbuf(stderr, nil)
        // Run silently as a background LSUIElement agent with no Dock icon or windows,
        // while keeping Aqua session availability for Touch ID and local notifications.
        NSApp.setActivationPolicy(.accessory)

        _ = VaultStore.shared
        _ = ICloudSyncService.shared
        _ = LanSyncService.shared
        LanSyncService.shared.startServer()
        SessionMonitorService.shared.syncWithVault()
        IPCServer.installNativeMessagingManifests()
        IPCServer.shared.start()

        installSignalHandlers()
        print("[KloakHelper] Headless Core Helper active (PID: \(getpid()))")
    }

    func applicationWillTerminate(_ notification: Notification) {
        IPCServer.shared.stop()
    }

    private func installSignalHandlers() {
        Darwin.signal(SIGTERM, SIG_IGN)
        Darwin.signal(SIGINT, SIG_IGN)

        let term = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)
        term.setEventHandler {
            IPCServer.shared.stop()
            NSApp.terminate(nil)
        }
        term.resume()
        termSource = term

        let sigint = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main)
        sigint.setEventHandler {
            IPCServer.shared.stop()
            NSApp.terminate(nil)
        }
        sigint.resume()
        intSource = sigint
    }
}

@main
enum KloakHelperMain {
    @MainActor
    static func main() {
        let app = NSApplication.shared
        let delegate = KloakHelperDelegate()
        app.delegate = delegate
        app.run()
    }
}
