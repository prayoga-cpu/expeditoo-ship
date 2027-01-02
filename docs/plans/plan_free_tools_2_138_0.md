# Plan — four free tools (2.138.0)

1. Check demand (Google suggestions) and read the rules at their source: DSV, Service-Public F818, douane.gouv.fr.
2. Content and pure functions in `src/content/loading-metres` and `src/content/moving-inventory`, with tests.
3. Screens: `PalletCalculator`, `InventoryTool`, `VolumetricCalculator`, `LabelMaker`, and the shared `ToolLimits`.
4. Files: `scripts/make-inventory-files.py` (Excel, and the form printed to PDF by Chrome).
5. Pages, menu, footer, sitemap, `llms.txt`, two guides, the volume page.
6. Tests, types, lint, changelog check, then Chromium at 360, 390, 430 and 1280 px, light and dark.
