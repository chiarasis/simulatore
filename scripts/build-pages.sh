#!/usr/bin/env bash
set -euo pipefail

destination=${1:?Indica una cartella di destinazione nuova}
site_dir="$(cd "$(dirname "$0")/../site" && pwd)"

mkdir "$destination"
cp -R "$site_dir"/{index.html,panel.html,css,js,vendor} "$destination/"
mkdir "$destination/assets"
tar -C "$site_dir/assets" --exclude='./model/interfaccia_titolo.mov' --exclude='./interfaccia_istruzioni.mov' --exclude='./video_schermi/*.mov' -cf - . | tar -C "$destination/assets" -xf -
sed '/^@font-face /d' "$site_dir/css/fonts.css" > "$destination/css/fonts.css"
touch "$destination/.nojekyll"
