#!/bin/sh
# Runs every program in this folder and writes what happened to content/evidence/.
# Needs clang, rustc, node, blood, and Go (or mise, which fetches it).
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.blood/bin:$PATH"
out=../content/evidence bin=$(mktemp -d)
trap 'rm -rf "$bin"' EXIT
rm -rf "$out"; mkdir -p "$out"
if go version >/dev/null 2>&1; then go=go; else go="mise x go@1.27.5 -- go"; fi

# The lines after `// show`, up to `// end` or a closing brace at the margin, with one level of indent removed.
shown() { awk '/\/\/ end/ { exit } on && !(indent && /^}/) { print } /\/\/ show/ { on = 1 }' indent="$2" "$1" | sed "s/^$2//"; }
# page NAME LANGUAGE VERSION FILE INDENT < output
page() {
  { printf -- '---\nversion: %s\n---\n```%s\n' "$3" "$2"; shown "$4" "$5"; printf '```\n\n---\n\n```text\n'; cat; printf '```\n'; } > "$out/$1.md"
}
first_error() { awk '/^error|rejected/ { if (seen++) exit } seen { print }' | sed 's/[[:space:]]*$//' | awk 'NF || !blank { print } { blank = !NF }'; }

clang -w -O0 c.c -o "$bin/c0"; clang -w -O2 c.c -o "$bin/c2"
{ for _ in 1 2 3; do "$bin/c0"; done; echo "with -O2:"; "$bin/c2"; } | page c c "$(clang --version | head -1 | sed 's/.*clang version \([0-9.]*\).*/Clang \1/')" c.c '    '
$go run go.go | page go go "$($go version | cut -d' ' -f3 | sed 's/go/Go /')" go.go '	'
node javascript.mjs | page javascript javascript "Node $(node --version)" javascript.mjs ''
{ rustc rust.rs -o "$bin/r" 2>&1 || true; } | first_error | page rust rust "Rust $(rustc --version | cut -d' ' -f2)" rust.rs '    '
{ rustc during.rs -o "$bin/r" 2>&1 || true; } | first_error | page during-rust rust "Rust $(rustc --version | cut -d' ' -f2)" during.rs ''
cd blood
for p in push during edited; do
  { blood run "$p.main" 2>&1 || true; } | sed 's/ — .*//; s/ (borrowed at expr [0-9]*)//' > "$bin/$p"
done
cd ..
v="Blood $(blood -V | cut -d' ' -f2)"
first_error < "$bin/push" | page blood blood "$v" blood/push/push.blood '    '
page during-blood blood "$v" blood/during/during.blood '' < "$bin/during"
first_error < "$bin/edited" | page edited-blood blood "$v" blood/edited/edited.blood ''
