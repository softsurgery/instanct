#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Instanct Mobile — Local Production Android App Bundle (.aab) Export Script
#
# Builds the production Android App Bundle directly from this local repository
# (no VPS sync), configures release signing from ~/.android/instanct-upload.properties,
# builds app-release.aab, verifies its signature and manifest, and outputs it.
#
# Usage:
#   ./scripts/export-android-aab.sh [options]
#
# Options:
#   --skip-install          Skip pnpm install
#   --skip-prebuild         Skip expo prebuild (requires existing apps/mobile/android/)
#   --clean-build           Run ./gradlew clean before bundleRelease
#   --abis <list>           Override ABIs (e.g. arm64-v8a,armeabi-v7a)
#   --version-code <N>      Override android.defaultConfig.versionCode locally
#   --signing-props <path>  Path to upload keystore properties
#                           (default: ~/.android/instanct-upload.properties)
#   --env-file <path>       Path to mobile .env file to apply during the build
#                           (default: env/prod/mobile.env if present, else apps/mobile/.env)
#   --output <path>         Output AAB path (default: ~/android-build/instanct-release.aab)
#   -h, --help              Show this help message
# ==============================================================================

usage() {
  cat <<'EOF'
Instanct Mobile — Local Production Android App Bundle (.aab) Export Script

Builds the production Android App Bundle directly from this local repository
(no VPS sync), configures release signing from ~/.android/instanct-upload.properties,
builds app-release.aab, verifies its signature and manifest, and outputs it.

Usage:
  ./scripts/export-android-aab.sh [options]

Options:
  --skip-install          Skip pnpm install
  --skip-prebuild         Skip expo prebuild (requires existing apps/mobile/android/)
  --clean-build           Run ./gradlew clean before bundleRelease
  --abis <list>           Override ABIs (e.g. arm64-v8a,armeabi-v7a)
  --version-code <N>      Override android.defaultConfig.versionCode locally
  --signing-props <path>  Path to upload keystore properties
                          (default: ~/.android/instanct-upload.properties)
  --env-file <path>       Path to mobile .env file to apply during the build
                          (default: env/prod/mobile.env if present, else apps/mobile/.env)
  --output <path>         Output AAB path (default: ~/android-build/instanct-release.aab)
  -h, --help              Show this help message
EOF
}

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="${REPO_ROOT:-$(cd "$SCRIPT_DIR/.." && pwd)}"
MOBILE_DIR="$REPO_ROOT/apps/mobile"
ANDROID_DIR="$MOBILE_DIR/android"
OUTPUT_AAB="${OUTPUT_AAB:-$HOME/android-build/instanct-release.aab}"
SIGNING_PROPS="${SIGNING_PROPS:-$HOME/.android/instanct-upload.properties}"
ENV_FILE="${ENV_FILE:-}"

# Auto-detect JAVA_HOME (macOS & Linux)
if [[ -z "${JAVA_HOME:-}" ]]; then
  if [[ "$(uname -s)" == "Darwin" ]]; then
    JAVA_HOME="$(/usr/libexec/java_home -v 17 2>/dev/null || /usr/libexec/java_home 2>/dev/null || true)"
    if [[ -z "$JAVA_HOME" && -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]]; then
      JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
    fi
  elif [[ -d "/usr/lib/jvm/java-17-openjdk-amd64" ]]; then
    JAVA_HOME="/usr/lib/jvm/java-17-openjdk-amd64"
  fi
fi
export JAVA_HOME="${JAVA_HOME:-}"

# Auto-detect ANDROID_HOME (macOS & Linux)
if [[ -z "${ANDROID_HOME:-}" ]]; then
  if [[ -n "${ANDROID_SDK_ROOT:-}" && -d "$ANDROID_SDK_ROOT" ]]; then
    ANDROID_HOME="$ANDROID_SDK_ROOT"
  elif [[ -d "$HOME/Library/Android/sdk" ]]; then
    ANDROID_HOME="$HOME/Library/Android/sdk"
  elif [[ -d "$HOME/Android/Sdk" ]]; then
    ANDROID_HOME="$HOME/Android/Sdk"
  fi
fi
export ANDROID_HOME="${ANDROID_HOME:-}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="${JAVA_HOME:+$JAVA_HOME/bin:}${ANDROID_HOME:+$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:}$PATH"
export EXPO_NO_TELEMETRY=1

SKIP_INSTALL=0
SKIP_PREBUILD=0
CLEAN_BUILD=0
ABIS=""
VERSION_CODE_OVERRIDE=""

