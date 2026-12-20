"""Run after npm run build. Requires Python Playwright and Chromium or PW_CHANNEL."""
import csv
import json
import os
import re
import socket
import subprocess
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "tokenwise:workloads:v1"
SIZES = [(375, 812), (390, 844), (393, 852), (768, 1024), (1024, 768), (1440, 900)]


@contextmanager
def production_server():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        host, port = sock.getsockname()
    url = f"http://{host}:{port}"
    with subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start",
                           "-H", host, "-p", str(port)], cwd=ROOT,
                          env={**os.environ, "AI_PRODUCTION_ENABLED": "false", "GEMINI_API_KEY": "",
                               "LEAD_EMAIL_ENABLED": "false", "REPORT_EMAIL_ENABLED": "false", "RESEND_API_KEY": "",
                               "SUPABASE_URL": "", "SUPABASE_SERVICE_ROLE_KEY": ""}) as server:
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError("Next.js exited before startup")
                try:
                    with urlopen(url, timeout=1):
                        break
                except URLError:
                    time.sleep(0.1)
            else:
                raise TimeoutError("Next.js did not start")
            yield url
        finally:
            server.terminate()


def button(scope, name):
    return scope.get_by_role("button", name=name, exact=True)


def fits(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.viewport_size


def saved(page):
    return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)


def exercise(page, url):
    page.goto(url)
    fits(page)
    if page.viewport_size["width"] < 640:
        menu = button(page, "Open menu")
        menu.press("Enter")
        expect(button(page, "Close menu")).to_have_attribute("aria-expanded", "true")
        page.keyboard.press("Escape")
        expect(menu).to_be_focused()
    expect(page.get_by_text("Mock social proof", exact=False)).to_be_visible()
    expect(page.get_by_role("link", name="Calculate my savings")).to_be_visible()
    for summary in page.locator("#faq summary").all():
        summary.press("Enter")
        expect(summary.locator("..").locator("p")).to_be_visible()
        fits(page)
    page.get_by_role("main").get_by_role("link", name="Enter workloads").click()
    groups = page.get_by_role("group")
    expect(groups).to_have_count(1)
    fits(page)
    button(page, "Review workloads").click()
    expect(button(page, "Calculate savings")).to_have_count(0)
    provider = page.get_by_label("Current provider")
    expect(provider).to_be_focused()
    expect(provider).to_have_attribute("aria-invalid", "true")
    provider.select_option(index=1)
    model = page.get_by_label("Current model")
    provider.press("Tab")
    expect(model).to_be_focused()
    model.select_option(index=1)
    expect(page.get_by_role("complementary")).to_be_visible()
    fits(page)
    provider.select_option(index=2)
    expect(model).to_have_value("")
    name = page.get_by_label("Workload name")
    name.press_sequentially("Keep me")
    expect(name).to_be_focused()
    before = saved(page)
    load = button(page, "Load example")
    load.click()
    dialog = page.get_by_role("alertdialog")
    cancel = button(dialog, "Cancel")
    expect(cancel).to_be_focused()
    expect(dialog).to_have_accessible_name("Load example workload?")
    fits(page)
    page.keyboard.press("Tab")
    expect(button(dialog, "Append example")).to_be_focused()
    page.keyboard.press("Escape")
    expect(load).to_be_focused()
    assert saved(page) == before
    load.click()
    button(dialog, "Append example").click()
    expect(groups).to_have_count(2)
    assert saved(page)["lines"][0] == before["lines"][0]
    button(page, "Remove Workload 1").click()
    cancel.click()
    expect(groups).to_have_count(2)
    load.click()
    button(dialog, "Replace all").click()
    expect(groups).to_have_count(1)
    expect(name).to_be_focused()
    button(page, "Reset").click()
    cancel.click()
    original = saved(page)
    assert original["lines"][0]["example"]
    button(page, "Duplicate Workload 1").click()
    expect(groups).to_have_count(2)
    expect(name.last).to_be_focused()
    name.last.fill("Second")
    page.reload()
    expect(name.last).to_have_value("Second")
    button(page, "Review workloads").click()
    expect(page.get_by_role("heading", name="Workload review")).to_be_focused()
    fits(page)
    calculate = button(page, "Calculate savings")
    results = page.get_by_role("region", name="Savings estimate")
    calculate.click()
    expect(page.get_by_role("heading", name="Savings estimate")).to_be_focused()
    expect(results.get_by_role("article")).to_have_count(2)
    fits(page)
    page.get_by_role("button", name=re.compile("^Edit workload 2")).click()
    expect(name.last).to_be_focused()
    expect(results).to_have_count(0)
    page.get_by_label("Can wait up to 24 hours").last.fill("40")
    button(page, "Review workloads").click()
    expect(results).to_have_count(0)
    calculate.click()
    expect(results).to_contain_text("Batch ")
    fits(page)
    page.get_by_role("button", name=re.compile("^Duplicate workload 2")).click()
    expect(groups).to_have_count(3)
    expect(name.last).to_be_focused()
    button(page, "Remove Workload 3").click()
    button(dialog, "Delete workload").click()
    expect(groups).to_have_count(2)
    button(page, "Review workloads").click()
    calculate.click()
    delete = page.get_by_role("button", name=re.compile("^Delete workload 2"))
    delete.click()
    cancel.click()
    expect(delete).to_be_focused()
    delete.click()
    button(dialog, "Delete workload").click()
    expect(page.locator("dl")).to_have_count(1)
    expect(results.get_by_role("article")).to_have_count(1)
    expect(results).to_contain_text("Keep current setup")
    expect(results).to_contain_text("$196.00")
    assert saved(page) == original
    button(page, "Reset all").click()
    cancel.click()
    assert saved(page) == original
    page.get_by_role("button", name=re.compile("^Delete workload 1")).click()
    button(dialog, "Delete workload").click()
    expect(button(page, "Add workload")).to_be_focused()
    page.reload()
    expect(groups).to_have_count(0)
    load.click()
    expect(groups).to_have_count(1)
    button(page, "Review workloads").click()
    button(page, "Reset all").click()
    button(dialog, "Reset all").click()
    expect(name).to_have_value("")
    assert saved(page) is None
    button(page, "Add workload").click()
    button(page, "Remove Workload 2").click()
    expect(groups).to_have_count(1)
    expect(dialog).to_have_count(0)


