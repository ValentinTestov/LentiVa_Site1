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
    p.click("[data-go='app/palette']")
    expect(find("[data-color]")).to_have_count(5)
    colors = find("[data-color]").all_text_contents()
    p.click("[data-new]")
    assert colors != find("[data-color]").all_text_contents()
    p.click(".active [data-wm=close]")
    p.click("[data-go='app/ideas']")
    expect(find(".practice h2")).to_be_visible()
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
        for path in ["core","core/socials","lab","lab/tools","service/commission","supply","settings","manager"]:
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
        manager(browser)
        mobile(browser)
    finally:
        browser.close()
        if errors:
            print("Browser errors", errors)
    assert not errors
    print(ENGINE, "passed")
