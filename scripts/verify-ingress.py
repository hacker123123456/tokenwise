"""Run only after approval of the protected diagnostic deployment. No browser trace or persistent profile."""
import getpass
import os
import re
import secrets
import sys
import warnings
from playwright.sync_api import sync_playwright

ORIGIN = "https://tokenwise-sigma.vercel.app"
PATH = "/api/internal/ingress-check"
MARKER = "192.0.2.123"  # Reserved TEST-NET-1
REQUIRED = ("productionMetadataValid", "canonicalHostAndOriginValid", "aiAndEmailDisabled",
            "singleAddressValid", "forwardingConsistent", "markerAbsent", "baselineReady")


def verify(page, token):
    run = secrets.token_hex(16)
    evidence = []
    requests = []
    session = page.context.new_cdp_session(page)

    def identify(event):
        req = event["request"]
        if req["url"] == ORIGIN + PATH and req["method"] == "POST" and "redirectResponse" not in event:
            requests.append(event["requestId"])

    def observe(event):
        # Correlate network-stack evidence by transient CDP ID, never retain header values.
        headers = {k.lower(): v for k, v in event["headers"].items()}
        if headers.get("x-ingress-run") == run:
            expected = ("baseline", "challenge")[len(evidence)] if len(evidence) < 2 else None
            if (expected is not None and headers.get("x-ingress-phase") == expected
                    and headers.get("x-forwarded-for") == (MARKER if expected == "challenge" else None)):
                evidence.append(event["requestId"])
            else:
                evidence.append(None)

    session.on("Network.requestWillBeSent", identify)
    session.on("Network.requestWillBeSentExtraInfo", observe)
    session.send("Network.enable")

    def authorize(route):
        req = route.request
        if (req.url != ORIGIN + PATH or req.method != "POST" or req.redirected_from is not None
                or req.headers.get("x-ingress-run") != run or req.headers.get("x-ingress-phase") != phase):
            return route.abort()
        # Keep the operator token out of the page's JavaScript and browser storage.
        route.continue_(headers={**req.headers, "authorization": "Bearer " + token})

    page.route(ORIGIN + PATH, authorize)
    for phase in ("baseline", "challenge"):
        headers = {"x-ingress-phase": phase, "x-ingress-run": run}
        if phase == "challenge":
            headers["x-forwarded-for"] = MARKER
        result = page.evaluate("""async ([path, headers]) => {
          const r = await fetch(path, {method: "POST", mode: "same-origin", credentials: "same-origin",
            cache: "no-store", redirect: "error", headers});
          if (r.status !== 200 || r.headers.get("cache-control") !== "no-store") return null;
          return r.json();
        }""", [PATH, headers])
        if not isinstance(result, dict) or not all(result.get(k) is True for k in REQUIRED):
            print(phase, "FAIL")
            return False
        if phase == "challenge" and result.get("baselineMatches") is not True:
            return False
        print(phase, "PASS")
    if len(requests) != 2 or requests[0] == requests[1] or evidence != requests:
        print("Browser dispatch INCONCLUSIVE")
        return False
    print("Browser dispatch and baseline comparison PASS")
    print("AI proxy intentionally disabled", result.get("aiProxyDisabled") is True)
    print("AI identity accepted", result.get("aiIdentityAccepted") is True)
    print("AI secret format valid", result.get("aiSecretValid") is True)
    return True


def main():
    if not sys.stdin.isatty() or any(k in os.environ for k in ("DEBUG", "DEBUGP", "PWDEBUG", "SSLKEYLOGFILE")):
        return False
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=False)
        context = browser.new_context(service_workers="block")
        page = context.new_page()
        page.goto(ORIGIN + "/calculator", wait_until="domcontentloaded")
        input("Sign in through Vercel and return to the canonical calculator. Press Enter here. ")
        if page.url.split("?")[0] != ORIGIN + "/calculator":
            return False
        with warnings.catch_warnings():
            warnings.simplefilter("error", getpass.GetPassWarning)
            token = getpass.getpass("Temporary diagnostic token (hidden): ")
        return bool(re.fullmatch("[a-f0-9]{64}", token)) and verify(page, token)


if __name__ == "__main__":
    try:
        passed = main()
    except (Exception, KeyboardInterrupt):
        passed = False  # Never print Playwright errors, which can contain request details.
    if not passed:
        sys.exit("Ingress unverified. Stop.")