def financial_checks(page):
    button(page, "Load example").click()
    for label, value in [("Requests per month", "100000"), ("Avg. input tokens", "4000"),
                         ("Avg. output tokens", "500"), ("Repeated input prefix", "80"),
                         ("Can wait up to 24 hours", "50")]:
        field = page.get_by_label(label)
        field.click()
        field.select_text()
        field.press_sequentially(value)
        expect(field).to_have_value(value)
    assert saved(page)["lines"][0]["prefix"] == "80"
    review = button(page, "Review workloads")
    calculate = button(page, "Calculate savings")
    results = page.get_by_role("region", name="Savings estimate")
    review.click()
    calculate.press("Enter")
    expect(page.get_by_role("heading", name="Savings estimate")).to_be_focused()
    for amount in ("$1,300.00", "$975.00", "$325.00", "$437.00", "$112.00"):
        expect(results).to_contain_text(amount)
    results.locator("summary").filter(has_text="Token accounting").first.press("Enter")
    expect(results.get_by_text("No hits", exact=False).first).to_be_visible()
    expect(results).to_contain_text("Cache creation costs extra")
    fits(page)
    button(page, "Add workload").click()
    expect(results).to_have_count(0)
    button(page, "Remove Workload 2").click()
    button(page, "Duplicate Workload 1").click()
    page.get_by_label("Current provider").last.select_option("groq")
    page.get_by_label("Current model").last.select_option("llama-3.1-8b-instant")
    review.click()
    expect(results).to_have_count(0)
    calculate.click()
    expect(results).to_contain_text("Partial estimate")
    expect(results).to_contain_text("provider quote")
    fits(page)
    page.get_by_role("button", name=re.compile("^Delete workload 1")).click()
    button(page.get_by_role("alertdialog"), "Delete workload").click()
    expect(results).to_contain_text("No priced workloads")
    expect(results).not_to_contain_text("$975.00")
    page.reload()
    expect(results).to_have_count(0)


