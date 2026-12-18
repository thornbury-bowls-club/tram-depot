"""Build the printable paper guest register (A4 landscape PDF).

Usage:
    python3 poster/build_paper_register.py

Same columns as the online register, for guests without a phone or if the
internet is down. Keep the filled-in sheets behind the bar for at least 12 months.
"""
import base64
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
ASSETS = HERE.parent / "guest" / "assets"
ROWS = 14


def data_uri(path: pathlib.Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def sheet_html() -> str:
    f = lambda name: (ASSETS / "fonts" / name).as_uri()
    comb = '<div class="comb">' + "<span></span>" * 10 + "</div>"   # one box per digit of the 10-digit member number
    rows = "".join("<tr>" + "<td></td>" * 4 + f'<td class="no">{comb}</td>' + "<td></td>" * 2 + "</tr>" for _ in range(ROWS))
    return f"""<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><title>Guest register</title>
<style>
@font-face{{font-family:Barlow;font-weight:700;src:url({f('BarlowCondensed-Bold.woff')})}}
@font-face{{font-family:Atkinson;font-weight:400;src:url({f('AtkinsonHyperlegible-Regular.woff')})}}
@font-face{{font-family:Atkinson;font-weight:700;src:url({f('AtkinsonHyperlegible-Bold.woff')})}}
@page{{size:A4 landscape;margin:0}}
*{{box-sizing:border-box;margin:0}}
html,body{{width:297mm;height:210mm;overflow:hidden}}
/* Black and white only, so it photocopies cleanly */
body{{font-family:Atkinson,sans-serif;color:#000;background:#fff;padding:9mm 10mm 7mm;display:flex;flex-direction:column}}
header{{display:flex;align-items:center;gap:5mm;border:.6mm solid #000;border-radius:2mm;padding:2.5mm 5mm}}
.crest{{width:14mm;filter:grayscale(1) contrast(1.2)}}
h1{{font-family:Barlow;font-size:28pt;letter-spacing:.05em;text-transform:uppercase;line-height:1}}
.sub{{font-size:10pt;margin-top:1mm}}
.fill{{margin-left:auto;display:grid;grid-template-columns:auto 44mm;gap:2mm 3mm;align-items:end;font-size:10pt}}
.fill span{{border-bottom:.35mm solid #000;height:6.5mm}}
.rules{{display:flex;gap:6mm;margin:3mm 0 2.5mm;font-size:9.5pt;line-height:1.35}}
.rules div{{flex:1;border-left:1mm solid #000;padding-left:2.5mm}}
table{{width:100%;border-collapse:collapse;table-layout:fixed;flex:1}}
th{{font-size:8.5pt;text-transform:uppercase;letter-spacing:.05em;text-align:left;padding:1.6mm 2mm;border:.35mm solid #000;border-bottom-width:.7mm;line-height:1.2;vertical-align:bottom}}
th small{{display:block;text-transform:none;letter-spacing:0;font-size:7.5pt;font-weight:400}}
td{{border:.3mm solid #000;height:9.4mm;padding:0}}
td.no{{padding:1.2mm 1.5mm}}
.comb{{display:flex;height:100%}}
.comb span{{flex:1;border-left:.2mm solid #888;border-bottom:.2mm solid #888}}
.comb span:last-child{{border-right:.2mm solid #888}}
.c1{{width:17mm}} .c2{{width:44mm}} .c3{{width:64mm}} .c4{{width:42mm}} .c5{{width:46mm}} .c6{{width:36mm}} .c7{{width:14mm}}
footer{{display:flex;justify-content:space-between;gap:8mm;margin-top:2.5mm;font-size:7.5pt;line-height:1.35}}
footer p{{max-width:215mm}}
</style></head><body>
<header>
  <img class="crest" src="{data_uri(ASSETS / 'crest.webp', 'image/webp')}" alt="">
  <div><h1>Guest register</h1><div class="sub">Thornbury Bowls Club Inc. · 27 Ballantyne Street, Thornbury</div></div>
  <div class="fill"><b>Sheet started</b><span></span><b>Sheet no.</b><span></span></div>
</header>
<div class="rules">
  <div><b>Guests:</b> sign in on every visit, one line per guest. Give your email or home address. You must stay with your host member while at the club.</div>
  <div><b>Host member:</b> add your name and member number, and sign to confirm the guest is with you today.</div>
  <div><b>Bar staff:</b> check the member number against the members register, then tick. Guests without a member can't be served.</div>
</div>
<table>
  <thead><tr>
    <th class="c1">Date</th>
    <th class="c2">Guest name</th>
    <th class="c3">Guest email <small>or home address (street, suburb, postcode)</small></th>
    <th class="c4">Host member name</th>
    <th class="c5">Member number <small>10 digits</small></th>
    <th class="c6">Member's signature <small>guest is with me today</small></th>
    <th class="c7">Staff ✓</th>
  </tr></thead>
  <tbody>{rows}</tbody>
</table>
<footer>
  <p>The club keeps this register under the Liquor Control Reform Act 1998 (Vic) and its rules. Only the Board and authorised volunteers can see it,
  and it is shown to Liquor Control Victoria or Victoria Police on request. Completed sheets are kept behind the bar and destroyed after 13 months.
  Questions or corrections: info@thornburybowls.com.au.</p>
  <p>Online sign-in: <b>guests.thornburybowls.com.au</b></p>
</footer>
</body></html>"""


def main() -> None:
    out = HERE / "paper-guest-register"
    page_html = HERE / "paper-guest-register.html"
    page_html.write_text(sheet_html(), encoding="utf-8")
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel="chrome")
        except Exception:
            browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1123, "height": 794}, device_scale_factor=2)
        page.goto(page_html.as_uri())
        page.evaluate("document.fonts.ready")
        page.pdf(path=str(out.with_suffix(".pdf")), width="297mm", height="210mm", print_background=True,
                 margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
        page.screenshot(path=str(out.with_suffix(".png")))
        browser.close()
    print(f"Wrote {out.with_suffix('.pdf')} and {out.with_suffix('.png')}")


if __name__ == "__main__":
    main()
