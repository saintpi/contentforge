#!/usr/bin/env bash
# End-to-end check of the ContentForge auth API.
# Starts its own server on a free port with a throwaway data directory.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-8123}"
BASE="http://127.0.0.1:$PORT"
WORK="$(mktemp -d)"
DATA="$WORK/data"
PASS=0
FAIL=0

ok()   { PASS=$((PASS+1)); printf 'PASS  %s\n' "$1"; }
bad()  { FAIL=$((FAIL+1)); printf 'FAIL  %s -- %s\n' "$1" "$2"; }
check(){ if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "expected [$3] got [$2]"; fi; }
contains(){ case "$2" in *"$3"*) ok "$1";; *) bad "$1" "missing [$3] in [$2]";; esac; }

jar_admin="$WORK/admin.jar"
jar_member="$WORK/member.jar"
jar_anon="$WORK/anon.jar"

csrf() { awk '/cf_csrf/ {print $7}' "$1" 2>/dev/null | tail -1; }

req() { # method url jar [json]
  local method="$1" url="$2" jar="$3" data="${4:-}"
  if [ -n "$data" ]; then
    curl -s -o "$WORK/body" -w '%{http_code}' -X "$method" "$url" \
      -c "$jar" -b "$jar" -H 'Content-Type: application/json' \
      -H "X-CSRF-Token: $(csrf "$jar")" -d "$data" > "$WORK/code"
  else
    curl -s -o "$WORK/body" -w '%{http_code}' -X "$method" "$url" \
      -c "$jar" -b "$jar" -H "X-CSRF-Token: $(csrf "$jar")" > "$WORK/code"
  fi
  cat "$WORK/code"; echo
}

DATA_DIR="$DATA" PORT="$PORT" \
ADMIN_EMAIL=admin@studio.test ADMIN_PASSWORD='super-secret-1' \
ADMIN_NAME='Root Admin' PUBLIC_URL="$BASE" SETUP_TOKEN='setup-token-abc' \
  node "$ROOT/server/dist/index.js" > "$WORK/server.log" 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null' EXIT

for _ in $(seq 1 60); do
  if curl -sf -o /dev/null "$BASE/api/health"; then break; fi
  sleep 0.25
done
if ! curl -sf -o /dev/null "$BASE/api/health"; then
  echo "server did not start"; cat "$WORK/server.log"; exit 1
fi

# The SPA loads the page first and the server hands out the CSRF cookie then;
# curl needs the same priming step.
for j in "$jar_admin" "$jar_member" "$jar_anon"; do
  curl -s -o /dev/null -c "$j" "$BASE/api/health"
done

echo "== 1. health =="
c=$(curl -s -o "$WORK/body" -w '%{http_code}' "$BASE/api/health" -c "$jar_anon")
check "GET /api/health -> 200" "$c" "200"
contains "health payload" "$(cat "$WORK/body")" '"status":"ok"'

echo
echo "== 2. unauthenticated =="
c=$(curl -s -o "$WORK/body" -w '%{http_code}' "$BASE/api/auth/me" -c "$jar_anon")
check "GET /api/auth/me (no cookie) -> 401" "$c" "401"

echo
echo "== 2b. setup status =="
c=$(curl -s -o "$WORK/body" -w '%{http_code}' "$BASE/api/auth/setup-status" -c "$jar_anon")
check "GET /api/auth/setup-status -> 200" "$c" "200"
contains "an existing workspace does not need setup" "$(cat "$WORK/body")" '"needsSetup":false'
c=$(req POST "$BASE/api/auth/setup" "$jar_anon" '{"token":"setup-token-abc","email":"second@studio.test","name":"Second Admin","password":"another-pass-9"}')
check "POST setup on a workspace that already has accounts -> 409" "$c" "409"