def intake_checks(page, url):
    # The isolated production build must keep paid usage disabled.
    endpoint = "/api/ai/extract-workloads"
    response = page.request.post(url + endpoint, data={"description": "Claude 50k support requests monthly"})
    assert response.status == 503, response.status
    page.evaluate("key => localStorage.removeItem(key)", KEY)
    page.goto(url + "/calculator")
    button(page, "Load example").click()
    original = saved(page)
    calls = []
    draft = dict(original["lines"][0], id=str(uuid.uuid4()), example=False, requests="100000",
                 input="4000", output="500", batch="50", prefix="80", name="")
    incomplete = dict(draft, id=str(uuid.uuid4()), model="", input="")
    def simulate(route):
        calls.append(route.request.post_data_json)
        if len(calls) == 1:
            route.fulfill(json=response.json())
        elif len(calls) == 2:
            route.fulfill(json={"lines": [draft, incomplete], "notes": [[], ["Unknown model."]]})
        else:
            route.fulfill(json={"lines": [draft], "notes": [["Suggested task · Chat."]]})
    page.route("**" + endpoint, simulate)
    ai = button(page, "Describe with AI")
    example = button(page, "Try support example")
    extract = button(page, "Extract workloads")
    heading = page.get_by_role("heading", name="Check extracted workloads")
    def start():
        ai.click()
        example.click()
        extract.click()
        expect(heading).to_be_focused()
        fits(page)
    ai.click()
    example.click()
    expect(page.get_by_label("Workload description")).to_have_value(re.compile("OpenAI"))
    assert not calls
    fits(page)
    extract.press("Enter")
    expect(page.get_by_role("main").get_by_role("alert")).to_contain_text("manual entry")
    button(page, "Retry extraction").click()
    expect(heading).to_be_focused()
    expect(page.get_by_text("Missing ·", exact=False)).to_be_visible()
    button(page, "Append workloads").click()
    expect(page.get_by_label("Current model").last).to_have_attribute("aria-invalid", "true")
    button(page, "Remove Workload 2").click()
    page.get_by_label("Requests per month").fill("95000")
    button(page, "Cancel import").click()
    assert saved(page) == original
    start()
    button(page, "Append workloads").click()
    result = saved(page)["lines"]
    assert len(result) == 2 and result[0] == original["lines"][0]
    start()
    replace = button(page, "Replace existing workloads")
    replace.click()
    dialog = page.get_by_role("alertdialog")
    button(dialog, "Cancel").click()
    assert saved(page)["lines"] == result
    replace.click()
    button(dialog, "Replace all").click()
    expect(page.get_by_label("Workload name")).to_be_focused()
    assert saved(page)["lines"] == [draft]
    button(page, "Review workloads").click()
    button(page, "Calculate savings").click()
    region = page.get_by_role("region", name="Savings estimate")
    expect(region).to_contain_text("$975.00")
    expect(region).to_contain_text("$112.00")
    fits(page)
    assert len(calls) == 4 and all(list(c) == ["description"] for c in calls)


def storage_and_limit(page, url):
    page.goto(url + "/calculator")
    load = button(page, "Load example")
    expect(load).to_be_visible()
    for raw in ("{bad", json.dumps({"version": 0, "lines": []})):
        page.evaluate("([key, raw]) => localStorage.setItem(key, raw)", [KEY, raw])
        page.reload()
        expect(page.get_by_role("main").get_by_role("alert")).to_contain_text("incompatible")
        assert page.evaluate("key => localStorage.getItem(key)", KEY) == raw
    load.click()
    for _ in range(19):
        button(page, "Duplicate Workload 1").click()
    expect(button(page, "Add workload")).to_be_disabled()
    load.click()
    dialog = page.get_by_role("alertdialog")
    expect(button(dialog, "Append example")).to_be_disabled()
    button(dialog, "Cancel").click()
    assert len(saved(page)["lines"]) == 20
    button(page, "Describe with AI").click()
    button(page, "Try support example").click()
    button(page, "Extract workloads").click()
    expect(button(page, "Append workloads")).to_be_disabled()
    button(page, "Cancel import").click()
    assert len(saved(page)["lines"]) == 20
    page.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
    page.reload()
    expect(page.get_by_role("main").get_by_role("alert")).to_contain_text("unavailable")
    load.click()
    button(page, "Review workloads").click()
    expect(page.locator("dl")).to_have_count(1)
    expect(page.get_by_role("main").get_by_role("alert")).to_contain_text("saved")


