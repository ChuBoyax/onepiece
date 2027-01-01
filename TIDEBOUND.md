# Tidebound — Claude Code build brief

Build a local, mobile-first visual prototype of **Tidebound — Scatter Arcade**. Implement the files, run the local preview and verify the result. The goal is an art-led pirate-anime game lobby where visitors immediately see a featured title and a grid of game covers. Keep the existing Tidebound name, artwork, palette and layout. Use concise English labels.

## Scope and setup

- Inspect the working directory first. Keep unrelated work intact. In an empty project use plain HTML, CSS and vanilla JavaScript. Create index.html, style.css and lobby.js alongside this brief. Inside an existing frontend project use its conventions and keep changes isolated.
- All artwork and fonts are supplied in the adjacent tidebound-assets folder. Inspect the images before laying out the page. The files are local. No external assets, provider SDKs, keys, scraping, API, sign-up or server logic are needed. The private ChatGPT preview is optional and may require sign-in.
- Use the original illustrated pirate crew, treasure chests and fantasy islands exactly as supplied. Keep their proportions. Draw ordinary navigation icons with inline SVG. Do not replace the artwork with emoji, stock photos, plain gradients, generic placeholders or other franchise characters.
- Prototype interactions are limited to changing UI states. Keep state in memory and reset it on reload. Never request, collect or transmit credentials. No real authentication, database, wallet, deposits, withdrawals, wagers, random outcomes, spin logic, payouts, audio, pop-ups on page load or deployment.

## Visual system