echo
echo "== 3. sign in with the bootstrapped admin =="
c=$(req POST "$BASE/api/auth/signin" "$jar_admin" '{"email":"admin@studio.test","password":"wrong-password"}')
check "POST signin (wrong password) -> 401" "$c" "401"
contains "generic error message" "$(cat "$WORK/body")" 'Invalid email or password'
c=$(req POST "$BASE/api/auth/signin" "$jar_admin" '{"email":"nosuchuser@studio.test","password":"wrong-password"}')
check "POST signin (unknown email) -> 401" "$c" "401"
contains "unknown email gets the same message" "$(cat "$WORK/body")" 'Invalid email or password'
c=$(req POST "$BASE/api/auth/signin" "$jar_admin" '{"email":"admin@studio.test","password":"super-secret-1"}')
check "POST signin (admin) -> 200" "$c" "200"
contains "admin role returned" "$(cat "$WORK/body")" '"role":"admin"'
c=$(req GET "$BASE/api/auth/me" "$jar_admin")
check "GET /api/auth/me (admin cookie) -> 200" "$c" "200"
contains "me returns the admin email" "$(cat "$WORK/body")" 'admin@studio.test'

echo
echo "== 4. CSRF protection =="
c=$(curl -s -o "$WORK/body" -w '%{http_code}' -X POST "$BASE/api/auth/signout" -b "$jar_admin")
check "POST signout without CSRF header -> 403" "$c" "403"
c=$(curl -s -o "$WORK/body" -w '%{http_code}' -X POST "$BASE/api/auth/signout" -b "$jar_admin" \
  -H "X-CSRF-Token: not-the-right-token")
check "POST signout with a wrong CSRF token -> 403" "$c" "403"

echo
echo "== 5. invite flow =="
c=$(req POST "$BASE/api/auth/invites" "$jar_admin" '{"email":"member@studio.test","name":"Sam Rivera"}')
check "POST /api/auth/invites (admin) -> 201" "$c" "201"
INVITE_URL=$(grep -o '"url":"[^"]*"' "$WORK/body" | head -1 | sed 's/"url":"//;s/"$//')
INVITE_TOKEN=$(grep -o '"token":"[^"]*"' "$WORK/body" | head -1 | sed 's/"token":"//;s/"$//')
contains "invite link points at the app" "$INVITE_URL" '#/invite/'
[ -n "$INVITE_TOKEN" ] && ok "invite token returned" || bad "invite token returned" "missing"

c=$(req POST "$BASE/api/auth/invites" "$jar_anon" '{"email":"nope@studio.test"}')
check "POST /api/auth/invites (non-admin) -> 401" "$c" "401"

c=$(req POST "$BASE/api/auth/invites/accept" "$jar_member" "{\"token\":\"$INVITE_TOKEN\",\"name\":\"Sam Rivera\",\"password\":\"member-pass-1\"}")
check "POST invite accept -> 201" "$c" "201"
contains "member role created" "$(cat "$WORK/body")" '"role":"member"'
c=$(req GET "$BASE/api/auth/me" "$jar_member")
check "GET /api/auth/me (member cookie) -> 200" "$c" "200"

c=$(req POST "$BASE/api/auth/invites/accept" "$jar_anon" "{\"token\":\"$INVITE_TOKEN\",\"name\":\"Someone Else\",\"password\":\"member-pass-1\"}")
check "invite token cannot be reused -> 403" "$c" "403"

echo
echo "== 6. member sign in =="
c=$(req POST "$BASE/api/auth/signin" "$jar_member" '{"email":"member@studio.test","password":"member-pass-1"}')
check "POST signin (member) -> 200" "$c" "200"

echo
echo "== 7. rate limiting =="
# A throwaway address keeps the member's own bucket clean for later checks.
for i in 1 2 3 4 5; do
  req POST "$BASE/api/auth/signin" "$jar_member" '{"email":"brute@studio.test","password":"wrong"}' > /dev/null
