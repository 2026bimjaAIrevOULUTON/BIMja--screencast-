#!/usr/bin/env bash
# Build with JDK 17+ and Android SDK Platform 35 / Build Tools 35.0.0.
set -euo pipefail
if [[ $# -ne 2 ]]; then
    echo 'Usage: ./build.sh /path/to/release.keystore /path/to/connector.apk' >&2
    exit 2
fi
project="$(cd "$(dirname "$0")" && pwd)/app/src/main"
out_dir="$(dirname "$2")"
out_name="$(basename "$2")"
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
: "${sdk:?Set ANDROID_HOME to the Android SDK}"
: "${BIMJA_KEYSTORE_PASSWORD:?Set BIMJA_KEYSTORE_PASSWORD in the environment}"
key_alias="${BIMJA_KEY_ALIAS:-connector}"
tools="$sdk/build-tools/35.0.0"
android="$sdk/platforms/android-35/android.jar"
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
mkdir -p "$temp/generated" "$temp/classes" "$temp/dex"

"$tools/aapt2" compile --dir "$project/res" -o "$temp/resources.zip"
assets=()
if [[ -d "$project/assets" ]]; then assets+=(-A "$project/assets"); fi
"$tools/aapt2" link -o "$temp/resources.apk" -I "$android" --manifest "$project/AndroidManifest.xml" \
    --java "$temp/generated" "${assets[@]}" "$temp/resources.zip"

sources=()
while IFS= read -r -d '' file; do sources+=("$file"); done < <(find "$project/java" "$temp/generated" -type f -name '*.java' -print0)
javac -source 8 -target 8 -encoding UTF-8 -bootclasspath "$android:$tools/core-lambda-stubs.jar" -g:none -d "$temp/classes" "${sources[@]}"
(cd "$temp/classes" && zip -q -r "$temp/classes.jar" .)
"$tools/d8" --release --lib "$android" --min-api 23 --output "$temp/dex" "$temp/classes.jar"
(cd "$temp/dex" && zip -q -9 "$temp/resources.apk" classes.dex)
"$tools/zipalign" -f 4 "$temp/resources.apk" "$temp/aligned.apk"

"$tools/apksigner" sign --ks "$1" --ks-key-alias "$key_alias" --ks-pass env:BIMJA_KEYSTORE_PASSWORD \
    --key-pass env:BIMJA_KEYSTORE_PASSWORD --v1-signing-enabled true --v2-signing-enabled true \
    --v4-signing-enabled false --out "$temp/signed.apk" "$temp/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$temp/signed.apk" | tee "$temp/verified.txt"
for version in v1 v2; do
    grep -Eq "^Verified using $version scheme .*: true$" "$temp/verified.txt"
done
"$tools/zipalign" -c 4 "$temp/signed.apk"
bytes="$(wc -c < "$temp/signed.apk")"
if (( bytes > 49000 )); then
    echo "APK is $bytes bytes; release limit is 49000." >&2
    exit 1
fi
mkdir -p "$out_dir"
cp "$temp/signed.apk" "$out_dir/$out_name"
echo "Created $out_dir/$out_name ($bytes bytes)"
