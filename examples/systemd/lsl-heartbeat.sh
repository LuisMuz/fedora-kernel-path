#!/usr/bin/bash
# Harmless example workload: writes a heartbeat line to the journal every 30 s.
set -euo pipefail
while true; do
    echo "lsl-heartbeat: alive at $(date --iso-8601=seconds)"
    sleep 30
done