require_arg() {
  if [[ $# -lt 2 || -z "$2" || "$2" == --* ]]; then
    echo "ERROR: Option $1 requires a value." >&2
    exit 1
  fi
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-install) SKIP_INSTALL=1; shift ;;
    --skip-prebuild) SKIP_PREBUILD=1; shift ;;
    --clean-build) CLEAN_BUILD=1; shift ;;
    --abis) require_arg "$@"; ABIS="$2"; shift 2 ;;
    --version-code) require_arg "$@"; VERSION_CODE_OVERRIDE="$2"; shift 2 ;;
    --signing-props) require_arg "$@"; SIGNING_PROPS="$2"; shift 2 ;;
    --env-file) require_arg "$@"; ENV_FILE="$2"; shift 2 ;;
    --output) require_arg "$@"; OUTPUT_AAB="$2"; shift 2 ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "ERROR: Unknown option: $1" >&2
      echo "Run with --help for usage." >&2
      exit 1
      ;;
  esac
done

# Expand leading ~ in path arguments
SIGNING_PROPS="${SIGNING_PROPS/#\~/$HOME}"
OUTPUT_AAB="${OUTPUT_AAB/#\~/$HOME}"
ENV_FILE="${ENV_FILE/#\~/$HOME}"

echo "=== Preflight checks ==="
for cmd in pnpm npx node keytool jarsigner python3 unzip; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: Missing required tool: $cmd" >&2
    exit 1
  fi
done

if [[ ! -f "$MOBILE_DIR/package.json" ]]; then
  echo "ERROR: Mobile app not found at $MOBILE_DIR" >&2
  exit 1
fi

if [[ -z "$JAVA_HOME" || ! -x "$JAVA_HOME/bin/java" ]]; then
  echo "ERROR: JAVA_HOME invalid or not found: ${JAVA_HOME:-<unset>}" >&2
  echo "Set JAVA_HOME to a JDK 17 installation and retry." >&2
  exit 1
fi

if [[ -z "$ANDROID_HOME" || ! -d "$ANDROID_HOME" ]]; then
  echo "ERROR: ANDROID_HOME not found: ${ANDROID_HOME:-<unset>}" >&2
  echo "Set ANDROID_HOME to your Android SDK directory (e.g. ~/Library/Android/sdk) and retry." >&2
  exit 1
fi

if [[ ! -f "$SIGNING_PROPS" ]]; then
  echo "ERROR: Signing credentials not found at $SIGNING_PROPS" >&2
  echo "Refusing to build without an existing release upload keystore." >&2
  echo "Create $SIGNING_PROPS (or pass --signing-props <path>) with:" >&2
  echo "  storeFile=/absolute/path/to/upload.keystore" >&2
  echo "  storePassword=..." >&2
  echo "  keyAlias=..." >&2
  echo "  keyPassword=..." >&2
  exit 1
fi

SIGNING_PROPS="$(cd "$(dirname "$SIGNING_PROPS")" && pwd)/$(basename "$SIGNING_PROPS")"
STORE_FILE="$(grep '^storeFile=' "$SIGNING_PROPS" | head -n 1 | cut -d= -f2- | tr -d '\r')"
STORE_FILE="${STORE_FILE/#\~/$HOME}"
if [[ -z "$STORE_FILE" || ! -f "$STORE_FILE" ]]; then
  echo "ERROR: Keystore file referenced in $SIGNING_PROPS not found: ${STORE_FILE:-<empty>}" >&2
  exit 1
fi

if [[ -n "$VERSION_CODE_OVERRIDE" && ! "$VERSION_CODE_OVERRIDE" =~ ^[1-9][0-9]*$ ]]; then
  echo "ERROR: --version-code must be a positive integer." >&2
  exit 1
fi

if [[ -n "$ENV_FILE" && ! -f "$ENV_FILE" ]]; then
  echo "ERROR: Specified --env-file not found: $ENV_FILE" >&2
  exit 1
fi

echo "Repo:    $REPO_ROOT"
echo "Java:    $("$JAVA_HOME/bin/java" -version 2>&1 | head -n 1)"
echo "Node:    $(node -v)"
echo "SDK:     $ANDROID_HOME"
echo "Signing: $SIGNING_PROPS"
echo "Output:  $OUTPUT_AAB"
echo "Disk:    $(df -h "$HOME" | awk 'NR==2 {print $4 " free (" $5 " used)"}')"

# 1. Ensure production mobile env is active (restoring local .env on exit if swapped)
ENV_BACKUP=""
ENV_CREATED=0
cleanup_env() {
  if [[ -n "$ENV_BACKUP" && -f "$ENV_BACKUP" ]]; then
    mv -f "$ENV_BACKUP" "$MOBILE_DIR/.env"
  elif [[ "$ENV_CREATED" -eq 1 ]]; then
    rm -f "$MOBILE_DIR/.env"
  fi
}
trap cleanup_env EXIT

