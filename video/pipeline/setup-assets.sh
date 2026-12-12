#!/bin/bash
# Copy the KHS logos and the fonts (OFL, from the app's own dependencies) into build/assets.
set -e
cd "$(dirname "$0")"
ROOT=../..
mkdir -p assets/fonts
cp $ROOT/apps/mobile/assets/brand/svg/khs-logo-horizontal.svg $ROOT/apps/mobile/assets/brand/svg/khs-logo-vertical.svg $ROOT/apps/mobile/assets/brand/svg/khs-symbol.svg assets/
for w in 400Regular 600SemiBold 700Bold 800ExtraBold; do cp $ROOT/node_modules/@expo-google-fonts/noto-kufi-arabic/$w/NotoKufiArabic_$w.ttf assets/fonts/; done
for w in 600SemiBold 800ExtraBold; do cp $ROOT/node_modules/@expo-google-fonts/plus-jakarta-sans/$w/PlusJakartaSans_$w.ttf assets/fonts/; done
echo "assets ready"
