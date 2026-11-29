#!/bin/bash
# Kloak Core Background Helper — macOS LaunchAgent Installer
# Installs KloakHelper.app into ~/Library/Application Support/Kloak/
# and registers ~/Library/LaunchAgents/com.kloak.helper.plist with RunAtLoad + KeepAlive
# so all frontends (Browser Extension, Raycast, CLI, Kloak.app) work independently even on boot.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
APP_SUPPORT_DIR="$HOME/Library/Application Support/Kloak"
DEST_HELPER="$APP_SUPPORT_DIR/KloakHelper.app"
DEST_EXEC="$DEST_HELPER/Contents/MacOS/KloakHelper"
LAUNCH_AGENTS_DIR="$HOME/Library/LaunchAgents"
PLIST_PATH="$LAUNCH_AGENTS_DIR/com.kloak.helper.plist"
LABEL="com.kloak.helper"
KLOAK_DIR="$HOME/.kloak"
LOGS_DIR="$KLOAK_DIR/logs"

ACTION="${1:-install}"

find_source_helper() {
    local candidates=(
        "$REPO_ROOT/dist/KloakHelper.app"
        "$REPO_ROOT/dist/Kloak.app/Contents/Helpers/KloakHelper.app"
        "/Applications/Kloak.app/Contents/Helpers/KloakHelper.app"
        "/Applications/KloakHelper.app"
    )
    for c in "${candidates[@]}"; do
        if [ -x "$c/Contents/MacOS/KloakHelper" ]; then
            echo "$c"
            return 0
        fi
    done
    return 1
}

if [ "$ACTION" = "uninstall" ]; then
    UID_NUM="$(id -u)"
    launchctl bootout "gui/$UID_NUM/$LABEL" 2>/dev/null || launchctl unload -w "$PLIST_PATH" 2>/dev/null || true
    pkill -f "Contents/MacOS/KloakHelper" 2>/dev/null || true
    rm -f "$PLIST_PATH"
    rm -rf "$DEST_HELPER"
    echo "✅ Removed Kloak Core Helper LaunchAgent ($LABEL)."
    exit 0
fi

SOURCE_HELPER="$(find_source_helper || true)"
if [ -z "$SOURCE_HELPER" ]; then
    echo "→ KloakHelper.app not built yet — building via ./build-app.sh..."
    "$REPO_ROOT/build-app.sh"
    SOURCE_HELPER="$(find_source_helper || true)"
fi

if [ -z "$SOURCE_HELPER" ]; then
    echo "❌ Could not find KloakHelper.app after build."
    exit 1
fi

UID_NUM="$(id -u)"
echo "→ Installing KloakHelper.app from: $SOURCE_HELPER"
mkdir -p "$APP_SUPPORT_DIR" "$LAUNCH_AGENTS_DIR" "$LOGS_DIR"
chmod 700 "$KLOAK_DIR"

# Stop existing LaunchAgent / process before updating binary
launchctl bootout "gui/$UID_NUM/$LABEL" 2>/dev/null || launchctl unload -w "$PLIST_PATH" 2>/dev/null || true
pkill -f "Contents/MacOS/KloakHelper" 2>/dev/null || true
pkill -f "daemon/dist/index.js" 2>/dev/null || true
sleep 0.25

rm -rf "$DEST_HELPER"
ditto "$SOURCE_HELPER" "$DEST_HELPER"

cat > "$PLIST_PATH" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>${LABEL}</string>
	<key>ProgramArguments</key>
	<array>
		<string>${DEST_EXEC}</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
	<key>KeepAlive</key>
	<true/>
	<key>ProcessType</key>
	<string>Interactive</string>
	<key>LimitLoadToSessionType</key>
	<string>Aqua</string>
	<key>WorkingDirectory</key>
	<string>${KLOAK_DIR}</string>
	<key>StandardOutPath</key>
	<string>${LOGS_DIR}/kloak-helper.log</string>
	<key>StandardErrorPath</key>
	<string>${LOGS_DIR}/kloak-helper.log</string>
</dict>
</plist>
PLIST

if launchctl bootstrap "gui/$UID_NUM" "$PLIST_PATH" 2>/dev/null; then
    launchctl kickstart -k "gui/$UID_NUM/$LABEL" 2>/dev/null || true
else
    launchctl load -w "$PLIST_PATH" 2>/dev/null || open -gj "$DEST_HELPER"
fi

for _ in $(seq 1 25); do
    if [ -S "$KLOAK_DIR/kloak.sock" ]; then
        break
    fi
    sleep 0.12
done

echo "✅ Kloak Core Helper installed & registered for automatic startup:"
echo "   Helper App:   $DEST_HELPER"
echo "   LaunchAgent:  $PLIST_PATH"
echo "   Unix Socket:  $KLOAK_DIR/kloak.sock"
echo "   TCP Endpoint: 127.0.0.1:53152"
