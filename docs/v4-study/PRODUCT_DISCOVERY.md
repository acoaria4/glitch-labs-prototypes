# V4 product discovery

Prepared **10 November 2026, Asia/Calcutta**. Research and planning only; no implementation, production media generation or publication is authorized. The user’s current request establishes the scope: gLitCh Labs’ app suite, **excluding Afterlight**, with explicit approval required before building and separate approval before publishing. The Cartier handoff is reference material, not additional authorization.

## Purpose and evidence standard

V4 should help visitors understand the studio’s care and craft, discover the app relevant to them, and reach the appropriate download, beta or product-information destination. The working audience is therefore a mixture of prospective app users and people evaluating the studio; this is an inference from the suite and request, not audience research. App audiences differ enough that the experience needs a clear collection index and direct navigation alongside its cinematic journey.

Discovery covered the prototype repository, the local public-site source, and the Expenses, AURA and Lumen source repositories. Source code establishes what the inspected checkout implements, not what an installed release currently delivers. Historical marketing, release notes, current source and public distribution have been kept distinct. No app was built, installed or exercised during this product-facts pass.

## Products and narrative opportunities

| App | Supported product purpose | Likely audience — inference | Evidence worth showing |
| --- | --- | --- | --- |
| **Expenses** | Local-first personal spending and shared expenses, with budgeting, flexible splits, balances and optional sync. | Individuals tracking everyday costs; friends, families and groups sharing expenses. | A real expense entry, shared split and resulting balance; clear separation between personal and group records. |
| **AURA** | Tamil Vedic astrology presented through charts, positions, dasha dates, saved charts, calendar and daily horoscopes. | People who use Tamil/Vedic astrology and want a clear chart/calendar tool. | A genuine South Indian chart, dates and a Tamil/English calendar view; show information as the app presents it. |
| **Lumen** | Short quiz-based school revision, answer explanations and progress, with a free ten-question Daily Spark and Pro subject/chapter practice across available Grades 9–12 content. | Secondary-school learners; parents considering a revision tool. | One real question, its explanation and earned progress; a complete small learning action rather than a wall of dashboard metrics. |

**Expenses.** The [source overview](G:/Programs/expenses-by-glitchlabs/README.md:3) describes personal budgeting and group splits. [Shared features](G:/Programs/expenses-by-glitchlabs/README.md:62) include equal, percentage, shares and exact-amount splits, multiple payers and settlements. [Current Settings](G:/Programs/expenses-by-glitchlabs/src/components/Settings.tsx:454) contains cloud sync. This supports an original sequence from individual cost to shared clarity. Use fictional demonstration records, avoid financial-advice claims, and do not imply bank integration or automated imports without separate evidence.

**AURA.** The [overview](G:/Programs/AstroAI/README.md:4) describes chart calculations, dasha, calendar and bilingual presentation. Its broad feature summary is older than important release gates. The [current frontend gate](G:/Programs/AstroAI/frontend/src/constants/readingAvailability.mjs:2) and [backend gate](G:/Programs/AstroAI/backend/app/core/reading_availability.py:14) close detailed personal readings. The storyboard should center on the chart and calendar, and retain the temporary-unavailability disclosure wherever relevant. A material orb or crescent can introduce the identity; it must lead to real product evidence rather than imply predictive accuracy.

**Lumen.** The [current README header](G:/Programs/lumen/README.md:1) supersedes much of its historical body. [Current dashboard and quiz code](G:/Programs/lumen/src/main.js:104) implement ten-question Daily Spark, answer feedback and explanations. [Membership UI](G:/Programs/lumen/src/account-ui.js:17) supports Monthly and Yearly options, despite older documents describing monthly only. The product is NCERT/CBSE-first, independent of those organizations; do not imply official endorsement, complete syllabus coverage or educator certification. Current content excludes language subjects. The defining moment should be understanding an answer, not an invented score, leaderboard or learning-outcome claim.

## Distribution and action destinations

| App/action | Existing destination | Verification on 10 November 2026 |
| --- | --- | --- |
| Expenses / Android | [Google Play](https://play.google.com/store/apps/details?id=com.glitchlabs.expenses) | Present in public-site source; inaccessible through the web tool, so listing availability is unverified. |
| Expenses / iOS | [App Store](https://apps.apple.com/us/app/expenses-gl/id6795235758) | Live listing inspected. It describes personal/shared expenses, on-device start and optional sync. |
| AURA / Android beta | [Google Play](https://play.google.com/store/apps/details?id=com.glitchlabs.aura) | Present as beta in public-site source; web-tool access failed. Current track and enrollment are unverified. |
| AURA / iOS beta | [TestFlight](https://testflight.apple.com/join/xzZr5UCK) | Present in public-site source; web-tool access failed. Capacity and enrollment are unverified. |
| Lumen / product details | [Existing local product page](G:/Programs/glitch-labs-prototypes/v1/lumen/index.html:5) | Existing page says Coming soon with disabled download controls. No confirmed public store destination found. |

These destinations come from the [Expenses](G:/Programs/gLitCh-Labs-Releases/expenses/index.html:5), [AURA](G:/Programs/gLitCh-Labs-Releases/aura/index.html:5) and [Lumen](G:/Programs/gLitCh-Labs-Releases/lumen/index.html:5) public-site sources. Failed access is not proof of an unavailable listing. Use verified product-information actions until release destinations are confirmed. Do not invent a waitlist, capture form, store link or launch date.

## Contradictions and decisions needed before implementation

Expenses’ README retains an on-device-only sentence, but newer source and its live App Store listing support optional sync. Use the latter, narrower description. Release-note files are development records, not proof that their version is public.

AURA’s [September reading-pause note](G:/Programs/AstroAI/docs/releases/2026-09-23-reading-pause-and-ci.md:5) included compatibility results; the newer [testing runbook](G:/Programs/AstroAI/docs/PAYMENT_REINTRODUCTION.md:13) and current Porutham route describe available compatibility during testing. Confirm the intended distributed build before featuring Porutham. [Current distribution flags](G:/Programs/AstroAI/frontend/src/constants/distribution.mjs:3) disable payments: do not import Pro pricing or sales language from older launch guides.

Lumen’s [billing audit](G:/Programs/lumen/docs/RELEASE-BILLING-AUDIT.md:33) records local/automated checks and remaining native/store checks. It does not prove a charged production transaction or public availability. Its [screenshot guide](G:/Programs/lumen/store/google-play/en-US/UPLOAD-GUIDE.md:25) identifies real responsive-app captures using fictional learner Mira, not signed-native captures. Those six images can support the storyboard, subject to currency and crop review; their existence does not resolve release status.

Before building, confirm the intended distribution/status wording and usable action for each app, the exact source revision to demonstrate, and which real interface captures are approved. These gaps affect public promises and scene content. They do not justify filling the experience with invented functionality.
