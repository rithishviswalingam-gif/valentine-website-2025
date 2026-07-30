#!/usr/bin/env bash
# Admin script: mark a ResumePixel session as paid
# Usage: bash mark-paid.sh <sessionId>
# This is called by the lead agent when a Stripe payment inbox notification arrives.

set -e

SESSION_ID="$1"
SESSIONS_FILE="/home/team/shared/site/data/sessions.json"

if [ -z "$SESSION_ID" ]; then
  echo "❌ Usage: bash mark-paid.sh <sessionId>"
  exit 1
fi

if [ ! -f "$SESSIONS_FILE" ]; then
  echo "❌ Sessions file not found at $SESSIONS_FILE"
  exit 1
fi

# Check if session exists
if ! grep -q "\"$SESSION_ID\"" "$SESSIONS_FILE"; then
  echo "❌ Session $SESSION_ID not found"
  exit 1
fi

# Update status from "uploaded" to "paid"
node -e "
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('$SESSIONS_FILE', 'utf-8'));
if (!data['$SESSION_ID']) {
  console.log('❌ Session not found');
  process.exit(1);
}
if (data['$SESSION_ID'].status !== 'uploaded') {
  console.log('⚠️  Session already has status: ' + data['$SESSION_ID'].status);
}
data['$SESSION_ID'].status = 'paid';
fs.writeFileSync('$SESSIONS_FILE', JSON.stringify(data, null, 2));
console.log('✅ Session $SESSION_ID marked as paid');
"

echo "Done."
