#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Fresh Wash (@Hindustan) — One-Command Android Debug APK Builder for Codespaces
# Usage:  cd 02_Development && bash build-apk.sh
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$SCRIPT_DIR"

echo "================================================================"
echo "  Fresh Wash (@Hindustan) — Android Debug APK Build"
echo "================================================================"

# 1. Verify Node.js & npm
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "ERROR: Node.js and npm are required. Please install Node 18+."
  exit 1
fi
echo "[1/6] Node $(node -v) | npm $(npm -v)"

# 2. Verify Java 17 (or install tip)
if ! command -v java >/dev/null 2>&1; then
  echo "Java not found. Installing OpenJDK 17..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get update -qq && sudo apt-get install -y -qq openjdk-17-jdk unzip wget
  else
    echo "ERROR: Java 17 is required and apt-get is unavailable."
    exit 1
  fi
fi
JAVA_VER=$(java -version 2>&1 | head -n 1)
echo "[2/6] Java detected: $JAVA_VER"

# 3. Ensure Android SDK & command-line tools are available (for Codespaces)
ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/android-sdk}}"
export ANDROID_HOME
export ANDROID_SDK_ROOT="$ANDROID_HOME"

if [ ! -d "$ANDROID_HOME/platforms/android-34" ] || [ ! -d "$ANDROID_HOME/build-tools/34.0.0" ]; then
  echo "[3/6] Setting up Android SDK 34 in $ANDROID_HOME ..."
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  if [ ! -d "$ANDROID_HOME/cmdline-tools/latest" ]; then
    CMDLINE_URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
    TMP_ZIP="/tmp/android-cmdline-tools.zip"
    wget -q --show-progress "$CMDLINE_URL" -O "$TMP_ZIP" || curl -fsSL "$CMDLINE_URL" -o "$TMP_ZIP"
    unzip -q -o "$TMP_ZIP" -d "$ANDROID_HOME/cmdline-tools"
    mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
    rm -f "$TMP_ZIP"
  fi
  export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
  yes | sdkmanager --licenses >/dev/null 2>&1 || true
  sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"
else
  export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
  echo "[3/6] Android SDK 34 found at $ANDROID_HOME"
fi

# 4. Install npm dependencies & initialize Capacitor Android project
echo "[4/6] Installing npm packages and syncing Capacitor Android..."
npm install --no-audit --no-fund

if [ ! -d "$SCRIPT_DIR/android" ]; then
  npx cap add android
fi

# 5. Apply uploaded Fresh Wash logo icons & splash screens (replaces ALL Capacitor default icons)
echo "[5/6] Applying Fresh Wash logo to Android launcher icons & splash screens..."
RES_DIR="$SCRIPT_DIR/android/app/src/main/res"
ICON_SRC="$SCRIPT_DIR/assets/android-icons"

if [ ! -d "$ICON_SRC" ]; then
  echo "ERROR: Missing $ICON_SRC directory containing Fresh Wash Android icons!"
  exit 1
fi

# Copy all mipmap PNG icons (ic_launcher.png, ic_launcher_round.png, ic_launcher_foreground.png)
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  mkdir -p "$RES_DIR/mipmap-$d"
  cp -f "$ICON_SRC/mipmap-$d/ic_launcher.png" "$RES_DIR/mipmap-$d/ic_launcher.png"
  cp -f "$ICON_SRC/mipmap-$d/ic_launcher_round.png" "$RES_DIR/mipmap-$d/ic_launcher_round.png"
  cp -f "$ICON_SRC/mipmap-$d/ic_launcher_foreground.png" "$RES_DIR/mipmap-$d/ic_launcher_foreground.png"
done

# Copy splash drawables
for folder in drawable drawable-port-mdpi drawable-port-hdpi drawable-port-xhdpi drawable-port-xxhdpi drawable-port-xxxhdpi drawable-land-mdpi drawable-land-hdpi drawable-land-xhdpi drawable-land-xxhdpi drawable-land-xxxhdpi; do
  if [ -d "$ICON_SRC/$folder" ]; then
    mkdir -p "$RES_DIR/$folder"
    cp -f "$ICON_SRC/$folder/splash.png" "$RES_DIR/$folder/splash.png"
  fi
done

# Ensure adaptive icon background matches Fresh Wash logo vivid blue (#016aea)
mkdir -p "$RES_DIR/values"
cat > "$RES_DIR/values/ic_launcher_background.xml" << 'XMLEOF'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#016aea</color>
</resources>
XMLEOF

# Ensure adaptive icon XML uses our PNG foreground (not any default vector)
mkdir -p "$RES_DIR/mipmap-anydpi-v26"
cat > "$RES_DIR/mipmap-anydpi-v26/ic_launcher.xml" << 'XMLEOF'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
XMLEOF

cat > "$RES_DIR/mipmap-anydpi-v26/ic_launcher_round.xml" << 'XMLEOF'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
XMLEOF

# Remove any leftover Capacitor default vector foreground XML if present
rm -f "$RES_DIR/drawable/ic_launcher_foreground.xml" "$RES_DIR/drawable-v24/ic_launcher_foreground.xml"

# Ensure local.properties points to ANDROID_HOME
echo "sdk.dir=$ANDROID_HOME" > "$SCRIPT_DIR/android/local.properties"

# Sync web assets (HTML/CSS/JS/logo) into Android project
npx cap sync android

# 6. Compile Android Debug APK
echo "[6/6] Compiling Android Debug APK with Gradle..."
chmod +x "$SCRIPT_DIR/android/gradlew"
(
  cd "$SCRIPT_DIR/android"
  ./gradlew assembleDebug --no-daemon
)

APK_SRC="$SCRIPT_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
OUT_DIR="$PROJECT_ROOT/05_Android_Builds"
mkdir -p "$OUT_DIR"
APK_DST="$OUT_DIR/fresh-wash-debug.apk"

if [ -f "$APK_SRC" ]; then
  cp -f "$APK_SRC" "$APK_DST"
  APK_SIZE=$(du -h "$APK_DST" | cut -f1)
  echo "================================================================"
  echo "  BUILD SUCCESSFUL!"
  echo "  APK Path: $APK_DST ($APK_SIZE)"
  echo "  Launcher Icon: Fresh Wash Logo (replaces Capacitor default)"
  echo "================================================================"
else
  echo "ERROR: APK file not found at $APK_SRC"
  exit 1
fi
