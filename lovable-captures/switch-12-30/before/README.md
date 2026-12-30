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