def lead_checks(page, original):
    # No real admission or delivery, even if the fetch mock stops matching.
    page.route("**/api/leads", lambda route: route.abort())
    page.evaluate("""() => {
      const originalFetch = window.fetch;
      window.leadRequests = [];
      window.fetch = async (path, options) => {
        if (path !== '/api/leads') return originalFetch(path, options);
        window.leadRequests.push(JSON.parse(options.body));
        if (window.leadRequests.at(-1).purpose === "report")
          return Response.json({ok:true,slug:"a".repeat(64),email:"accepted"},{status:202});
        const status = [503,429,202][window.leadRequests.length-1];
        await new Promise(resolve => setTimeout(resolve, 450));
        return Response.json({ok:status===202}, {status});
      };
    }""")
    form = page.locator("details").filter(has_text="Want help reducing your AI costs?")
    form.locator("summary").press("Enter")
    name = form.get_by_label("Full name")
    email = form.get_by_label("Contact email")
    consent = form.get_by_role("checkbox")
    submit = button(form, "Request review")
    expect(consent).not_to_be_checked()
    submit.click()
    expect(name).to_be_focused()
    expect(consent).to_have_attribute("aria-invalid", "true")
    name.fill("Synthetic Review")
    email.fill("invalid")
    submit.click()
    expect(email).to_be_focused()
    expect(email).to_have_attribute("aria-describedby", "review-email-error")
    email.fill("synthetic@example.invalid")
    submit.click()
    expect(consent).to_be_focused()
    assert page.evaluate("window.leadRequests.length") == 0
    consent.check()
    fits(page)
    submit.evaluate("(b) => { b.click(); b.click(); }")
    expect(button(form, "Submitting…")).to_be_disabled()
    expect(form).to_contain_text("couldn’t confirm")
    expect(name).to_have_value("Synthetic Review")
    submit.click()
    expect(form).to_contain_text("limit reached")
    submit.click()
    expect(form).to_contain_text("request has been received")
    requests = page.evaluate("window.leadRequests")
    assert len(requests) == 3 and requests[0]["consent"]
    assert set(requests[0]) == {"name","email","company","role","message","consent","website","purpose"}
    assert requests[0]["purpose"] == "review"
    report = page.locator("details").filter(has_text="Save and email my report")
    report.locator("summary").click()
    report.get_by_label("Contact email").fill("synthetic@example.invalid")
    report.get_by_label("Monthly LLM spend").select_option("50-499")
    report.get_by_role("checkbox").check()
    button(report, "Save and email my report").click()
    expect(report).to_contain_text("Inbox delivery is unconfirmed")
    expect(report.get_by_role("link")).to_have_attribute("href", "/share/" + "a"*64)
    submission = page.evaluate("window.leadRequests.at(-1)")
    assert submission["band"] == "50-499" and "name" not in submission["workloads"][0]
    assert saved(page) == original
    assert "synthetic@example.invalid" not in page.evaluate("JSON.stringify(localStorage)")
    fits(page)


