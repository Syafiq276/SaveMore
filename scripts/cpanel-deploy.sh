#!/bin/sh
set -e

DEPLOYPATH="${DEPLOYPATH:-/home3/syafiqde/public_html/SaveMore/}"
LOGDIR="/home3/syafiqde/logs"
LOGFILE="$LOGDIR/savemore-deploy.log"

/bin/mkdir -p "$LOGDIR" "$DEPLOYPATH"

{
  echo "============================================================"
  echo "[$(TZ=Asia/Kuala_Lumpur date '+%Y-%m-%d %H:%M:%S MYT')] SaveMore cPanel Deploy Started"
  echo "Repo Path : $(pwd)"
  echo "Target Dir: $DEPLOYPATH"
  echo "Branch    : $(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
  echo "Commit    : $(git log -1 --oneline 2>/dev/null || echo unknown)"
  echo "--- Clearing old assets ---"
  /bin/rm -rfv "$DEPLOYPATH/assets"
  echo "--- Copying fresh dist/ files ---"
  /bin/cp -Rv dist/assets dist/index.html dist/.htaccess "$DEPLOYPATH"
  echo "--- Resulting Target Directory ---"
  /bin/ls -la "$DEPLOYPATH"
  /bin/ls -la "$DEPLOYPATH/assets"
  echo "[$(TZ=Asia/Kuala_Lumpur date '+%Y-%m-%d %H:%M:%S MYT')] SaveMore cPanel Deploy Completed"
  echo ""
} >> "$LOGFILE" 2>&1