done
c=$(req POST "$BASE/api/auth/signin" "$jar_member" '{"email":"brute@studio.test","password":"wrong"}')
check "signin after 5 failures -> 429" "$c" "429"
c=$(req POST "$BASE/api/auth/signin" "$jar_member" '{"email":"brute@studio.test","password":"wrong"}')
check "correct password still blocked by backoff -> 429" "$c" "429"
c=$(req GET "$BASE/api/health" "$jar_anon")
check "health endpoint still answers while blocked -> 200" "$c" "200"
c=$(req POST "$BASE/api/auth/invites/accept" "$jar_anon" '{"token":"bogus-token","name":"X","password":"member-pass-1"}')
check "invite accept with an unknown token -> 403" "$c" "403"
for i in 1 2 3 4 5; do
  req POST "$BASE/api/auth/invites/accept" "$jar_anon" '{"token":"bogus-token","name":"X","password":"member-pass-1"}' > /dev/null
done
c=$(req POST "$BASE/api/auth/invites/accept" "$jar_anon" '{"token":"bogus-token","name":"X","password":"member-pass-1"}')
check "invite accept is rate limited too -> 429" "$c" "429"

echo
echo "== 8. admin user list =="
c=$(req GET "$BASE/api/auth/users" "$jar_admin")
check "GET /api/auth/users (admin) -> 200" "$c" "200"
contains "roster lists the member" "$(cat "$WORK/body")" 'member@studio.test'
MEMBER_ID=$(grep -o '"id":"[^"]*","email":"member@studio.test"' "$WORK/body" | sed 's/"id":"//;s/","email.*//')
[ -n "$MEMBER_ID" ] && ok "member id read from the roster" || bad "member id read from the roster" "missing"
if grep -q 'passwordHash' "$WORK/body"; then bad "no password hashes in the roster" "hash leaked"; else ok "no password hashes in the roster"; fi
c=$(req GET "$BASE/api/auth/users" "$jar_member")
check "GET /api/auth/users (member) -> 403" "$c" "403"

echo
echo "== 9. disable the member =="
c=$(req POST "$BASE/api/auth/users/$MEMBER_ID/disable" "$jar_admin")
check "POST disable -> 200" "$c" "200"
c=$(req POST "$BASE/api/auth/signin" "$jar_anon" '{"email":"member@studio.test","password":"member-pass-1"}')
check "disabled member cannot sign in -> 401" "$c" "401"
c=$(req GET "$BASE/api/auth/me" "$jar_member")
check "disabled member session revoked -> 401" "$c" "401"
c=$(req POST "$BASE/api/auth/users/$MEMBER_ID/enable" "$jar_admin")
check "POST enable -> 200" "$c" "200"
c=$(req POST "$BASE/api/auth/signin" "$jar_anon" '{"email":"member@studio.test","password":"member-pass-1"}')
check "re-enabled member can sign in -> 200" "$c" "200"

echo
echo "== 10. password reset =="
c=$(req POST "$BASE/api/auth/users/$MEMBER_ID/password-reset" "$jar_admin")
check "POST password-reset -> 200" "$c" "200"
RESET_TOKEN=$(grep -o '"token":"[^"]*"' "$WORK/body" | head -1 | sed 's/"token":"//;s/"$//')
c=$(req POST "$BASE/api/auth/password-reset" "$jar_anon" "{\"token\":\"$RESET_TOKEN\",\"password\":\"brand-new-pass-2\"}")
check "POST password-reset accept -> 200" "$c" "200"
c=$(req POST "$BASE/api/auth/signin" "$jar_anon" '{"email":"member@studio.test","password":"brand-new-pass-2"}')
check "sign in with the new password -> 200" "$c" "200"
c=$(req POST "$BASE/api/auth/password-reset" "$jar_anon" "{\"token\":\"$RESET_TOKEN\",\"password\":\"another-pass-3\"}")
check "reset token cannot be reused -> 403" "$c" "403"