def report_checks(page, url):
    page.evaluate("key => localStorage.removeItem(key)", KEY)
    page.goto(url + "/calculator")
    button(page, "Load example").click()
    for label, value in [("Requests per month", "100000"), ("Avg. input tokens", "4000"),
                         ("Avg. output tokens", "500"), ("Repeated input prefix", "80"),
                         ("Can wait up to 24 hours", "50")]:
        field = page.get_by_label(label)
        field.click()
        field.select_text()
        field.press_sequentially(value)
        expect(field).to_have_value(value)
    original = saved(page)
    button(page, "Review workloads").click()
    button(page, "Calculate savings").click()
    expect(page.get_by_role("heading", name="Savings estimate")).to_be_focused()
    section = page.locator(".cost-report")
    for value in ("$15,600.00", "$11,700.00", "$3,900.00", "25.00%", "$112.00"):
        expect(section).to_contain_text(value)
    fits(page)
    width = page.viewport_size["width"]
    output = os.getenv("REPORT_CHECK_DIR")
    if output:
        section.screenshot(path=str(Path(output) / f"dashboard-{width}.png"))
    lead_checks(page, original)
    button(page, "Explore scenarios").press("Enter")
    scenario = page.locator("#experiments")
    expect(scenario).to_contain_text("Explored cost $863.00")
    page.locator("#sim-hits").select_option("cold")
    expect(scenario).to_contain_text("Explored cost $1,055.00")
    page.locator("#sim-batch").fill("100")
    expect(scenario).to_contain_text("Supported $650.00")
    page.locator("#sim-requests").fill("200000")
    expect(scenario).to_contain_text("Supported $1,300.00")
    # Intercept every publication before it can reach the application or a database.
    sent = []

    def simulate_publication(route):
        sent.append(route.request.post_data_json)
        route.fulfill(json={} if len(sent) == 1 else {"slug": "b" * 64})

    page.route("**/api/reports", simulate_publication)
    button(page, "Share report").press("Enter")
    button(page, "Cancel sharing").click()
    assert not sent
    button(page, "Share report").click()
    button(page, "Create shareable link").evaluate("(b) => { b.click(); b.click(); }")
    button(page, "Retry publication").click()
    expected_url = url + "/share/" + "b" * 64
    expect(page.get_by_label("Public report link")).to_have_value(expected_url)
    expect(page.get_by_role("link", name="Open report")).to_have_attribute("href", expected_url)
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    button(page, "Copy link").click()
    expect(section).to_contain_text("Link copied.")
    assert page.evaluate("navigator.clipboard.readText()") == expected_url
    assert len(sent) == 2 and sent[0] == sent[1] and sent[0]["confirmed"]
    submitted = sent[0]["workloads"][0]
    assert "name" not in submitted and submitted["requests"] == 100000 and submitted["batch"] == 50
    fits(page)
    page.locator("#sim-prefix").fill("101")
    expect(scenario).to_contain_text("percentages from 0 to 100")
    button(page, "Reset to original").click()
    expect(scenario).to_contain_text("Explored cost $863.00")
    assert saved(page) == original
    fits(page)
    button(page, "Save local report").click()
    page.get_by_role("link", name="Open saved report").click()
    expect(page.get_by_role("heading", name="AI cost report")).to_be_visible()
    address = page.url
    page.reload()
    expect(section).to_contain_text("$975.00")
    fits(page)
    with page.expect_download() as pending:
        button(page, "Download CSV").click()
    download = pending.value
    assert download.suggested_filename.startswith("tokenwise-costs-")
    with download.path().open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    assert len(rows) == 1 and None not in rows[0]
    assert [rows[0][key] for key in ("Current monthly USD", "Supported optimized monthly USD",
        "Supported monthly savings USD", "Conditional total monthly savings vs baseline USD",
        "Conditional additional monthly savings USD")] == ["1300", "975", "325", "437", "112"]
    page.evaluate("window.addEventListener('beforeprint', () => window.didPrint = true)")
    button(page, "Print / Save as PDF").click()
    page.wait_for_function("window.didPrint === true")
    # Use a fresh document for the independent PDF capture after window.print.
    page.reload()
    expect(section).to_contain_text("$975.00")
    page.emulate_media(media="print")
    expect(page.locator("header")).to_be_hidden()
    expect(button(page, "Download CSV")).to_be_hidden()
    expect(section).to_be_visible()
    pdf = page.pdf(format="A4", print_background=True)
    assert pdf.startswith(b"%PDF") and len(pdf) > 10000
    if output:
        (Path(output) / f"report-{width}.pdf").write_bytes(pdf)
    page.emulate_media(media="screen")
    page.get_by_role("link", name="All saved reports").click()
    page.get_by_role("link", name=re.compile("Support chat")).click()
    expect(section).to_contain_text("$975.00")
    page.evaluate("id => localStorage.setItem('tokenwise:report:v1:' + id, '{')", address.split("/")[-1])
    page.reload()
    expect(page.get_by_role("heading", name="Report unavailable")).to_be_visible()
    fits(page)
    assert saved(page) == original


def main():
    errors = []
    with production_server() as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=os.getenv("PW_CHANNEL"))
        for path in ["/", "/calculator", "/share/bad"]:
            check = browser.new_context()
            response = check.request.get(url + path)
            headers = response.headers
            assert headers["x-frame-options"] == "DENY" and headers["x-content-type-options"] == "nosniff"
            assert headers["referrer-policy"] == "no-referrer" and "x-powered-by" not in headers
            assert "frame-ancestors 'none'" in headers["content-security-policy"]
            assert "camera=()" in headers["permissions-policy"]
            if path.startswith("/share/"):
                assert response.status == 404 and "no-store" in headers["cache-control"]
            check.close()
        for width, height in SIZES:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.set_default_timeout(5000)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type in ("error", "warning") else None)
            exercise(page, url)
            financial_checks(page)
            intake_checks(page, url)
            report_checks(page, url)
            if width == 1024:
                storage_and_limit(page, url)
            page.close()
            if errors:
                raise RuntimeError(f"{width}px console errors/warnings: {errors}")
            print(f"PASS {width}px", flush=True)
        browser.close()


if __name__ == "__main__":
    main()