Use an ink navy page (#080F1E) with a subtle blue glow at the upper left (#162B4D), a darker sticky header (#0A1324), cream-white text, muted blue-gray labels (#B2BFD3) and golden yellow accents (#FFCC46). Primary buttons have a yellow-to-amber vertical gradient, a thin top highlight, a 3px dark gold lower edge and dark text. Rounded corners and soft shadows give the interface depth. Let the colorful illustrated covers carry most of the visual detail.

Load these files via local @font-face rules from tidebound-assets/fonts. Retain both font licenses.

- DMSans_400Regular.ttf for ordinary text and DMSans_700Bold.ttf for buttons and navigation
- BarlowCondensed_700Bold_Italic.ttf for bold condensed uppercase headings and corner ribbons

## First screen

1. The initial route opens the lobby. Use the same centered container for the header, banner and game grid. Set its width to 91.6% of the viewport up to 1410px. At 1348px wide aim for about 56px horizontal margins, an 80px header, a banner starting around y=106px and the first row of posters starting around y=507px. A visitor should see the entire first row at a typical 1366 × 768 desktop size.
2. Place tidebound-assets/brand.webp at the left of the sticky header, about 215px wide. Add a four-square icon and Lobby, an outlined heart and Favorites, then a history icon and Recent. Highlight the active tab in gold with a short gold underline. Right-align a dark inset Search games field and a compact gold Log in button with a user icon.
3. Use one full-width featured game carousel with manual controls. Give it a 23px radius, subtle edge and height clamp(256px, 23.3vw, 358px). Use object-fit cover, with the character on the right and a navy gradient over the left for readability. Start on Captain’s Bounty. Use featured/bounty.webp for scenery and featured/bounty-title.webp for the title. Golden Compass is the second slide using featured/compass.webp and featured/compass-title.webp. Paths here are relative to tidebound-assets.
4. Center the slide content inside the left third of the banner. Show a small gold FEATURED GAME caption between two stars, the transparent illustrated title at about 48% of banner height, then a gold Preview game button with a triangular play icon. Place two compact slide indicators at bottom center, with the active one a longer yellow pill. Use two small dark circular chevrons at bottom right. Allow swiping on mobile. Avoid automatic slide changes.
5. Leave about 30px before the library toolbar. Use symbols/blades.webp at 39px next to the white italic SCATTER GAMES heading at 34px. Right-align rounded All games, Hot and New filters. Highlight All games in solid gold initially. Give Hot an orange flame and New turquoise sparkles.
6. Put the poster grid 18px below the toolbar. Every cover has a 3:4 ratio, full-bleed image, thin edge, 16px radius and an outlined heart over a dark translucent circle at the top right. Only marked titles have a small slanted red HOT or teal NEW ribbon at upper left. The artwork already contains the title. Do not add a second title or description below it. Use accessible names on buttons. Desktop hover lifts a card 4px, adds a gold edge and reveals a small centered play icon.
7. Use a small footer reading “Tidebound · Visual demo only”. Keep the first screen clear of marketing copy, announcements, jackpot counters and promotional overlays.

## Exact poster order

All twelve WebP covers are in tidebound-assets/posters. The two featured games are separate from these twelve covers.

| Poster file | Title | Ribbon |
| --- | --- | --- |
| blazing-raid.webp | Blazing Raid | HOT |
| siren-gold.webp | Siren Gold | |
| skull-fortune.webp | Skull Fortune | NEW |
| tempest-blade.webp | Tempest Blade | |
| sun-vault.webp | Sun Vault | HOT |
| jade-fury.webp | Jade Fury | |
| pink-powder.webp | Pink Powder | NEW |
| kraken-rush.webp | Kraken Rush | |
| storm-beard.webp | Storm Beard | HOT |
| ruby-heist.webp | Ruby Heist | |
| shark-bay.webp | Shark Bay | NEW |
| ghost-ship.webp | Ghost Ship | |

## Mobile and tablet layout

- Use six grid columns above 1120px, five from 961–1120px, four from 761–960px and three at 760px or below. Reduce grid gaps from about 18px to 9px on phones.
- At 960px or below collapse search into a magnifier button. Tapping it shows a full-width search input beneath the header. Filter visible titles and hide the featured banner while a query is active. Include a clear button and empty state.
- At 760px or below move Lobby, Favorites and Recent to a fixed bottom navigation with icon above label, gold active indicator and safe-area padding. Keep the logo, search and Log in in the top bar. Add bottom space so the last posters scroll fully above navigation.
- At 390 × 844 aim for 14px side margins, a 62px header and an approximately 362 × 183px banner. Put the title in the left half and keep the captain’s eyes visible on the right. Use approximately 65% 40% image positioning. Keep SCATTER GAMES alongside All, Hot and New in a single row. Three illustrated posters should fit across, with at least two complete rows visible on the first screen. At 360px reduce icon size or hide the decorative swords to avoid wrapping.

## Click-through screens

- Clicking any poster or Preview game opens a centered game preview over a dark, blurred lobby. Preserve search, filters and scroll position on close. Include a title, heart and close control. Desktop shows the related cover at left and the reels at right in a rounded navy dialog up to 1000px wide. Mobile stacks a short, face-centered artwork strip above the reels. Use soft blurred extensions at the sides to avoid cutting off faces. Use a cover-based color accent for each game.
- Render a fixed board of five columns and three rows, with a beveled gold frame, dark jewel-tone cells, slim even separators and large centered symbols. Use CSS Grid and set the symbols to object-fit contain so every cell stays the same size. Use the nine transparent WebP files in tidebound-assets/symbols. The following fixed example uses asset basenames in left-to-right reading order.

| Row | Reel 1 | Reel 2 | Reel 3 | Reel 4 | Reel 5 |
| --- | --- | --- | --- | --- | --- |
| Top | ruby | chest | fruit | coin | blades |
| Middle | dial | bottle | chest | skull | ruby |
| Bottom | fruit | blades | pearl | chest | dial |

- Each chest already says SCATTER. Give these three cells a warm amber glow. Below the reels show fixed Demo credits 1,000, a disabled gold Spin button and Free spins 0. Keep the caption “Visual preview only. Spins are disabled.” visible. Nothing on this board changes when pressed.
- Log in opens an optional illustrated Demo login dialog. Use the Golden Compass banner and the Tidebound logo, a non-editable sample name YaxDev, decorative password dots, and Enter lobby and Continue as guest buttons. Neither control sends data. Both return directly to the games. Only the display name changes for demo login.
- Hearts toggle a temporary Favorites list. Recent lists viewed games in the order most recently opened. Include concise empty states with a Browse games action. Search should find both featured games and all twelve grid titles. Keep filters and search local.
- Include keyboard focus, Escape and browser Back for closing dialogs, touch-friendly controls and reduced-motion support. Use short 150–220ms transitions. No spinning or simulated outcomes.

## Completion check

Run locally. Test 360px, 390px, 768px and desktop widths if browser tools are available. Verify all assets load, the lobby is the first screen, demo login returns there, each preview has 15 cells and exactly 3 highlighted chests, and Spin stays disabled. Check horizontal overflow, the last row above mobile navigation, search, filters and closing a preview. Report what was tested, anything unverified and the local command or URL to open it. Keep the prototype local.
