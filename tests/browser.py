"""Optional browser smoke tests. Run from the repo root against a local HTTP server."""
from pathlib import Path
import json
import os
import sys

from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000/"
ENGINE = os.getenv("BROWSER", "chromium")
errors = []


def setup(browser, w=1340, h=850, mobile=False):
    p = browser.new_page(viewport={"width": w, "height": h}, has_touch=mobile,
                         is_mobile=mobile, reduced_motion="reduce")
    p.set_default_timeout(5000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    p.on("response", lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)
    return p


def desktop(b):
    p = setup(b)
    p.goto(BASE)
    find = p.locator
    expect(find(".shortcut")).to_have_count(3)
    expect(find("#dock a")).to_have_count(4)
    p.click(".shortcut[data-go=core]")
    p.click("[data-go='core/socials']")
    expect(find(".social")).to_have_count(16)
    expect(find(".social[href='https://t.me/vtestov']")).to_be_visible()
    bar = find(".active .titlebar")
    box = bar.bounding_box()
    p.mouse.move(box["x"]+90, box["y"]+20)
    p.mouse.down()
    p.mouse.move(box["x"]+145, box["y"]+42, steps=5)
    p.mouse.up()
    assert bar.bounding_box()["x"] > box["x"]+45
    p.click("[data-wm=max]")
    expect(find(".window.max")).to_be_visible()
    p.click("[data-wm=max]")
    p.click("[data-wm=min]")
    expect(find(".window")).to_be_hidden()
    p.click("[data-toggle=core]")
    expect(find(".social").first).to_be_visible()
    p.keyboard.press("Control+k")
    p.fill("#command input", "LAB")
    p.keyboard.press("Enter")
    expect(find(".active")).to_have_attribute("data-app", "lab")
    p.click("[data-toggle=core]")
    expect(find(".active")).to_have_attribute("data-app", "core")
    p.click(".active [data-wm=close]")
    expect(find(".active")).to_have_attribute("data-app", "lab")
    print("OK desktop, contacts, windows, keyboard search")
    p.select_option("[name=category]", "Characters")
    expect(find(".tile")).to_have_count(2)
    p.select_option("[name=sort]", "old")
    expect(find(".tile").first).to_contain_text("Neko")
    p.click("[data-view=list]")
    p.fill("[name=q]", "pixel")
    expect(find(".rows .tile")).to_have_count(1)
    p.click("[data-like=pixel]")
    p.fill("[name=q]", "")
    p.click("[data-flag=liked]")
    expect(find(".tile")).to_have_count(1)
    p.click(".tile")
    expect(p).to_have_url(BASE+"#work/pixel")
    p.click(".show-media")
    p.keyboard.press("ArrowRight")
    expect(find("#viewer img")).to_have_attribute("src", "assets/artwork/pixel-alt.svg")
    p.keyboard.press("Escape")
    expect(find("#viewer")).to_be_hidden()
    p.reload()
    expect(find(".meta")).to_contain_text("Pixel")
    expect(find("[data-like]")).to_have_attribute("aria-pressed", "true")
    p.click(".toolbar [data-go=lab]")
    p.click("[data-go='work/phase']")
    p.click("[data-slide='1']")
    expect(find(".frame video")).to_be_visible()
    if ENGINE == "chromium":
        find(".frame video").evaluate("v => v.play()")
        p.wait_for_function("document.querySelector('.frame video').currentTime > 0")
    p.click(".toolbar [data-go=lab]")
    p.click("[data-go='lab/tools']")
    expect(find(".tool-card")).to_have_count(3)
    p.click("[data-go='app/palette']")
    expect(find("[data-color]")).to_have_count(5)
    colors = find("[data-color]").all_text_contents()
    p.click("[data-new]")
    assert colors != find("[data-color]").all_text_contents()
    p.click(".active [data-wm=close]")
    p.click("[data-go='app/ideas']")
    expect(find(".ideas h2")).to_be_visible()
    p.click(".active [data-wm=close]")
    p.click("[data-go='app/timer']")
    p.click(".practice .primary")
    p.wait_for_function("document.querySelector('output').textContent !== '05:00'")
    p.click(".practice .soft")
    expect(find("output")).to_have_text("05:00")
    p.click("#home")
    print("OK LAB, likes, gallery, permalink and tools")
    p.click(".shortcut[data-go=supply]")
    p.click("[data-go='supply/products']")
    p.click("[data-go='product/prints']")
    expect(find(".meta")).to_contain_text("Скоро")
    expect(find(".order")).to_have_count(0)
    p.keyboard.press("Control+k")
    p.fill("#command input", "Рисунок на заказ")
    p.keyboard.press("Enter")
    p.click(".meta .primary")
    p.select_option("select[name=format]", "full")
    p.fill("[name=count]", "2")
    p.select_option("[name=bg]", "scene")
    p.fill("[name=notes]", "Test brief <tag>")
    p.click(".order [type=submit]")
    expect(find(".order section")).to_be_visible()
    text = find("textarea[readonly]").input_value()
    expect(find("[name=notes]")).to_have_value("Test brief <tag>")
    for entry in ["В полный рост", "Уточнить у автора", "Test brief <tag>", "2"]:
        assert entry in text,(entry,text)
    expect(find(".order a")).to_have_attribute("href", "https://t.me/vtestov")
    if ENGINE == "chromium":
        p.context.grant_permissions(["clipboard-read", "clipboard-write"])
        p.click(".order section button")
        assert p.evaluate("navigator.clipboard.readText()") == text
    p.click("#bar [data-go=settings]")
    p.click("[data-value=dark]")
    p.click("[data-value=orbit]")
    p.click("[data-value=en]")
    p.click(".switch")
    p.reload()
    expect(find("html")).to_have_attribute("lang", "en")
    expect(find("html")).to_have_attribute("data-wall", "orbit")
    expect(find("html")).to_have_attribute("data-theme", "dark")
    expect(find(".switch")).to_have_attribute("aria-checked", "true")
    expect(find(".active .titlebar")).to_contain_text("Settings")
    p.close()
    print("OK SUPPLY, order, language, persistent preferences")


def download(p, name, ext):
    with p.expect_download(timeout=10000) as result:
        p.click(f"[data-file={ext}]")
    file = result.value
    assert file.suggested_filename == f"LentiVa-{name}.{ext}"
    if ext == "png":
        content = file.path().read_bytes()
        assert content.startswith(b"\x89PNG\r\n\x1a\n")
        dimensions = tuple(int.from_bytes(content[i:i+4], "big") for i in (16, 20))
        assert dimensions == ((1260, 750) if name == "palette" else (1200, 1400))
        assert len(content) > 10000
        return
    return file.path().read_text("utf-8-sig")


def generators(b):
    p = setup(b, 390, 844, True)
    p.goto(BASE+"#app/palette")
    find = p.locator
    p.select_option("[name=quantity]", "8")
    expect(find("[data-color]")).to_have_count(8)
    p.click("[data-edit-color='1']")
    p.fill("[name=hex]", "#3AC")
    p.press("[name=hex]", "Enter")
    expect(find("[data-color]").nth(1)).to_have_text("#33AACC")
    p.select_option("[name=scheme]", "triad")
    p.select_option("[name=mood]", "muted")
    p.click("[data-new]")
    expect(find("[data-color]").nth(1)).to_have_text("#33AACC")
    p.click("[data-step=past]")
    expect(find("[data-pin='1']")).to_have_attribute("aria-pressed", "true")
    p.click("[data-step=future]")
    before = find("[data-color]").all_text_contents()
    p.set_input_files(".lab-tool input[type=file]", "assets/icons/lab.webp")
    expect(find("#notice")).to_have_text("Палитра собрана из фото")
    after = find("[data-color]").all_text_contents()
    assert after != before and after[1] == "#33AACC"
    p.select_option("[name=ink]", "1")
    p.select_option("[name=surface]", "1")
    expect(find(".proof-info strong")).to_have_text("1.00:1")
    expect(find(".proof-info small")).to_contain_text("Ниже AA")
    p.click("[data-gray]")
    expect(find(".colors.gray")).to_be_visible()
    p.click("[data-fav]")
    p.select_option("[name=notation]", "RGB")
    expect(find("[data-color]").nth(1)).to_have_text("rgb(51, 170, 204)")
    txt = download(p, "palette", "txt")
    assert len(txt.splitlines()) == 8 and "rgb(51, 170, 204)" in txt
    assert "--color-2: #33AACC;" in download(p, "palette", "css")
    download(p, "palette", "png")
    p.reload()
    p.click("[data-library]")
    p.click("[data-load='0']")
    assert find("[data-color]").all_text_contents() == after
    print("OK palette editing, harmony, pin, undo, extraction, WCAG, library, TXT, CSS, PNG")
    p.click(".active [data-wm=close]")
    p.goto(BASE+"#app/ideas")
    p.select_option("[name=genre]", "fantasy")
    p.click("[data-pin='0']")
    rows = find(".reel-tape > strong")
    before = rows.all_text_contents()
    p.click("[data-spin]")
    spun = rows.all_text_contents()
    assert before[0] == spun[0] and all(x != y for x, y in zip(before[1:], spun[1:]))
    p.click("[data-roll='4']")
    final = rows.all_text_contents()
    assert final[:4] == spun[:4] and final[4] != spun[4]
    p.click("[data-step=past]")
    assert rows.all_text_contents() == spun
    p.click("[data-step=future]")
    p.click("[data-fav]")
    text = download(p, "ideas", "txt")
    assert all(x in text for x in final)
    download(p, "ideas", "png")
    p.reload()
    p.click("[data-library]")
    p.click("[data-load='0']")
    assert rows.all_text_contents() == final
    p.click("[data-action=language]")
    expect(find(".ideas h2")).to_be_visible()
    expect(find("html")).to_have_attribute("lang", "en")
    assert rows.all_text_contents() != final
    expect(find("[data-fav]")).to_have_attribute("aria-pressed", "true")
    p.close()
    print("OK prompt roulette, lock, reroll, history, bilingual favourites, PNG and TXT")


def sketch_sessions(b):
    p = setup(b, 390, 844, True)
    p.goto(BASE+"#app/timer")
    find = p.locator
    p.click("[data-mode=pomodoro]")
    expect(find("output")).to_have_text("25:00")
    p.fill("[name=focus]", "11")
    p.click("[data-play]")
    expect(find("[data-play]")).to_have_attribute("aria-label", "Пауза")
    expect(find("[name=focus]")).to_be_disabled()
    p.click("[data-skip]")
    expect(find(".dial-label")).to_have_text("Перерыв")
    p.click("[data-play]")
    p.click("[data-reset]")
    p.fill("[name=cycles]", "1")
    p.click("[data-skip]")
    expect(find(".dial-label")).to_have_text("Длинный перерыв")
    p.reload()
    p.click("[data-mode=pomodoro]")
    expect(find("output")).to_have_text("11:00")
    p.click("[data-mode=quick]")
    expect(find("[data-begin]")).to_be_disabled()
    expect(find(".ref-images img")).to_have_count(0)
    requests = []
    # Chromium may revalidate the static favicon when minimizing changes the hash.
    def record_request(r):
        if r.url.startswith("http") and (r.method, r.url) != ("GET", BASE+"favicon.svg"):
            requests.append((r.method, r.url))
    p.on("request", record_request)
    sample = Path("assets/icons/core.webp").read_bytes()
    batch = [{"name":f"test-{i}.webp", "mimeType":"image/webp", "buffer":sample} for i in range(26)]
    p.set_input_files("#ref-input", batch)
    expect(find(".ref-images img")).to_have_count(25, timeout=15000)
    expect(find("[data-add-refs]")).to_be_disabled()
    p.click("[data-remove-ref='3']")
    expect(find(".ref-images img")).to_have_count(24)
    p.click("[data-clear-refs]")
    expect(find("[data-begin]")).to_be_disabled()
    broken = {"name":"damaged.png", "mimeType":"image/png", "buffer":b"not a png"}
    p.set_input_files("#ref-input", [broken, *batch[:2]])
    expect(find(".ref-images img")).to_have_count(2)
    p.uncheck("[name=shuffle]")
    p.click("[data-seconds='30']")
    expect(find(".series-length b")).to_have_text("01:00")
    p.click("[data-begin]")
    photo = find(".ref-image img")
    expect(photo).to_have_attribute("alt", "test-0.webp")
    p.wait_for_function("document.querySelector('.ref-image img').naturalWidth > 0")
    p.click("[data-filter=thirds]")
    p.click("[data-filter=gray]")
    p.click("[data-filter=flip]")
    expect(find(".thirds")).to_be_visible()
    expect(find(".ref-image img.flip.gray")).to_be_visible()
    p.click("[data-skip]")
    expect(photo).to_have_attribute("alt", "test-1.webp")
    p.click("[data-prev]")
    expect(photo).to_have_attribute("alt", "test-0.webp")
    p.click("[data-wm=min]")
    p.click("[data-toggle='app/timer']")
    expect(find("[data-play]")).to_have_attribute("aria-label", "Продолжить")
    p.set_viewport_size({"width":844,"height":390})
    expect(find(".session-top")).to_be_visible()
    title = find(".active .titlebar").bounding_box()
    assert find(".session-top").bounding_box()["y"] >= title["y"] + title["height"] - 1
    p.set_viewport_size({"width":390,"height":844})
    p.click("[data-setup]")
    p.fill("[name=seconds]", "1")
    p.click("[data-begin]")
    expect(find(".session-done")).to_be_visible(timeout=8000)
    storage = p.evaluate("JSON.stringify(localStorage)")
    assert "data:image" not in storage and "test-0.webp" not in storage
    assert not requests, requests
    p.click(".active [data-wm=close]")
    p.goto(BASE+"#app/timer")
    p.click("[data-mode=quick]")
    expect(find(".ref-images img")).to_have_count(0)
    expect(find("[data-begin]")).to_be_disabled()
    p.close()
    print("OK Pomodoro, sketch session limit, local photos, filters, pause, rotation and finish")



def certificates(b):
    p = setup(b, 390, 844, True)
    p.goto(BASE+"#app/timer/certificates")
    find = p.locator
    records = "lv.posePractice.v1"

    def progress():
        return p.evaluate("key => JSON.parse(localStorage.getItem(key))", records)

    def pdf(earned):
        selector = "[data-pdf=earned]" if earned else "[data-pdf=sample]"
        expect(find(selector)).to_be_enabled()
        with p.expect_download(timeout=15000) as result:
            p.click(selector)
        file = result.value
        assert ("SAMPLE" in file.suggested_filename) != earned
        content = file.path().read_bytes()
        assert content.startswith(b"%PDF-") and content.endswith(b"%%EOF\n")
        assert content.count(b"/Type /Page ") == 1
        assert b"/MediaBox [0 0 841.89 595.28]" in content
        offset = int(content.rsplit(b"startxref\n", 1)[1].splitlines()[0])
        assert content[offset:].startswith(b"xref\n")
        return content

    def in_pdf(content, text):
        return text.encode("utf-16-be").hex().encode() in content

    expect(find(".award-option")).to_have_count(4)
    expect(find(".award-total strong")).to_have_text("00:00:00")
    for level in ["master", "advanced", "practitioner", "beginner"]:
        p.click(f"[data-level={level}]")
        expect(find("[data-pdf=sample]")).to_be_enabled()
        expect(find("[data-pdf=earned]")).to_have_count(0)
    sample = pdf(False)
    assert in_pdf(sample, "Гость") and in_pdf(sample, "ОБРАЗЕЦ")
    assert progress() is None
    # Bring this isolated browser very close to the threshold, then run real poses.
    p.evaluate("key => localStorage.setItem(key, JSON.stringify({ms: 17998500}))", records)
    p.click("[data-mode=quick]")
    expect(find(".window")).to_have_count(1)
    p.set_input_files("#ref-input", "assets/icons/core.webp")
    p.click("[data-seconds='15']")
    p.click("[data-begin]")
    expect(find("[data-play]")).to_have_attribute("aria-label", "Пауза")
    p.wait_for_timeout(280)
    p.click("[data-play]")
    paused = progress()
    assert 17998500 < paused["ms"] < 18000000
    p.wait_for_timeout(600)
    assert paused == progress()
    p.click("[data-play]")
    p.wait_for_function("key => !!JSON.parse(localStorage.getItem(key)).earned.beginner", arg=records)
    p.click("[data-wm=min]")
    hidden = progress()
    p.wait_for_timeout(400)
    p.click("[data-toggle='app/timer']")
    assert hidden == progress()
    p.click("[data-skip]")
    expect(find(".session-done .practice-link")).to_contain_text("Новичок")
    p.click(".practice-link")
    expect(find("[data-level=beginner]")).to_have_attribute("aria-pressed", "true")
    p.fill("[data-artist]", "Тестовый Художник")
    earned = pdf(True)
    code = progress()["earned"]["beginner"]["number"]
    assert in_pdf(earned, "Тестовый Художник") and in_pdf(earned, code)
    assert not in_pdf(earned, "ОБРАЗЕЦ")
    assert "Художник" not in p.evaluate("JSON.stringify(localStorage)")
    p.click("[data-level=practitioner]")
    expect(find("[data-pdf=sample]")).to_be_enabled()
    p.click("[data-mode=quick]")
    expect(find(".ref-images img")).to_have_count(1)
    p.click("[data-mode=certificates]")
    p.reload()
    expect(find("[data-pdf=earned]")).to_be_enabled()
    expect(find("[data-artist]")).to_have_value("")
    p.click("[data-action=language]")
    expect(find("[data-pdf=earned]")).to_contain_text("Download PDF")
    assert in_pdf(pdf(True), code)
    assert progress() == hidden
    p.close()
    print("OK guest practice time, pause, threshold, certificate preview, A4 PDF, name and reissue")



def manager(b):
    p = setup(b)
    p.goto(BASE+"?manager=1#manager")
    p.click("[data-add]")
    p.fill("[name=id]", "test-work")
    p.fill("[name='title.ru']", "Новый рисунок")
    p.fill("[name='title.en']", "New drawing")
    p.fill("[name=cover]", "assets/artwork/pixel.svg")
    p.fill("[name=tags]", "test\npreview")
    p.check("[name=published]")
    p.click("[data-preview]")
    expect(p.locator(".preview h2")).to_have_text("Новый рисунок")
    p.click(".record [type=submit]")
    p.reload()
    p.click("[data-edit='6']")
    expect(p.locator("[name='title.en']")).to_have_value("New drawing")
    p.fill("[name='title.en']", "Updated")
    with p.expect_download() as result:
        p.click("[data-export]")
    assert result.value.suggested_filename == "works.json"
    data = json.loads(result.value.path().read_text())
    assert data[-1]["title"]["en"] == "Updated"
    assert data[-1]["tags"] == ["test", "preview"]
    p.on("dialog", lambda d: d.accept())
    p.set_input_files("input[type=file]", "data/works.json")
    expect(p.locator("[data-edit]")).to_have_count(6)
    for key in ["applications", "products", "services", "socials"]:
        p.select_option("[name=collection]", key)
        p.click("[data-edit='0']")
        p.click("[data-preview]")
        expect(p.locator(".preview h3").first).to_be_visible()
        p.click(".record [type=submit]")
        with p.expect_download() as result:
            p.click("[data-export]")
        assert result.value.suggested_filename == key+".json"
        assert len(json.loads(result.value.path().read_text())) == len(
            json.loads(Path("data/"+key+".json").read_text()))
    p.close()
    print("OK Content Manager create, preview, save, reload, edit, export and import")


def mobile(b):
    p = setup(b, 390, 844, True)
    p.goto(BASE)
    p.tap(".shortcut[data-go=lab]")
    expect(p.locator(".active .catalog")).to_be_visible()
    p.tap("[data-go='work/pixel']")
    expect(p.locator(".meta h2")).to_be_visible()
    p.tap("[data-wm=min]")
    p.tap("[data-toggle=lab]")
    expect(p.locator(".active .gallery")).to_be_visible()
    p.tap("[data-wm=close]")
    for w,h in [(320,568),(390,844),(768,1024),(844,390)]:
        p.set_viewport_size({"width":w,"height":h})
        p.goto(BASE+"?viewport="+str(w))
        p.wait_for_selector(".shortcut")
        if w < 720:
            assert p.locator("#wall").bounding_box()["height"] + 48 < p.locator("h1").bounding_box()["y"]
        for path in ["core","core/socials","lab","lab/tools","app/palette","app/ideas","app/timer","app/timer/quick","app/timer/certificates","service/commission","supply","settings","manager"]:
            p.goto(BASE+"?manager=1#"+path)
            p.wait_for_selector(".active .content > :not(.spinner)")
            p.wait_for_timeout(80)
            issues=p.evaluate("""() => [...document.querySelectorAll('body,.active .content')]
                .filter(e=>e.scrollWidth > e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
            assert not issues,(path,w,issues)
    p.close()
    print("OK touch and responsive layouts")


with sync_playwright() as pw:
    launch = {"executable_path":os.environ["CHROMIUM"]} if ENGINE == "chromium" and "CHROMIUM" in os.environ else {}
    if ENGINE == "webkit" and os.getenv("PLAYWRIGHT_BROWSERS_PATH"):
        launch["executable_path"] = pw.webkit.executable_path
    browser = getattr(pw,ENGINE).launch(**launch)
    try:
        desktop(browser)
        generators(browser)
        sketch_sessions(browser)
        certificates(browser)
        manager(browser)
        mobile(browser)
    finally:
        browser.close()
        if errors:
            print("Browser errors", errors)
    assert not errors
    print(ENGINE, "passed")
