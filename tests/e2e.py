"""Run against a local Quizee instance using a disposable test database."""
import json
import os
import uuid
from playwright.sync_api import sync_playwright, expect

base = "http://127.0.0.1:3182"
quiz = dict(title="Planets", desc="Space basics", category="Science", visibility="public",
            minutes=2, shuffle=True, maxAttempts=2,
            questions=[dict(question="The red planet?", options=["Mars", "Venus", "Saturn", "Earth"],
                            ans="1", explanation="Iron oxides give Mars its color.")])

def account(browser):
    ctx = browser.new_context(base_url=base)
    username = "quiz" + uuid.uuid4().hex[:10]
    result = ctx.request.post("/api/auth/signup", data=dict(name=username, username=username,
        email=username+"@example.org", password=uuid.uuid4().hex))
    assert result.ok, result.status
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror", lambda e: print("Browser error",e))
    page.route("https://**/*", lambda route: route.abort())
    return page

def click(page, text):
    page.get_by_text(text,exact=True).first.click()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
    author = account(browser)
    assert author.request.get("/api/health").ok
    author.goto("/dashboard/create", wait_until="networkidle")
    author.locator('input[type=file]').set_input_files(dict(name="quiz.json", mimeType="application/json",
                                                            buffer=json.dumps(quiz).encode()))
    expect(author.get_by_text("Draft saved on this device.")).to_be_visible()
    author.locator('input[type=file]').set_input_files(dict(name="bad.json", mimeType="application/json",
                                                            buffer=b'{"title":"Bad","questions":[]}'))
    expect(author.get_by_text("Invalid file:",exact=False)).to_be_visible()
    expect(author.locator('input[placeholder*="Physics"]')).to_have_value("Planets")
    author.reload(wait_until="networkidle")
    click(author, "Restore")
    click(author, "Preview quiz")
    click(author, "Mars")
    click(author, "Finish")
    expect(author.get_by_text("Preview only",exact=False)).to_be_visible()
    click(author, "Close preview")
    click(author, "Publish Quiz")
    author.wait_for_url(base+"/dashboard")
    click(author, "QR code")
    expect(author.locator('a svg title').get_by_text("Open quiz")).to_have_count(1)
    author.keyboard.press("Escape")
    expect(author.get_by_role("dialog")).to_have_count(0)
    path = author.get_by_text("Take",exact=True).first.locator("..").get_attribute("href")
    quiz_id = path.split("/")[-1]
    player = account(browser)
    results = f"/api/quizzes/{quiz_id}/results"
    player.goto(path)
    assert player.evaluate("async url => (await fetch(url)).status", results) == 404
    click(player, "Start or resume quiz")
    expect(player.get_by_role("timer")).to_be_visible()
    click(player, "Mars")
    click(player, "Finish")
    expect(player.get_by_text("Score saved")).to_be_visible()
    click(player, "Answer explanations")
    expect(player.get_by_text("Iron oxides",exact=False)).to_be_visible()
    assert ",\"100\"" in author.evaluate("async url => (await fetch(url)).text()", results)
    click(player, "Retake (1 left)")
    click(player, "Earth")
    click(player, "Finish")
    expect(player.get_by_text("0% correct", exact=True)).to_be_visible()
    player.reload(wait_until="networkidle")
    click(player, "Start or resume quiz")
    expect(player.get_by_text("No attempts remaining.")).to_be_visible()
    author.goto("/dashboard/edit/"+quiz_id, wait_until="networkidle")
    click(author, "Analytics")
    expect(author.get_by_text("1/2 correct",exact=False)).to_be_visible()
    author.goto("/dashboard")
    click(author,"Duplicate")
    expect(author.get_by_text("Copy of Planets")).to_be_visible()
    browser.close()
    print("Creator and participant flows passed")
