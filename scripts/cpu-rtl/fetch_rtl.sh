#!/usr/bin/env bash
# Re-fetch the CPU RTL at the pinned commit using an owner-supplied repository.
set -euo pipefail
if [[ $# -ne 1 || ! $1 =~ ^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$ ]]; then
  echo "Usage: $0 OWNER/REPOSITORY" >&2
  exit 2
fi
repository=$1
SHA=75f2f7971bfd358b03445c36ee76adcb8b560803
cd "$(dirname "$0")/vendor"
for f in ALU.v Control.v EX_MEM.v ID_EX.v IF_ID.v Instruction_Memory.v MEM_WB.v Registers.v dataMem.v \
         bin2bcd.v debouncer.v decoder_7_seg.v timer_display.v sysClock.v Pyssembler.py memory.mem program.txt README.md; do
  gh api "repos/$repository/contents/$f?ref=$SHA" --jq .content | base64 -d > "$f"
done
