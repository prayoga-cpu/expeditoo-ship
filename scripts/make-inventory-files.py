#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Builds the free moving inventory (docs/specs/free_tools_spec.md §3): the Excel
workbook, and the printable form as HTML.

    python3 scripts/make-inventory-files.py            # public/modeles/*.xlsx
    python3 scripts/make-inventory-files.py --html DIR # inventaire-demenagement.html,
                                                       # printed to PDF by Chrome (A4)

Standard library only. Every formula is stored with its value, so a viewer that
does not recalculate still shows numbers; Excel recalculates on opening.
"""
import datetime as dt
import html
import os
import sys
import zipfile
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "modeles")
EPOCH = dt.date(1899, 12, 30)
FIRST = 5  # first data row of a table sheet
LINES = 300  # FILE_LINES in src/content/moving-inventory
ROOMS = ["Salon", "Cuisine", "Chambre", "Bureau", "Salle de bain", "Cave, garage", "Cartons"]
STATES = ["Bon", "Usé", "Rayé", "Abîmé"]
URL = "https://www.expeditop.fr/inventaire-demenagement"

# ── cell styles (index = position in <cellXfs>) ─────────────────────────────
FONTS = ['<font><sz val="11"/><name val="Calibri"/></font>', '<font><b/><sz val="16"/><name val="Calibri"/></font>',
         '<font><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font>',
         '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>', '<font><b/><sz val="12"/><name val="Calibri"/></font>']
XFS = {  # name: (numFmt, font, fill, border, wrap)
    "plain": (0, 0, 0, 0, 0), "title": (0, 1, 0, 0, 0), "help": (0, 2, 0, 0, 0), "head": (0, 3, 2, 1, 1),
    "text": (0, 0, 0, 1, 1), "num": (0, 0, 0, 1, 0), "money": (4, 0, 0, 1, 0), "date": (14, 0, 0, 1, 0), "time": (20, 0, 0, 1, 0),
    "ctext": (0, 0, 3, 1, 0), "cnum": (0, 0, 3, 1, 0), "cmoney": (4, 0, 3, 1, 0), "cdate": (14, 0, 3, 1, 0), "big": (0, 4, 0, 0, 0),
    "wrap": (0, 0, 0, 0, 1), "unit": (164, 0, 0, 1, 0), "cunit": (164, 0, 3, 1, 0), "pct": (9, 0, 0, 1, 0), "cpct": (165, 0, 3, 1, 0), "chead": (0, 4, 3, 1, 1),
    # the printed menu and the price labels; a trailing 0 = whole numbers (rupiah, baht)
    "pmoney": (4, 0, 0, 0, 0), "pmoney0": (3, 0, 0, 0, 0), "lname": (0, 4, 0, 2, 0), "lnone": (0, 0, 0, 3, 0), "lprice": (4, 1, 0, 4, 0), "lprice0": (3, 1, 0, 4, 0),
    "lkg": (4, 2, 0, 4, 0), "lkg0": (3, 2, 0, 4, 0), "lnote": (0, 2, 0, 5, 0), "lfoot": (0, 2, 0, 6, 0), "lfend": (0, 0, 0, 7, 0),
}
SID = {k: i for i, k in enumerate(XFS)}
# none, box, then the four quarters of a price label: top left, top right, left, right, bottom left, bottom right
BORDERS = [(), ("left", "right", "top", "bottom"), ("left", "top"), ("right", "top"), ("left",), ("right",), ("left", "bottom"), ("right", "bottom")]


def styles():
    xfs = "".join(
        f'<xf numFmtId="{n}" fontId="{f}" fillId="{fl}" borderId="{b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"{" wrapText=" + chr(34) + "1" + chr(34) if w else ""}/></xf>'
        for n, f, fl, b, w in XFS.values())
    side = lambda s: f'<{s} style="thin"><color rgb="FFD9D9DE"/></{s}>'
    fill = lambda c: f'<fill><patternFill patternType="solid"><fgColor rgb="{c}"/><bgColor indexed="64"/></patternFill></fill>'
    dxf = lambda fg, bg: f'<dxf><font><b/><color rgb="{fg}"/></font><fill><patternFill patternType="solid"><bgColor rgb="{bg}"/></patternFill></fill></dxf>'
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.0000"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts>'
        f'<fonts count="{len(FONTS)}">{"".join(FONTS)}</fonts>'
        f'<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>{fill("FF10233F")}{fill("FFF4F1E4")}</fills>'
        f'<borders count="{len(BORDERS)}">' + "".join(f'<border>{"".join(side(s) if s in b else f"<{s}/>" for s in ("left", "right", "top", "bottom"))}<diagonal/></border>' for b in BORDERS) + "</borders>"
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        f'<cellXfs count="{len(XFS)}">{xfs}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
        f'<dxfs count="4">{dxf("FFA11212", "FFFBD5D5")}{dxf("FF8A4B00", "FFFFE8C2")}{dxf("FF1B6B36", "FFD5F2DE")}<dxf><font><b/><color rgb="FF10233F"/></font></dxf></dxfs></styleSheet>')


RED, AMBER, GREEN = 0, 1, 2


def serial(v):
    if isinstance(v, dt.date):
        return (v - EPOCH).days
    if isinstance(v, dt.time):
        return round((v.hour * 60 + v.minute) / 1440, 10)
    return v


def cell(ref, value=None, style="plain", formula=None):
    s, value = SID[style], serial(value)
    if formula is not None:
        f = f"<f>{escape(formula)}</f>"
        if value is None:
            value = ""
        if isinstance(value, str):
            return f'<c r="{ref}" s="{s}" t="str">{f}<v>{escape(value)}</v></c>'
        return f'<c r="{ref}" s="{s}">{f}<v>{value}</v></c>'
    if value is None or value == "":
        return f'<c r="{ref}" s="{s}"/>'
    if isinstance(value, str):
        return f'<c r="{ref}" s="{s}" t="inlineStr"><is><t xml:space="preserve">{escape(value)}</t></is></c>'
    return f'<c r="{ref}" s="{s}"><v>{value}</v></c>'


def q(s):
    return s.replace('"', '""')


def L(i):
    return chr(65 + i)


class Sheet:
    def __init__(self, name, title, help_text, widths, freeze=True):
        assert len(name) <= 31 and not set(name) & set("[]:*?/\\'"), name
        self.name, self.widths, self.freeze, self.portrait = name, widths, freeze, False
        self.rows, self.heights, self.dv, self.cf = {}, {1: 24}, [], []
        self.put("A1", title, "title")
        self.put("A2", help_text, "help")

    def put(self, ref, value=None, style="plain", formula=None):
        col, r = ref[0], int(ref[1:])
        self.rows.setdefault(r, {})[col] = cell(ref, value, style, formula)

    def head(self, labels, r=FIRST - 1):
        for i, h in enumerate(labels):
            self.put(f"{L(i)}{r}", h, "head")
        self.heights[r] = 32

    def options(self, ref, source):
        f = source if isinstance(source, str) else '"' + q(",".join(source)) + '"'
        assert len(f) <= 257, f
        self.dv.append(f'<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="{ref}"><formula1>{escape(f)}</formula1></dataValidation>')

    def colour(self, ref, formula, dxf):
        n = len(self.cf) + 1
        self.cf.append(f'<conditionalFormatting sqref="{ref}"><cfRule type="expression" dxfId="{dxf}" priority="{n}"><formula>{escape(formula)}</formula></cfRule></conditionalFormatting>')

    def xml(self, active):
        rows = "".join(
            f'<row r="{r}"' + (f' ht="{self.heights[r]}" customHeight="1"' if r in self.heights else "") + ">" + "".join(c for _, c in sorted(self.rows[r].items())) + "</row>"
            for r in sorted(self.rows))
        cols = "".join(f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i, w in enumerate(self.widths, 1))
        pane = f'<pane ySplit="{FIRST - 1}" topLeftCell="A{FIRST}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A{FIRST}" sqref="A{FIRST}"/>' if self.freeze else ""
        dv = f'<dataValidations count="{len(self.dv)}">{"".join(self.dv)}</dataValidations>' if self.dv else ""
        return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'
                f'<sheetViews><sheetView{" tabSelected=" + chr(34) + "1" + chr(34) if active else ""} showGridLines="0" workbookViewId="0">{pane}</sheetView></sheetViews>'
                f'<sheetFormatPr defaultRowHeight="15"/><cols>{cols}</cols><sheetData>{rows}</sheetData>{"".join(self.cf)}{dv}'
                '<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" ' + ('orientation="portrait" fitToHeight="1"' if self.portrait else 'orientation="landscape" fitToHeight="0"') + "/></worksheet>")


def save(name, sheets):
    main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    pkg = "http://schemas.openxmlformats.org/package/2006"
    ct = "application/vnd.openxmlformats-officedocument.spreadsheetml"
    x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    n = range(1, len(sheets) + 1)
    files = {
        "[Content_Types].xml": x + f'<Types xmlns="{pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="{ct}.sheet.main+xml"/>'
        + "".join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="{ct}.worksheet+xml"/>' for i in n) + f'<Override PartName="/xl/styles.xml" ContentType="{ct}.styles+xml"/></Types>',
        "_rels/.rels": x + f'<Relationships xmlns="{pkg}/relationships"><Relationship Id="rId1" Type="{rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        "xl/workbook.xml": x + f'<workbook xmlns="{main}" xmlns:r="{rel}"><sheets>' + "".join(f'<sheet name="{escape(s.name)}" sheetId="{i}" r:id="rId{i}"/>' for i, s in enumerate(sheets, 1)) + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>',
        "xl/_rels/workbook.xml.rels": x + f'<Relationships xmlns="{pkg}/relationships">' + "".join(f'<Relationship Id="rId{i}" Type="{rel}/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in n) + f'<Relationship Id="rId{len(sheets) + 1}" Type="{rel}/styles" Target="styles.xml"/></Relationships>',
        "xl/styles.xml": styles(),
    }
    for i, s in enumerate(sheets, 1):
        files[f"xl/worksheets/sheet{i}.xml"] = s.xml(i == 1)
    path = os.path.join(OUT, name)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for fname, content in files.items():
            info = zipfile.ZipInfo(fname, (2026, 12, 30, 0, 0, 0))  # same bytes on every run
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, content)
    print(f"{name:42} {os.path.getsize(path):>7} bytes")


EXAMPLES = [("Salon", "Canapé trois places", 1, 350, "Bon"), ("Cuisine", "Réfrigérateur", 1, 200, "Rayé"), ("Cartons", "Carton 1 : livres", 1, 60, "Bon")]


def workbook():
    last = FIRST + LINES - 1
    s = Sheet("Inventaire", "Inventaire de déménagement", "Remplissez les cases blanches. Les cases beiges se calculent. Les trois premières lignes sont des exemples : effacez-les.", [7, 18, 42, 11, 16, 16, 16, 15, 32])
    s.head(["N°", "Pièce", "Désignation", "Quantité", "Valeur d'un seul (€)", "Valeur totale (€)", "État au départ", "Vu à l'arrivée", "Remarques"])
    for i in range(LINES):
        r, d = FIRST + i, EXAMPLES[i] if i < len(EXAMPLES) else (None,) * 5
        s.put(f"A{r}", i + 1, "cnum")
        s.put(f"B{r}", d[0], "text")
        s.put(f"C{r}", d[1], "text")
        s.put(f"D{r}", d[2], "num")
        s.put(f"E{r}", d[3], "money")
        s.put(f"F{r}", d[2] * d[3] if d[1] else "", "cmoney", f'IF(OR(D{r}="",E{r}=""),"",D{r}*E{r})')
        s.put(f"G{r}", d[4], "text")
        s.put(f"H{r}", None, "text")
        s.put(f"I{r}", None, "text")
    s.options(f"B{FIRST}:B{last}", f"Synthèse!$A${FIRST}:$A${FIRST + len(ROOMS) + 2}")
    s.options(f"G{FIRST}:G{last}", STATES)
    s.options(f"H{FIRST}:H{last}", ["Oui", "Manquant", "Abîmé"])
    s.colour(f"H{FIRST}:H{last}", f'H{FIRST}="Oui"', GREEN)
    s.colour(f"H{FIRST}:H{last}", f'OR(H{FIRST}="Manquant",H{FIRST}="Abîmé")', RED)

    t = Sheet("Synthèse", "Total par pièce", "Les noms de pièce se changent ici ; les trois dernières lignes sont libres.", [26, 16, 18, 16, 22])
    t.head(["Pièce", "Objets", "Valeur (€)", "Vus à l'arrivée", "Manquants ou abîmés"])
    rng = lambda c: f"Inventaire!${c}${FIRST}:${c}${last}"
    end = FIRST + len(ROOMS) + 2
    for i in range(len(ROOMS) + 3):
        r, name = FIRST + i, ROOMS[i] if i < len(ROOMS) else None
        own = [e for e in EXAMPLES if e[0] == name] if name else []
        t.put(f"A{r}", name, "text")
        blank = lambda f: f'IF(A{r}="","",{f})'
        t.put(f"B{r}", sum(e[2] for e in own) if name else "", "cnum", blank(f"SUMIFS({rng('D')},{rng('B')},A{r})"))
        t.put(f"C{r}", sum(e[2] * e[3] for e in own) if name else "", "cmoney", blank(f"SUMIFS({rng('F')},{rng('B')},A{r})"))
        t.put(f"D{r}", 0 if name else "", "cnum", blank(f'SUMIFS({rng("D")},{rng("B")},A{r},{rng("H")},"Oui")'))
        t.put(f"E{r}", 0 if name else "", "cnum", blank(f'SUMIFS({rng("D")},{rng("B")},A{r},{rng("H")},"Manquant")+SUMIFS({rng("D")},{rng("B")},A{r},{rng("H")},"Abîmé")'))
    r = end + 1
    t.put(f"A{r}", "Total", "chead")
    for c, v, st in (("B", 3, "cnum"), ("C", 610, "cmoney"), ("D", 0, "cnum"), ("E", 0, "cnum")):
        src = {"B": "D", "C": "F"}.get(c)
        # the grand total reads the list itself, so a line without a room still counts
        t.put(f"{c}{r}", v, st, f"SUM({rng(src)})" if src else f"SUM({c}{FIRST}:{c}{end})")

    h = Sheet("Aide", "Comment utiliser ce fichier", "", [110], freeze=False)
    lines = [
        "Une ligne par meuble, une ligne par carton. Écrivez le numéro de la ligne sur le carton.",
        "Mettez la valeur d'aujourd'hui, pas le prix d'achat. Gardez factures et photos des objets de valeur.",
        "Notez l'état avant le départ. À l'arrivée, remplissez « Vu à l'arrivée » avant de signer.",
        "Déménagement hors de l'Union européenne : imprimez la liste en deux exemplaires, datez-la, signez-la et numérotez les pages. Les règles et les sources sont sur la page ci-dessous.",
    ]
    for i, line in enumerate(lines):
        h.put(f"A{4 + i}", f"{i + 1}. {line}", "wrap")
        h.heights[4 + i] = 34
    h.put("A9", "Modèle gratuit d'EXPEDITOP. Dernière version et explications :", "help")
    h.put("A10", URL)
    save("inventaire-demenagement.xlsx", [s, t, h])


def form(folder):
    os.makedirs(folder, exist_ok=True)
    heads = [("N°", 9), ("Pièce", 24), ("Désignation", 58), ("Qté", 11), ("Valeur (€)", 22), ("État au départ", 30), ("Vu à l'arrivée", 20)]
    cols = "".join(f'<col style="width:{w}mm">' for _, w in heads)
    rows = "<tr>" + "".join(f"<th>{html.escape(h)}</th>" for h, _ in heads) + "</tr>" + ("<tr>" + "<td></td>" * len(heads) + "</tr>") * 28
    page = f"""<!doctype html><html lang="fr"><meta charset="utf-8"><title>Inventaire de déménagement</title><style>
