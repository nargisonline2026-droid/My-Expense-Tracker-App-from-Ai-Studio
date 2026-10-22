#!/usr/bin/env bash
set -e

echo "=== MY EXPENSE TRACKER: ANDROID PRODUCTION BUILD PIPELINE ==="

# 1. Check or install OpenJDK 17
if ! command -v java >/dev/null 2>&1; then
  echo "Installing OpenJDK 17..."
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq openjdk-17-jdk-headless --no-install-recommends
fi
echo "Java Version: $(java -version 2>&1 | head -n 1)"

# 2. Check or install Android SDK
export ANDROID_HOME=/opt/android-sdk
mkdir -p "$ANDROID_HOME/cmdline-tools"

if [ ! -d "$ANDROID_HOME/cmdline-tools/latest" ]; then
  echo "Downloading Android Command-line Tools..."
  curl -sL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdline-tools.zip
  unzip -q /tmp/cmdline-tools.zip -d "$ANDROID_HOME/cmdline-tools"
  mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
  rm -f /tmp/cmdline-tools.zip
fi

if [ ! -d "$ANDROID_HOME/platforms/android-36" ]; then
  echo "Installing Android SDK Platform 36 and Build-Tools 36.0.0..."
  yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" --licenses >/dev/null 2>&1 || true
  "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platform-tools" "platforms;android-36" "build-tools;36.0.0"
fi

# 3. Create or verify local.properties
echo "sdk.dir=$ANDROID_HOME" > /app/applet/android/local.properties

# 4. Ensure gradle wrapper jar exists and is valid
mkdir -p /app/applet/android/gradle/wrapper
if [ ! -s /app/applet/android/gradle/wrapper/gradle-wrapper.jar ]; then
  echo "Downloading Gradle wrapper jar..."
  curl -sL https://raw.githubusercontent.com/gradle/gradle/v8.14.3/gradle/wrapper/gradle-wrapper.jar -o /app/applet/android/gradle/wrapper/gradle-wrapper.jar
fi
chmod +x /app/applet/android/gradlew

# 5. Check or generate release keystore
KEYSTORE_PATH="/app/applet/android/app/release.keystore"
if [ ! -f "$KEYSTORE_PATH" ]; then
  echo "Generating production release signing keystore..."
  keytool -genkey -v -keystore "$KEYSTORE_PATH" \
    -alias myexpense \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -storepass myexpense2026 \
    -keypass myexpense2026 \
    -dname "CN=MyExpense, OU=Mobile, O=MyExpense, L=San Francisco, ST=CA, C=US"
fi

# 6. Build fresh web assets and sync with Capacitor
echo "Building web application..."
cd /app/applet
npm run build
npx cap sync android

# 7. Run Gradle build for AAB and APK
echo "Compiling Android App Bundle (AAB) and APK..."
bash /app/applet/android/gradlew -p /app/applet/android :app:bundleRelease :app:assembleRelease

# 8. Collect release artifacts
OUTPUT_DIR="/app/applet/release-artifacts"
DOWNLOAD_DIR="/app/applet/public/downloads"
mkdir -p "$OUTPUT_DIR" "$DOWNLOAD_DIR"

AAB_SOURCE="/app/applet/android/app/build/outputs/bundle/release/app-release.aab"
APK_SOURCE="/app/applet/android/app/build/outputs/apk/release/app-release.apk"

if [ -f "$AAB_SOURCE" ]; then
  cp "$AAB_SOURCE" "$OUTPUT_DIR/MyExpense-release.aab"
  cp "$AAB_SOURCE" "$DOWNLOAD_DIR/MyExpense-release.aab"
  echo "SUCCESS: Created MyExpense-release.aab ($(ls -lh "$OUTPUT_DIR/MyExpense-release.aab" | awk '{print $5}'))"
fi

if [ -f "$APK_SOURCE" ]; then
  cp "$APK_SOURCE" "$OUTPUT_DIR/MyExpense-release.apk"
  cp "$APK_SOURCE" "$DOWNLOAD_DIR/MyExpense-release.apk"
  echo "SUCCESS: Created MyExpense-release.apk ($(ls -lh "$OUTPUT_DIR/MyExpense-release.apk" | awk '{print $5}'))"
fi

if [ -f "$KEYSTORE_PATH" ]; then
  cp "$KEYSTORE_PATH" "$OUTPUT_DIR/release.keystore"
  cp "$KEYSTORE_PATH" "$DOWNLOAD_DIR/release.keystore"
fi

echo "=== BUILD COMPLETED SUCCESSFULLY ==="
ls -lh "$OUTPUT_DIR"
