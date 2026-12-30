#!/bin/sh
# Build locally and publish just the static files without switching branches.
set -eu
export BASE_PATH=/
npm run build
touch dist/.nojekyll
npm run check

# Use a temporary Git index so the source checkout and staged edits stay intact.
git_dir=$(git rev-parse --absolute-git-dir)
tmp=$(mktemp -d)
trap 'rm -f "$tmp/index" "$tmp/index.lock"; rmdir "$tmp"' EXIT
export GIT_INDEX_FILE="$tmp/index"
git -C dist --git-dir="$git_dir" --work-tree=. add -f --all -- .
tree=$(git write-tree)
python3 scripts/check_scrub.py --commit "$tree"

ref=refs/heads/gh-pages
set --
if git ls-remote --exit-code --heads origin "$ref" >/dev/null; then
    git fetch -q --no-tags origin "$ref"
    parent=$(git rev-parse FETCH_HEAD)
    if [ "$tree" = "$(git rev-parse "$parent^{tree}")" ]; then
        echo "The published files are already up to date."
        exit 0
    fi
    set -- -p "$parent"
elif [ "$?" -ne 2 ]; then
    echo "Could not check the remote Pages branch." >&2
    exit 1
fi

dirty=
if ! git diff --quiet || ! git diff --cached --quiet; then
    dirty=-dirty
fi
commit=$(git commit-tree "$tree" "$@" -m "Publish portfolio from $(git rev-parse --short HEAD)$dirty")
git push origin "$commit:$ref"