@page{{size:A4 portrait;margin:11mm}}*{{box-sizing:border-box}}body{{font:9.5pt/1.3 "Helvetica Neue",Arial,sans-serif;color:#111;margin:0}}
h1{{font-size:16pt;margin:0 0 3mm}}.f{{display:flex;gap:7mm;margin:0 0 3mm}}.f span{{flex:1;border-bottom:.3mm solid #777;padding-bottom:1mm}}.f .s{{flex:0 0 32mm}}
table{{border-collapse:collapse;width:100%;table-layout:fixed;margin:1mm 0 3mm}}th,td{{border:.25mm solid #888;padding:.8mm 1.2mm;text-align:left}}th{{background:#10233f;color:#fff;font-size:8.5pt;-webkit-print-color-adjust:exact}}td{{height:6.7mm}}
small{{display:block;color:#555;font-size:7.5pt}}</style><h1>Inventaire de déménagement</h1>
<div class="f"><span>Nom</span><span>Date du départ</span><span class="s">Page ____ / ____</span></div><div class="f"><span>De</span></div><div class="f"><span>À</span></div>
<table><colgroup>{cols}</colgroup>{rows}</table>
<div class="f"><span>Valeur totale de la page (€)</span><span>Fait le</span><span>Signature</span></div>
<small>Départ ou arrivée hors de l'Union européenne : deux exemplaires, datés, signés, pages numérotées. Détails et sources : {URL}<br>Modèle gratuit d'EXPEDITOP.</small></html>"""
    open(os.path.join(folder, "inventaire-demenagement.html"), "w").write(page)


if __name__ == "__main__":
    if "--html" in sys.argv:
        form(sys.argv[sys.argv.index("--html") + 1])
    else:
        os.makedirs(OUT, exist_ok=True)
        workbook()