ENV_SOURCE=""
if [[ -n "$ENV_FILE" ]]; then
  ENV_SOURCE="$ENV_FILE"
elif [[ -f "$REPO_ROOT/env/prod/mobile.env" ]]; then
  ENV_SOURCE="$REPO_ROOT/env/prod/mobile.env"
fi

if [[ -n "$ENV_SOURCE" ]]; then
  echo ""
  echo "=== Temporarily applying $ENV_SOURCE to apps/mobile/.env ==="
  if [[ -f "$MOBILE_DIR/.env" ]]; then
    ENV_BACKUP="$(mktemp "${TMPDIR:-/tmp}/instanct-mobile-env.XXXXXX")"
    cp -p "$MOBILE_DIR/.env" "$ENV_BACKUP"
  else
    ENV_CREATED=1
  fi
  cp -f "$ENV_SOURCE" "$MOBILE_DIR/.env"
elif [[ -f "$MOBILE_DIR/.env" ]]; then
  echo ""
  echo "=== Using existing apps/mobile/.env ==="
else
  echo "WARNING: Neither env/prod/mobile.env nor apps/mobile/.env found; proceeding with current environment." >&2
fi

export EXPO_PUBLIC_MODE=production
export EXPO_PUBLIC_UPDATE_CHANNEL=production

# 2. Verify PNG assets are genuine PNGs (avoid AAPT2 compile failures)
echo ""
echo "=== Checking PNG assets ==="
if command -v file >/dev/null 2>&1; then
  MISNAMED=$(find "$MOBILE_DIR/assets" -type f -name '*.png' -exec file {} + | grep -v 'PNG image data' || true)
  if [[ -n "$MISNAMED" ]]; then
    echo "WARNING: Found non-PNG file(s) with .png extension:"
    echo "$MISNAMED"
    echo "Converting locally to genuine PNG..."
    find "$MOBILE_DIR/assets" -type f -name '*.png' | while IFS= read -r png; do
      if ! file "$png" | grep -q 'PNG image data'; then
        if command -v sips >/dev/null 2>&1; then
          sips -s format png "$png" --out "$png" >/dev/null
          echo "Converted (sips): $png"
        else
          python3 -c '
import sys
from PIL import Image
p = sys.argv[1]
img = Image.open(p)
img.save(p, format="PNG")
print("Converted:", p, img.size, img.mode)
' "$png"
        fi
      fi
    done
  fi
fi

# 3. Install workspace dependencies for mobile only
if [[ "$SKIP_INSTALL" -eq 0 ]]; then
  echo ""
  echo "=== Installing mobile workspace dependencies ==="
  (cd "$REPO_ROOT" && pnpm install --frozen-lockfile --filter instanct-mobile-app...)
else
  echo ""
  echo "=== Skipping dependency install (--skip-install) ==="
fi

# 4. Prebuild Android project if needed
if [[ "$SKIP_PREBUILD" -eq 0 ]]; then
  if [[ ! -d "$ANDROID_DIR" ]]; then
    echo ""
    echo "=== Running expo prebuild --platform android --no-install ==="
    (cd "$MOBILE_DIR" && npx expo prebuild --platform android --no-install)
  else
    echo ""
    echo "=== android/ already exists — skipping fresh prebuild (use --skip-prebuild or remove apps/mobile/android/ to regenerate) ==="
  fi
else
  if [[ ! -d "$ANDROID_DIR" ]]; then
    echo "ERROR: --skip-prebuild set, but $ANDROID_DIR does not exist." >&2
    exit 1
  fi
fi

# 5. Ensure release signing config is wired into android/app/build.gradle
echo ""
echo "=== Configuring release signing in android/app/build.gradle ==="
python3 - "$ANDROID_DIR/app/build.gradle" "$SIGNING_PROPS" "$VERSION_CODE_OVERRIDE" <<'PYEOF'
import re
import sys
from pathlib import Path

gradle_path = Path(sys.argv[1])
props_path = sys.argv[2]
version_code_override = sys.argv[3]

content = gradle_path.read_text()