echo
echo "== 11. sign out invalidates the session =="
c=$(req POST "$BASE/api/auth/signout" "$jar_admin")
check "POST signout -> 200" "$c" "200"
c=$(req GET "$BASE/api/auth/me" "$jar_admin")
check "GET /api/auth/me after signout -> 401" "$c" "401"

echo
echo "== 12. no secrets on disk =="
DB="$DATA/contentforge.json"
if grep -q 'super-secret-1\|member-pass-1\|brand-new-pass-2' "$DB"; then
  bad "database holds no plaintext password" "plaintext found"
else
  ok "database holds no plaintext password"
fi
if grep -q "$INVITE_TOKEN" "$DB"; then
  bad "database stores only the invite token hash" "raw token found"
else
  ok "database stores only the invite token hash"
fi
if grep -q 'scrypt\$1\$' "$DB"; then
  ok "password hash is a versioned scrypt string"
else
  bad "password hash is a versioned scrypt string" "not found"
fi
if grep -qE 'super-secret-1|member-pass-1|brand-new-pass-2' "$WORK/server.log"; then
  bad "server log holds no passwords" "password found in the log"
else
  ok "server log holds no passwords"
fi

echo
echo "== 13. first-run setup on an empty workspace =="
# A second server with no ADMIN_* variables: only SETUP_TOKEN. This is the
# path an owner uses when the environment variables were never configured.
PORT2=$((PORT + 1))
BASE2="http://127.0.0.1:$PORT2"
DATA2="$WORK/data2"
JAR2="$WORK/setup.jar"
DATA_DIR="$DATA2" PORT="$PORT2" \
SETUP_TOKEN='fresh-setup-token' PUBLIC_URL="$BASE2" \
  node "$ROOT/server/dist/index.js" > "$WORK/server2.log" 2>&1 &
SERVER2_PID=$!
for _ in $(seq 1 60); do
  if curl -sf -o /dev/null "$BASE2/api/health"; then break; fi
  sleep 0.25
done
if ! curl -sf -o /dev/null "$BASE2/api/health"; then
  bad "second server did not start" "no health response"
else
  ok "second server started"
  curl -s -o /dev/null -c "$JAR2" "$BASE2/api/health"

  c=$(curl -s -o "$WORK/body" -w '%{http_code}' "$BASE2/api/auth/setup-status" -c "$JAR2")
  check "GET setup-status on an empty workspace -> 200" "$c" "200"
  contains "empty workspace reports needsSetup" "$(cat "$WORK/body")" '"needsSetup":true'

  c=$(req POST "$BASE2/api/auth/setup" "$JAR2" '{"token":"wrong-token","email":"owner@studio.test","name":"Owner","password":"owner-pass-1"}')
  check "POST setup with the wrong token -> 403" "$c" "403"

  c=$(req POST "$BASE2/api/auth/setup" "$JAR2" '{"token":"fresh-setup-token","email":"owner@studio.test","name":"Owner","password":"owner-pass-1"}')
  check "POST setup with the right token -> 201" "$c" "201"
  contains "the first account is an admin" "$(cat "$WORK/body")" '"role":"admin"'

  c=$(req GET "$BASE2/api/auth/me" "$JAR2")
  check "the setup session is signed in -> 200" "$c" "200"

  c=$(req POST "$BASE2/api/auth/setup" "$JAR2" '{"token":"fresh-setup-token","email":"second@studio.test","name":"Second","password":"second-pass-1"}')
  check "the setup token cannot create a second admin -> 409" "$c" "409"

  c=$(req POST "$BASE2/api/auth/signin" "$JAR2" '{"email":"owner@studio.test","password":"owner-pass-1"}')
  check "the owner can sign in afterwards -> 200" "$c" "200"
fi
kill $SERVER2_PID 2>/dev/null

echo
printf 'RESULT  %s passed, %s failed\n' "$PASS" "$FAIL"
rm -rf "$WORK"
[ "$FAIL" -eq 0 ]
