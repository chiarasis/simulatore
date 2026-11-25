#!/usr/bin/env bash
set -euo pipefail

destination=${1:?Indica una cartella di destinazione nuova}
site_dir="$(cd "$(dirname "$0")/../site" && pwd)"

mkdir "$destination"
cp -R "$site_dir"/{index.html,panel.html,assets,css,js,vendor} "$destination/"
sed '/^@font-face /d' "$site_dir/css/fonts.css" > "$destination/css/fonts.css"
touch "$destination/.nojekyll"