# Configure signingConfigs.release if not already configured
if "signingConfigs.release" not in content:
    old_debug_block = """    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }"""
    new_signing_block = f"""    signingConfigs {{
        debug {{
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }}
        release {{
            def uploadPropsFile = new File({props_path!r})
            if (uploadPropsFile.exists()) {{
                def uploadProps = new Properties()
                uploadPropsFile.withInputStream {{ uploadProps.load(it) }}
                def rawStoreFile = uploadProps['storeFile']?.replaceFirst('^~', System.getProperty('user.home'))
                storeFile file(rawStoreFile)
                storePassword uploadProps['storePassword']
                keyAlias uploadProps['keyAlias']
                keyPassword uploadProps['keyPassword']
            }}
        }}
    }}"""
    if old_debug_block not in content:
        raise SystemExit("ERROR: Could not find expected signingConfigs block in android/app/build.gradle")
    content = content.replace(old_debug_block, new_signing_block, 1)

    old_release_sign = "signingConfig signingConfigs.debug\n            def enableShrinkResources"
    new_release_sign = """def hasReleaseSigning = signingConfigs.release.storeFile != null && signingConfigs.release.storeFile.exists()
            if (!hasReleaseSigning) {
                throw new GradleException("Missing release signing config at " + """ + repr(props_path) + """)
            }
            signingConfig signingConfigs.release
            def enableShrinkResources"""
    if old_release_sign not in content:
        raise SystemExit("ERROR: Could not find expected release buildType signingConfig in android/app/build.gradle")
    content = content.replace(old_release_sign, new_release_sign, 1)
    print("Configured signingConfigs.release in", gradle_path)
else:
    updated_path, n = re.subn(
        r"def uploadPropsFile = new File\(['\"].*?['\"]\)",
        f"def uploadPropsFile = new File({props_path!r})",
        content,
        count=1,
    )
    if n == 1:
        content = updated_path
    print("signingConfigs.release already configured in", gradle_path)

if version_code_override:
    updated, count = re.subn(
        r'(\bversionCode\s+)\d+',
        rf'\g<1>{version_code_override}',
        content,
        count=1,
    )
    if count != 1:
        raise SystemExit("ERROR: Failed to override versionCode in android/app/build.gradle")
    content = updated
    print(f"Overrode versionCode to {version_code_override}")

gradle_path.write_text(content)
PYEOF

# 6. Build signed release AAB
echo ""
echo "=== Building signed release AAB ==="
GRADLE_ARGS=(app:bundleRelease --no-daemon)
if [[ "$CLEAN_BUILD" -eq 1 ]]; then
  GRADLE_ARGS=(clean "${GRADLE_ARGS[@]}")
fi
if [[ -n "$ABIS" ]]; then
  GRADLE_ARGS+=("-PreactNativeArchitectures=$ABIS")
fi

(cd "$ANDROID_DIR" && ./gradlew "${GRADLE_ARGS[@]}")

# 7. Copy & verify final artifact
AAB_SRC="$ANDROID_DIR/app/build/outputs/bundle/release/app-release.aab"
if [[ ! -f "$AAB_SRC" ]]; then
  echo "ERROR: Expected AAB not found at $AAB_SRC" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUTPUT_AAB")"
cp -f "$AAB_SRC" "$OUTPUT_AAB"

echo ""
echo "=== Verifying AAB ==="
VERIFY_OUT=$(jarsigner -verify "$OUTPUT_AAB" | head -n 5)
echo "$VERIFY_OUT"
if ! echo "$VERIFY_OUT" | grep -q "jar verified."; then
  echo "ERROR: AAB signature verification failed!" >&2
  exit 1
fi

echo ""
echo "=== Certificate Summary ==="
keytool -printcert -jarfile "$OUTPUT_AAB" | grep -E 'Owner:|Valid from:|SHA1:|SHA256:' | head -n 5

MANIFEST="$ANDROID_DIR/app/build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml"
if [[ -f "$MANIFEST" ]]; then
  echo ""
  echo "=== Manifest Summary ==="
  grep -E 'package=|versionCode=|versionName=|minSdkVersion=|targetSdkVersion=' "$MANIFEST" | head -n 10
  if grep -q 'android:debuggable="true"' "$MANIFEST"; then
    echo "ERROR: Release manifest is debuggable!" >&2
    exit 1
  fi
fi

AAB_BYTES="$(stat -f '%z' "$OUTPUT_AAB" 2>/dev/null || stat -c '%s' "$OUTPUT_AAB" 2>/dev/null || wc -c < "$OUTPUT_AAB" | tr -d ' ')"
if command -v sha256sum >/dev/null 2>&1; then
  AAB_SHA256="$(sha256sum "$OUTPUT_AAB" | awk '{print $1}')"
else
  AAB_SHA256="$(shasum -a 256 "$OUTPUT_AAB" | awk '{print $1}')"
fi

echo ""
echo "=== DONE ==="
echo "AAB:     $OUTPUT_AAB"
echo "Size:    $(ls -lh "$OUTPUT_AAB" | awk '{print $5}') ($AAB_BYTES bytes)"
echo "SHA-256: $AAB_SHA256"
echo "Disk:    $(df -h "$HOME" | awk 'NR==2 {print $4 " free (" $5 " used)"}')"
