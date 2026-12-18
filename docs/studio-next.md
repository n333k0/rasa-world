# RASA Studio: review (Dec 18) and the next round

Both demo apps, Studio 1 (`studio/`) and Studio OS (`studio-os/`), after Studio 24 / OS 14 and the Dec 18 fix round.

## Where it stands

- **The story works.** The tour opens on the AI crew: who does what, the model for each job, smart routing, and adding a model. Then one sentence becomes a plan, and the plan becomes approvals, posts, briefs and deliveries.
- **Ahmad is the signed-in owner in both apps.**
- **The Conductor answers from the data, in both apps.**
  - Studio OS: status, ads, what's ready, the team, weather, margin, which sponsor to chase, and moving an event.
  - Studio 1: when an event is, who someone is (and the client contact), what needs you, what waits on clients, sales, spend and margin, and moving an event.
  - Questions never create anything. Changes go through plans or approvals, and anything that sends or spends waits for a yes.
- **The numbers agree.**
  - Budget and Finance read the same budget lines.
  - The Rivian test-drive count matches the ads.
  - The run of show matches the chats and the news.
- **The weak spot:** anything the Conductor wasn't built for still gets a polite "I'm not sure" with suggestions. In a live demo, someone will eventually ask something off-script.

## Next round, in order of impact

1. **A real model behind the Conductor (both apps).** *Dec 18, round 27: the hook is built and off by default (Settings, Models in both apps; the Worker is in `tools/conductor-worker`). It goes live once Neeko deploys the Worker with an API key.* Unscripted questions get real answers about the demo's own data.
   - A small serverless function (a Cloudflare Worker or Vercel) holds the API key. The browser never sees it.
   - The function sends Claude the question, plus a compact snapshot of the workspace: events, needs, budgets, campaigns, posts, sponsors, the team.
   - Claude has the same tools the scripted Conductor uses: answer, propose a plan, open a window. Posts and spend still wait in Needs you.
   - The scripted intents stay as the instant path and the fallback when offline.
   - Needs: a hosting account and an API key, both from Neeko.
2. **Watch the crew work.** *Done in round 27: "Crew at work" in both apps.* A live feed of agent runs: which agent, which model, what it read, what it produced, how long it took and what it cost, with "replay" on each.
   - It sells "agentic workspace" better than any slide.
   - The pieces are already there: Activity, AI usage and Models.
3. **Show-night control room.** The live event as one screen:
   - check-ins against the run of show, incidents, weather and the staff roster;
   - "push to the crew" messages;
   - the Conductor answering "are we on time?".
4. **Close-out pack.** *Done in round 27, both apps.* After an event, one click builds the client recap: results against the goal, best posts, press, sponsor ROI, the final invoice and the aftermovie. It goes out as a link the client can approve.
5. **Sponsor agent.** It ranks deals weekly, drafts follow-ups (started this round) and builds a tailored sponsor deck from the Brain and past results.
6. **Vendor and permit desk.** Quotes, holds, insurance and permit deadlines per venue, with expiry alerts in Needs you. The Santa Monica sound-limit story would plug straight in.
7. **Guest journey preview.** Exactly what a guest receives, in order: save the date, invitation, reminder, ticket, day-of text, thank-you. Each step shows open and RSVP rates and is handed off to Tabulah.
8. **Client portal parity in Studio OS.** One click shows exactly what Rivian's Marcus sees, with his approve button (Studio 1 already has this).
9. **The Monday CEO brief (both apps).** *Done in round 27, both apps.* A one-screen read for Ahmad every Monday: cash, margin, the pipeline, what slipped, what needs him. It can be read out in talk mode and sent as an email draft.
10. **Change orders.** When a client asks for more (more guests, another night), the crew prices the change, updates the budget and the contract, and sends it for a signature, all in one approval.
11. **A people card.** Tap any name (client, talent, crew) to see the role, the events, the last messages and what they owe or are owed.

## Quick wins for the next pass

*The first four were done in round 27.*

- One source of truth for the event numbers in Studio 1. Rivian shows a $218K budget-line total against $188K committed, the venue "booked" in one place and "held" in another, and 60 guests on the list against 372 RSVPs. Each of these should read from one place, like Studio OS does now.
- Tabulah's profit per event and Finance's margin should use the same figures.
- Client portals: say "Your budget" instead of "Agreed budget" while it's still a draft. Show only the client's own creative. Have the client's agent say plainly what it can't see ("costs on RASA's side aren't shared here").
- Live page: a clock that follows the run of show, so "now" and "next" move during a demo.

- Every "Approved" toast links to the result: the receipt, the post or the booking.
- Ads: show "Return on spend" for the ticketed events, and "cost per sign-up" instead of a dash for the others.
- A real photo of Ahmad for his avatar (initials until then).
- Marketing layout: the Assets window shrinks to its content. Show day: Tabulah shows live check-ins instead of white space.
