# Market research and unit economics

Pre-build market validation and source-grounded 12-month financial feasibility study conducted before scaffolding Goonerboxd.

## Verdict

Conditional Go as a free, open-source (AGPL-3.0), metadata-only web platform hosted on low-cost VPS infrastructure. Commercial billing stays deferred until organic usage clears the high-risk payment compliance floor.

Mainstream payment processors (Stripe and PayPal) prohibit adult-branded sites, and specialized adult processors (CCBill, Segpay, Epoch) charge 10.8% to 15% plus up to $1,950/year in card-network registration fees. Launching with paid subscriptions upfront loses cash in Months 1 to 12 in both Bear (-$2,145 cumulative cash) and Base (-$299 cumulative cash) scenarios. Running metadata-only on an existing VPS drops marginal hosting cost to near zero while avoiding visual-media age-verification and 18 U.S.C. 2257 visual recordkeeping burdens in key jurisdictions.

## Demand and competitor gaps

| Alternative | Type | Model | Strengths | Main gaps |
| --- | --- | --- | --- | --- |
| Letterboxd | Adjacent | Free, Pro $19/yr, Patron $49/yr | 30M+ members, watch diary, half-star ratings, TMDb sync | Hides adult titles behind opt-in settings, blurs covers on mobile apps, excludes non-TMDb studio scenes, exposes mainstream social graphs |
| IAFD | Direct reference | Free (ad-supported) | 540k+ titles and 200k+ performers and directors | Dated reference UI, no personal watch diary, no half-star curves, no curated social lists |
| StashApp + StashDB / TPDB | Power-user DIY | Free OSS + donations | 13,516 GitHub stars on Stash, structured GraphQL schemas, pHash matching | Requires self-hosting local video files and StashDB invite tokens; not a public web review platform |
| Adult DVD Empire / Data18 | Retail / index | Retail + affiliate ads | Long-running studio release reviews and scene records | Commercial store and ad clutter, explicit imagery triggers regional ID blocks, weak personal diary tools |
| Bookmarks / spreadsheets | DIY substitute | Free | Private, zero account needed | Broken tube links, no community ratings, no linked filmography graph |

## Positioning wedge

- Target audience: Adult film enthusiasts, Golden Age and indie/ethical cinema viewers, and StashApp catalogers who want a separate, calm watch diary.
- Differentiators: Zero hosted explicit media (fast typographic 35mm archive plates), pseudonymous no-email accounts, Shift+D Discreet Mode, dual feature and studio-scene cataloging, and instant JSON/CSV export.
- Regulatory posture: The US Supreme Court upheld Texas H.B. 1181 in Free Speech Coalition v. Paxton (2025) for commercial sites where more than one-third of material is sexual material harmful to minors, and France Arcom enforces SREN age verification on pornographic sites. The UK Online Safety Act section 79 excludes text-only content from regulated provider pornographic content. Hosting zero explicit imagery or video keeps Goonerboxd strictly text and typographic metadata while still shipping an 18+ notice, RTA meta tags (`RTA-5042-1996-1400-1577-RTA`), and an anti-NCII/DMCA reporting workflow.

## Bottom-up market sizing

Anchored to the `stashapp/stash` enthusiast floor (13,516 GitHub stars) and 1% to 5% of Letterboxd's 30M member base, using RevenueCat's 2.1% median freemium conversion rate and Letterboxd Pro/Patron pricing ($19 to $49/year):

- TAM: $120k/yr (Bear: 300k x 2.1% x $19) to $617k/yr (Base: 600k x 2.1% x $49) to $2.21M/yr (Bull: 1.5M x 3.0% x $49).
- SAM (English web users without app-store dependency): $36k/yr to $1.10M/yr.
- Top-down check: Letterboxd generates roughly $0.50/year per total member across subscriptions and ads ($15M projected earnings across 30M members), implying ~$150k/year at 300k niche members.

## Source-grounded 12-month commercial Patron model

Computed via `profit_model.py --strict` assuming $2,000 upfront adult card-network registration + setup, 10.8% to 14.5% adult payment processing fees, 2.1% to 3.5% freemium conversion, 4.5% to 6.2% monthly churn (ChartMogul <$25 ARPA median), $15 to $60/mo standalone Hetzner CX23 VPS overhead, and $50/hr founder opportunity cost:

| Metric | Bear | Base | Bull |
| --- | ---: | ---: | ---: |
| Ending active paid users (Month 12) | 17.1 | 137 | 1,157 |
| Total net revenue (12 months) | $163.94 | $2,933 | $28,824 |
| Total payment processing fees | $50.51 | $571.93 | $4,286 |
| Total variable COGS | $77.95 | $359.67 | $1,635 |
| Total fixed infra costs | $180.00 | $300.00 | $720.00 |
| Net cash profit (Month 12) | -$8.71 | $351.07 | $4,460 |
| Cumulative cash (after $2,000 upfront) | -$2,145 | -$298.99 | $20,183 |
| Effective founder rate (Month 12) | -$0.44/hr | $14.04/hr | $127.44/hr |
| Cash break-even users (monthly ops) | 26 | 27 | 71 |
| Economic break-even users ($50/hr) | 1,016 | 422 | 498 |
| Cumulative cash break-even month | none | none | Month 5 |

Traffic ramps are unverified pending live launch. Monthly VPS operations break even at 26 to 27 patrons, while upfront high-risk card registration ($1,950/yr) makes premature monetization cash-negative. Launching free and open-source removes the upfront cash cliff while validating whether organic community adoption clears 500+ accounts and 25%+ multi-title logging within 60 days.

## Primary sources

- Letterboxd membership and Pro/Patron pricing: https://en.wikipedia.org/wiki/Letterboxd and https://letterboxd.com/about/film-data/
- `stashapp/stash` and `stashapp/stash-box` GitHub telemetry (Dec 2026): https://github.com/stashapp/stash and https://github.com/stashapp/stash-box
- IAFD historical catalog milestones: https://en.wikipedia.org/wiki/Internet_Adult_Film_Database
- ChartMogul SaaS Retention Report (<$25 ARPA): https://chartmogul.com/reports/saas-retention-report/
- RevenueCat State of Subscription Apps 2025: https://www.revenuecat.com/state-of-subscription-apps-2025
- Stripe Prohibited Businesses (adult content): https://stripe.com/legal/restricted-businesses
- Hetzner Cloud pricing: https://www.hetzner.com/cloud/
- Free Speech Coalition v. Paxton (2025): https://www.supremecourt.gov/opinions/24pdf/23-1122_3e04.pdf
- UK Online Safety Act 2023 Section 79: https://www.legislation.gov.uk/ukpga/2023/50/section/79
- France Loi SREN / Arcom: https://www.vie-publique.fr/loi/289347-loi-sren-21-mai-2024-securiser-et-reguler-espace-numerique
- RTA Label specification: https://www.rtalabel.org/
