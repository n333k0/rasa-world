# rasaworld.com before the switch (2026-12-30, 19:50 UTC-3)
- Lovable project: Remix of ATELIER BY RASA, bdc78902-42d6-4a43-8b2d-f8f6e064c183 (luxe-reflection-lab.lovable.app)
- rasaworld.com: Active, primary. www.rasaworld.com: included, redirects to rasaworld.com. Lovable showed no DNS records.
- Published version: "Fixed mobile logo gaps", Dec 13, 4:51 PM
- Public DNS: A rasaworld.com 185.158.133.1; www is an alias of rasaworld.com; TXT _lovable.rasaworld.com and _lovable.www.rasaworld.com present

## What Lovable answers in V3 (943ddba5)
- "Domain unavailable. rasaworld.com is already connected to another project. Disconnect it there before connecting it here."
- Lovable gives each project its own DNS records. Checked with an unused name, v3check.rasaworld.com, added to each project and then removed:
  - V3: A 185.41.148.172, AAAA 2a07:8240::172, its own `_lovable` TXT (same values on a second try)
  - Old project: A 185.41.148.228, AAAA 2a07:8240::228, a different `_lovable` TXT
- So the move needs new records in AWS. The exact values for rasaworld.com only appear once it is disconnected from the old project.

## Status: stopped before the move. rasaworld.com is still on the old project.

# New plan (12-30, evening): V3 goes INTO the live project, the domain does not move

## Published version before the change, and how to go back
- "Fixed mobile logo gaps", Dec 13, 4:51 PM (it is both the newest version and the published one). See live-version-history.png.
- To go back: open the live project, History (clock icon), "Fixed mobile logo gaps" > Restore, then Publish > Update.
- Git: not connected (Developer > Git offers to connect), so there is no repo or commit.
- Full code saved on Neeko's computer: ~/Downloads/luxe-reflection-lab.zip, sha256 4ec37e8aa3c0dd8f6f3a4c2e02c3d9a25704a9ace04e3c10262b7251fe1d7477

## Must survive (names only)
- Domains: rasaworld.com (primary, www included), luxe-reflection-lab.lovable.app
- Lovable Cloud database: tables blg_articles (blog articles) and blg_sync_state; the .env file; drizzle migrations. Storage: no buckets
- Edge functions: blg-backfill-legacy, blg-sync, fetch-blog-articles, send-contact-email, submit-contact-inquiry, submit-event-brief, subscribe-newsletter
- Secrets: GOOGLE_ANALYTICS_MEASUREMENT_ID, BABYLOVEGROWTH_API_KEY, BABYLOVE_API_KEY, CLICKUP_API_TOKEN, CLICKUP_LIST_ID, CLICKUP_EVENT_BRIEF_LIST_ID, CLICKUP_COMPANY_LIST_ID, CLICKUP_MEDIA_LIST_ID, CLICKUP_PARTNERSHIP_LIST_ID, CLICKUP_VENDOR_LIST_ID, CLICKUP_EMAIL_FIELD_ID, CLICKUP_NAME_FIELD_ID, LOVABLE_API_KEY
- Forms: start your event (submit-event-brief), contact (submit-contact-inquiry), newsletter (subscribe-newsletter), calendar access (submit-contact-inquiry), DJ and ticketing topics (submit-contact-inquiry)
- Tracking: two Google Analytics tags, Google Ads, Google Tag Manager, two LinkedIn tags, Meta pixel
- Campaign: /Atelier-by-RASA-Dec2026 (counts the download, then opens the PDF) and /Atelier-by-RASA-Dec2026.pdf
- Favicon set, robots.txt, llms.txt, llms-full.txt, og-image.jpg

## Status, 12-30, 21:25 (UTC-3): V3 is in the live project's PREVIEW, not published
- rasaworld.com still shows the old site. Careful: pressing Publish > Update in the live project now puts V3 on rasaworld.com.
- V3 came from 943ddba5. Added for the live project: forms use its own backend and fit its functions, Google Ads lead count, second LinkedIn tag, the /Atelier-by-RASA-Dec2026 campaign link.
- Unchanged: domains, secrets, database, scheduled jobs, edge functions, .env.
- To undo before publishing: History > "Fixed mobile logo gaps" > Restore.
