#!/bin/bash
set -e

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
MACOS_APP_DIR="$REPO_ROOT/packages/macos-app"
DIST_DIR="$REPO_ROOT/dist"
APP_NAME="Kloak"
HELPER_NAME="KloakHelper"
APP_BUNDLE="$DIST_DIR/$APP_NAME.app"
HELPER_BUNDLE="$DIST_DIR/$HELPER_NAME.app"

echo "============================="
echo "  Kloak .app + Helper builder"
echo "============================="
echo ""

# ── 1. Regenerate Xcode Project & Build Release Targets ──────────────────────
echo "→ Regenerating Kloak.xcodeproj..."
cd "$REPO_ROOT"
python3 "$REPO_ROOT/scripts/generate_xcodeproj.py"

echo "→ Building KloakHelper & Kloak with xcodebuild (Release)..."
cd "$MACOS_APP_DIR"
# Clean any legacy ad-hoc master key envelope from the keychain to prevent system prompts
security delete-generic-password -s "app.kloak.vault" -a "master_key_envelope" 2>/dev/null || true

xcodebuild -project Kloak.xcodeproj \
           -scheme Kloak \
           -configuration Release \
           -derivedDataPath "$MACOS_APP_DIR/DerivedData" \
           CODE_SIGN_IDENTITY="" \
           CODE_SIGNING_REQUIRED=NO \
           CODE_SIGNING_ALLOWED=NO \
           build

BUILT_APP="$MACOS_APP_DIR/DerivedData/Build/Products/Release/$APP_NAME.app"
BUILT_HELPER="$MACOS_APP_DIR/DerivedData/Build/Products/Release/$HELPER_NAME.app"
echo "✓ Xcode build complete:"
echo "  App:    $BUILT_APP"
echo "  Helper: $BUILT_HELPER"

# ── 2. Copy to dist/ and Bundle Icons ──────────────────────────────────────────
echo ""
echo "→ Assembling $APP_NAME.app and $HELPER_NAME.app into dist/..."
mkdir -p "$DIST_DIR"
rm -rf "$APP_BUNDLE" "$HELPER_BUNDLE"
cp -R "$BUILT_HELPER" "$HELPER_BUNDLE"
cp -R "$BUILT_APP" "$APP_BUNDLE"

bundle_icons() {
    local target_bundle="$1"
    if [ -e "$MACOS_APP_DIR/AppIcon.icon" ]; then
        mkdir -p "$target_bundle/Contents/Resources"
        xcrun actool "$MACOS_APP_DIR/AppIcon.icon" \
            --compile "$target_bundle/Contents/Resources" \
            --platform macosx \
            --minimum-deployment-target 14.0 \
            --app-icon AppIcon \
            --output-partial-info-plist /tmp/kloak_app_icon.plist \
            --output-format xml1 >/dev/null

        rm -rf "$target_bundle/Contents/Resources/AppIcon.icon"
        cp -R "$MACOS_APP_DIR/AppIcon.icon" "$target_bundle/Contents/Resources/AppIcon.icon"
    fi
}

echo "→ Compiling AppIcon.icon (Liquid Glass) via actool..."
bundle_icons "$HELPER_BUNDLE"
bundle_icons "$APP_BUNDLE"

# Sign standalone KloakHelper.app FIRST, then embed inside Kloak.app/Contents/Helpers/
echo ""
echo "→ Code signing KloakHelper.app and Kloak.app..."
xattr -cr "$HELPER_BUNDLE" 2>/dev/null || true
codesign --force --sign - --entitlements "$MACOS_APP_DIR/Sources/KloakHelper/KloakHelper.entitlements" --requirements '=designated => identifier "com.kloak.helper"' "$HELPER_BUNDLE"

EMBEDDED_HELPER="$APP_BUNDLE/Contents/Helpers/$HELPER_NAME.app"
mkdir -p "$APP_BUNDLE/Contents/Helpers"
rm -rf "$EMBEDDED_HELPER"
ditto "$HELPER_BUNDLE" "$EMBEDDED_HELPER"

# Mirror compiled assets & helper back into DerivedData products
cp "$APP_BUNDLE/Contents/Resources/AppIcon.icns" "$BUILT_APP/Contents/Resources/AppIcon.icns" 2>/dev/null || true
cp "$APP_BUNDLE/Contents/Resources/Assets.car" "$BUILT_APP/Contents/Resources/Assets.car" 2>/dev/null || true
mkdir -p "$BUILT_APP/Contents/Helpers"
rm -rf "$BUILT_APP/Contents/Helpers/$HELPER_NAME.app"
ditto "$HELPER_BUNDLE" "$BUILT_APP/Contents/Helpers/$HELPER_NAME.app" 2>/dev/null || true

# Sign Kloak.app without --deep so embedded KloakHelper.app retains com.kloak.helper requirement
xattr -cr "$APP_BUNDLE" 2>/dev/null || true
codesign --force --sign - --entitlements "$MACOS_APP_DIR/Kloak.entitlements" --requirements '=designated => identifier "com.kloak.app"' "$APP_BUNDLE"
echo "✓ Signed Kloak.app (com.kloak.app) and KloakHelper.app (com.kloak.helper)"

# ── 4. Verify & Register with LaunchServices ──────────────────────────────────
echo ""
echo "→ Verifying bundles & refreshing Dock cache..."
codesign --verify --deep --strict "$APP_BUNDLE" 2>&1 || true
codesign --verify --strict "$HELPER_BUNDLE" 2>&1 || true

/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP_BUNDLE" 2>/dev/null || true
touch "$APP_BUNDLE"

echo ""
echo "============================="
echo "  ✅ Done! Built bundles:"
echo "     $APP_BUNDLE"
echo "     $HELPER_BUNDLE"
echo "============================="
echo ""
echo "To install & start background helper on boot: ./install-helper.sh"
echo "To open UI app: open \"$APP_BUNDLE\""
