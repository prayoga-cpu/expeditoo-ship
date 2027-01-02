# Changelog

All notable changes to EXPEDITOO are documented here, newest first.

This file is the **source of truth** for releases. `/changelog` and
`GET /api/public/changelog` are rendered from it at build time, and
`pnpm changelog:check` refuses a release whose version does not agree with
`package.json`, `src/lib/version.ts` and `STATUS.md`.

Format: `## [version] - YYYY-MM-DD · tag` where `tag` ∈ `feat | fix | infra | ux`.
Written for the people who use the platform — drivers, operators and clients.
The engineering half of each release lives in [`STATUS.md`](./STATUS.md).

History before `2.0.0` belongs to the v1 goods marketplace and is not recorded:
the first release below is the commit that began the transport pivot.

## [2.138.0] - 2027-01-02 · feat

Four free tools for people preparing a transport, and one page that lists them all.

- **Moving inventory:** list your belongings online, or download an Excel file of 300 lines or a PDF to print. The page also says what French customs ask for when you move to or from a country outside the European Union.
- **Floor metres for pallets:** choose your pallets and see how much of a lorry they take, with the formula carriers publish, a table and the number of pallets in a full trailer.
- **Volumetric weight of a parcel:** see the weight a parcel carrier really counts, for express and for road transport.
- **Labels for your boxes:** print numbered labels with one colour per room, and large « fragile » signs, on A4 sheets.
- **What a free tool cannot do:** these pages, and the volume calculator, now say plainly where they stop and what posting a request adds.
- **Easier to find:** « Free tools » in the menu and the footer opens the list, and two guides link to them.

## [2.137.0] - 2026-12-30 · feat

Eleven more guides for moving house and for awkward objects.

- **Which van to choose:** inside dimensions, payload and the volume of four example homes, so you know what fits before you book.
- **Moving day, organised:** a checklist week by week, the parking permit rules of four cities, and what a van with a driver includes.
- **Heavy and awkward:** a safe, a slate billiard table, a pallet and a wine cabinet, with what to measure and what to tell the carrier.
- **Living or fragile:** an aquarium, plants and a bicycle, step by step.

## [2.136.0] - 2026-12-30 · feat

A free calculator for the volume of a move, and four more guides.

- **How many cubic metres:** a new page adds up your furniture and boxes in m³, shows the dimensions behind every item, and says what size of van to plan for. No account and no email.
- **From the volume to offers:** one button opens a moving request with the volume already in its title, and another copies your list so you can paste it into the description.
- **A mattress, a wardrobe:** two guides on what can be folded or taken apart, how to carry it and how to protect it.
- **A motorbike or a scooter:** what to tell the carrier, how to prepare it the day before and how it is tied down.
- **A mirror or a painting:** why glass travels upright, and what must never touch the paint.

## [2.135.0] - 2026-12-30 · feat

Four new guides for people who have one thing to move.

- **What makes the price:** a guide on what raises or lowers the price of moving a piece of furniture, and how to get offers you can compare.
- **Bought second-hand, far away:** how to have a piece of furniture delivered when the seller is at the other end of the country, without going there yourself.
- **A sofa:** how to know whether it goes through the door, what to take apart and how to protect it.
- **A fridge or a washing machine:** how to prepare it, which way up it travels, and how long to wait before plugging a fridge back in.
- **Easier to find:** the guides have shorter summaries, so search results no longer cut them off, and they link to each other where it helps.

## [2.134.0] - 2026-12-27 · ux

A clearer name in the menu.

- **Transport tracking:** the menu entry that opens your deliveries is now called « Suivi de transport » in French and "Transport tracking" in English. It used to say « Suivi d'expédition ». The help answer on how to track a transport uses the new name too, and now names the right tab on a phone: « Livraisons » in the bottom bar.

## [2.133.0] - 2026-12-16 · feat

A wallet for clients.

- **My wallet:** from your profile, « Mon portefeuille » shows a balance you can add money to, by bank card or by bank transfer, with the history of every movement.
- **Paying a request from the wallet:** when you accept an offer on the request's page, you can pay with your balance if it covers the whole amount.
- **Refunds:** a request paid from the wallet and then cancelled is refunded to the wallet.
- **Bank transfers:** you receive a reference to put on your transfer, and the balance is credited once we have received it.

## [2.132.0] - 2026-12-16 · feat

Two options the client asked for, and a fix in the message list.

- **Fixed price on a request:** on the « Budget » step you can switch on « Prix fixe, sans négociation ». Transporters then offer at that price or not at all, and no counter-price is sent. You still choose your transporter and pay when you accept.
- **Arrival day on a trip:** a transporter can say when a trip arrives (the same day, the next day, or up to 14 days after leaving). It is optional, and only the transporter sees it.
- **Opening a conversation:** a tap on a conversation in the list could do nothing when some text was selected elsewhere on the page. It now opens.

## [2.131.0] - 2026-12-16 · ux

The client's five points of 15 December on the entry screens.

- **Buttons at the bottom of a form:** on a phone or tablet, « Brouillon » and « Suivant » stay at the bottom of the screen while you scroll, including when the bottom menu hides. They used to float above the bottom with the form showing underneath.
- **The same on the other entry screens:** the driver application, adding a vehicle and adding an address keep their « Enregistrer » button at the bottom of the screen.
- **Date boxes:** on an iPhone or iPad the « Du » and « Au » boxes stay inside their card, and they are narrower on a tablet.
- **« Retrait » instead of « Enlèvement »:** everywhere in the French version.
- **Payment wording:** the request form and the thank-you page now say « Vous effectuerez le paiement après avoir validé l'offre du transporteur ».

## [2.130.1] - 2026-12-15 · ux

Two changes on the first step of « Demander un transport », asked by the client.

- **« Décrivez votre demande »:** the help text now asks for the departure town or place and the destination, instead of « d'où » and « vers où ».
- **« Brouillon » and « Suivant »:** at the bottom of the form, each in its own box of the same size; on a phone the two share the width of the row, which now sits directly on the bottom menu instead of floating above it with the form showing in between.

## [2.130.0] - 2026-12-14 · ux

The app's frame has no thin lines left: nothing under the top bar, nothing beside the side menu.

- **Top bar:** the line under it is gone. At the top of a page the bar and the page are one surface; once the page scrolls under it, the bar lifts on a soft shadow (in dark mode it also turns one shade lighter).
- **Side menu:** the line beside it is gone, and the current page is a pale blue pill with dark blue text instead of a solid blue block.
- **A page opened from a scrolled page starts at its top.** On a phone, a page opened from the menu could show its middle.

## [2.129.0] - 2026-12-14 · ux

The pages no longer sit on plain white, or on black in dark mode.

- **Light mode:** the page is a soft blue-grey and cards, tables and menus are white on top of it, so each block stands out by its ground. The top bar and the side menu take the page's own tint.
- **Dark mode:** the page is a dark grey instead of near-black, and cards and menus are each one step lighter.
- **The site's pages** (journal, help, legal, guides) use the same two grounds, and secondary text is slightly darker in light mode so it stays easy to read.

## [2.128.1] - 2026-12-14 · fix

Three phone layout fixes found by opening 2.128.0 in a browser at 390 px, light and dark.

- **« Mes demandes »:** the « Importer » and « Trouver un transporteur » buttons sit on their own line under the title on a phone; the second one was cut off at the edge of the screen.
- **Board chips:** the five filter chips have their own line on a phone, so more than two are visible at once.
- **Import dialog:** the file button reads « Choisir un fichier CSV » instead of the browser's own English « Choose File ».

## [2.128.0] - 2026-12-14 · feat

The second half of the client's messages of 13 December: importing a file of requests, vehicles on trips, filter chips on the board, a change of e-mail address and a shorter search.

- **Import a file of requests:** « Importer » on « Mes demandes » reads a CSV from your own system, shows what it understood row by row, and gives you the same rows back in Expeditop's format to correct. Only the rows that are complete become drafts, and you publish each one yourself.
- **Your vehicle on a trip:** a trip now says which vehicle you drive (small car to truck), whether it has a tail lift, how many drivers and the largest volume. Requesters see the vehicle type and the tail lift when they look for a carrier, and can filter on both.
- **Filter chips on the board:** « Voir tout », « Mes trajets », « Urgentes », « Autour de moi » and « Résa instantanée » sit above the list of jobs.
- **Change your e-mail address:** a new card in your profile sends a 6-digit code to the new address; the old address is told, and your other sessions are signed out.
- **A few more details on your driver application:** languages spoken, areas served, years of experience and insurance, all optional, shown to the team reviewing your file.
- **A shorter search:** on a phone the search for jobs shrinks to one line after you search, and the trip form hides the country choice until you need it.
- **Withdrawals need bank details:** a driver who has not given an IBAN is asked for it before requesting a withdrawal, with a link to the form.
- **Words and reading:** the mode switch and the site menu say « Je transporte » and « J'expédie », and the legal pages and guides are set in a heavier weight with more space between paragraphs.

## [2.127.0] - 2026-12-14 · feat

The first half of the client's messages of 13 December: a carrier search, bank details for payouts, the history of a driver file, and a dozen wording and screen fixes.

- **Find a carrier:** a new « Trouver un transporteur » page, opened from « Mes demandes » and from your profile. Give a departure town, an arrival town and, if you like, a day: you see the drivers who declared that trip and agreed to be contacted, and you can write to one in a tap. It shows the same few public details as a request's own list, never an address.
- **Bank details for drivers:** the bank form now asks for the account holder's name and keeps the IBAN and BIC in full, encrypted. Only the finance team and administrators can show it, from the withdrawals queue, and each time it is shown is written in the driver's file history.
- **A driver file's history:** administrators see, on a driver's activity page, every step of the file: sent, approved, refused, suspended, a document replaced, and changes of company, SIRET, phone or address with the old and the new value, plus who looked at the bank details.
- **Deliveries:** the page, the sidebar and the phone bar all say « Livraisons » now. The list can be narrowed by stage: being prepared, picked up, on the way, delivered or cancelled.
- **A second phone number:** your details accept another number, kept as private as the first.
- **« J'ai un problème »:** the button on a run opens with « the size or weight does not match the listing » first, with photos, and opens a conversation with support.
- **Admin lists:** the drivers list shows the driver's kind beside the name, and the users list says « Demandeur », « Chauffeur particulier » or « Chauffeur professionnel ».
- **Wording:** « Mes informations » comes first in your profile; the board opens with « Je recherche des transports »; the card reminder and the payment-method text read as the client asked; professional applicants are told their file needs documents before validation; a driver who has sent a file is pointed to « Mes trajets ».

## [2.126.3] - 2026-12-14 · infra

The client's messages of 13 December are recorded. Nothing changes in the app.

- **Feedback portal:** STATUS.md now holds the 26 points raised on 13 December, each with what was found in the code, and the client's six answers to the questions sent that morning. 13 points are ready to build in the next update.

## [2.126.2] - 2026-12-13 · fix

Payment-provider identifiers no longer leave the server.

- **Nothing about a Stripe account in your session:** signing in used to send your browser the identifier and status of a linked Stripe account. Neither is sent any more.
- **A safety net on answers:** the site now strips payment-provider identifiers and sign-in secrets from the answers it sends, even if a screen is later built carelessly.
- **Your own offer shows less of your account:** when a carrier reads their own offer, only their name, pseudo and picture come with it.

## [2.126.1] - 2026-12-13 · fix

The link to a Stripe account is removed from « Mes gains », at the client's request.

- **No Stripe account for drivers:** the « Virement automatique » card is gone from « Mes gains ». The site no longer opens a Stripe account for a driver, links to one or shows anything about one.
- **Payouts by request again:** what a driver has earned is paid as before the change of 11 December: a withdrawal request, approved and transferred by our team. Nothing is sent automatically any more.
- **Card payments are unchanged:** paying for a transport, saved cards and refunds work as before.

## [2.126.0] - 2026-12-13 · feat

A trip can name the towns it passes through, and six faults found while answering the client's questions are fixed.

- **Stops on a trip:** in « Mes trajets », a carrier can add up to three towns the trip passes through, in order. Requests are then matched along the road actually driven, and « Voir les demandes » opens the board with the same stops. Only the carrier sees them.
- **Tapping a conversation opens it:** on a phone, a tap whose finger slid a few pixels was taken for a swipe and did nothing.
- **Reading back in a conversation:** a new message no longer pulls you to the bottom while you read older ones. A « Nouveau message » button appears instead, and an arrow takes you back down.
- **The same name everywhere in messages:** the top of a conversation now shows the pseudo first, like the inbox, with the full name beside it.
- **Same-day delivery stays same-day:** choosing « Date précise » no longer moves a delivery planned for the pickup day to the next day.
- **An offer in a conversation, for today:** a time of day that is already over can no longer be chosen, so the offer is not refused afterwards.
- **Access code:** if the e-mail with a new code cannot be sent, the code you already received keeps working.
- **Driver application:** your « À propos » text is shown again when you reopen the form, and in the summary. A company number one digit off a SIRET is pointed out, and a phone typed without a country code shows how it will be saved.

## [2.125.0] - 2026-12-12 · feat

Deleting an account is confirmed by e-mail and shown everywhere as deleted, a user can delete their own account, and « Suivi » has a calendar.

- **Delete your own account:** « Paramètres » → « Supprimer le compte » now deletes it at once, after you type your e-mail address. It used to open an e-mail to the team.
- **A confirmation e-mail:** whoever deletes the account, you or our team, an e-mail confirms it at the address the account had.
- **What is erased and what is kept:** the name, phone, addresses and sign-in methods are erased, open requests are cancelled and pending offers withdrawn. Completed transports, their payments and their invoices are kept, under the name « Compte supprimé ».
- **Not while a transport is under way:** an account with a transport in progress cannot be deleted until it is finished or cancelled, and the message says where to go.
- **Shown as deleted everywhere:** in conversations, on offers and transports, in reviews and in the team's lists, the person reads « Compte supprimé ». The conversation stays readable and can no longer be written in.
- **For the team:** deleting an account no longer removes the other person's transports, invoices and messages with it. A deleted account shows the status « Supprimé » in the user and driver lists.
- **A calendar on « Suivi »:** a new « Calendrier » tab shows a month with the days you have a pickup or a delivery. Choose a day to see its appointments, with the time, the route and a link to the transport.

## [2.124.0] - 2026-12-11 · feat

A phone number and an address are now required to use Expeditop, and the team sees a person's full contact details in one place.

- **Phone and address required:** an account that has no phone number or no address is asked for them when it opens the app, and they must be given to continue. This applies to accounts that already exist: they are asked at their next visit. Only what is missing is asked, and « Se déconnecter » is the way out.
- **Asked once:** a driver whose application already holds a phone and an address is not asked again, and the address given is saved in « Mes adresses » so it can fill a request.
- **For the team, on an account's page:** « Coordonnées personnelles » now also shows the e-mail, the address and whether a driver application exists, with its type and status. It showed « Non renseigné » for a phone that the driver application held.
- **A driver's phone on their account:** the phone given in a driver application is also kept as the account's phone when the account had none.

## [2.123.0] - 2026-12-11 · feat

A driver can be paid automatically through Stripe, and four layout problems reported on a tablet and a phone are fixed.

- **Automatic transfer for drivers:** « Mes gains » has a new card. An approved driver connects a bank account once, with Stripe; each delivery paid by card on Expeditop is then transferred 48 hours after delivery, with no minimum and nothing to request, unless a problem was reported on it.
- **The withdrawal request stays:** a driver who has not turned the automatic transfer on, and jobs passed on by Expedion, are still paid on request by an operator, from 20 €.
- **Request form on a tablet:** « Retour » and « Suivant » now stay above the bottom menu instead of being covered by it.
- **A request's page:** the bottom menu is shown there too, and an arrow at the top leads back to « Mes demandes » or to the jobs.
- **Pickup and delivery on a phone:** the two addresses are shown one under the other, both in full, instead of side by side with the second one cut off.
- **Making an offer:** the line « Au-dessus du budget du client. C'est autorisé. » under the price is removed. An offer above the budget is still allowed.
- **Header on a tablet:** between 768 and 1023 px, « Demander un transport » is an icon and your account shows your initials only. Their text ran under the other buttons.

## [2.122.2] - 2026-12-10 · infra

The feedback record is brought up to date after the launch. Nothing changes in the app.

- **Feedback portal:** STATUS.md now says what is live (2.122.1 in production since 10 December), what is still open (29 of 119 rows, none of which can be built without an answer) and what is left to do by hand.

## [2.122.1] - 2026-12-10 · fix

The help centre is a public page of the site again, and a visitor is no longer shown the app's menus.

- **Help centre:** « Centre d'aide » on the home page, in the menu and in the footer opens a public page with the frequent questions and how to write to us. It no longer opens inside the app, signed in or not.
- **Help in your account:** the page with « J'ai une demande » and the support chat is still in your profile, under « Contact & Aide ».
- **A request seen from the home page:** a visitor who opens a request now sees it with two buttons, « Se connecter » and « Créer un compte », and comes back to that request afterwards. Before, they saw the app's sidebar, bell and messages, none of which they could open.
- **« Mes demandes » and the driver area without an account:** both now send you to sign in and bring you back, instead of showing an empty app.

## [2.122.0] - 2026-12-10 · feat

The pickup and the delivery each say whether their dates are fixed, and a pickup can name several possible dates.

- **The delivery has its own « dates fixes ? » question:** you can now set a precise pickup with a flexible delivery, or the other way round. Until you answer for the delivery, it follows the pickup as before.
- **Several possible pickup dates:** under « Date précise », « Ajouter une autre date possible » lets you name up to six days at the same time of day, for example the 15th, the 17th or the 19th.
- **Carriers offer on one of your dates:** their calendar opens only the days you named, and offers are accepted until six hours before your last date.
- **Your request says it clearly:** it lists the possible pickup dates and says which end is flexible.
- **Offers keep « le jour même / J+1 / J+2 / J+3 » for delivery.** A delivery calendar on offers was looked at and not built in this version.

## [2.121.0] - 2026-12-10 · ux

The request form is shorter and easier on a phone, and « Mes demandes » shows more requests per screen.

- **A shorter request form on a phone:** each step now shows what it needs and keeps the rest behind one « Plus de détails » button. The first step is a little over one screen instead of two.
- **« Suivant » always in reach:** the button stays at the bottom of the screen on a phone, with the way back and « Brouillon » beside it. You no longer scroll to the end of a step to continue.
- **You see where you are:** a line under the four steps reads « Étape 2 sur 4 — Quand », and tapping an earlier step takes you back to it.
- **Nothing was removed:** description, fragility, packaging, exact hours, access notes and contacts are all still there. Anything you already filled in opens by itself, on a saved draft too.
- **« Mes demandes » on a phone opens as cards:** four requests fit on a screen instead of two. The other views are one tap away and your choice is remembered.
- **A lighter detailed view on a phone:** each request keeps its status, reference, price, towns and dates. Packaging and weight are on the request's page.
- **Fix: the map's credit no longer covers the map** when you choose an address on a phone.
- **On a computer** the form and the lists are unchanged.

## [2.120.1] - 2026-12-10 · infra

Nothing you can see changes. The record of the last release was corrected, and one check was ticked off.

- **The corridor fault never reached the test site:** the note on yesterday's fix said public route pages had failed on the test site. They had not: the build check refused that version before it went online.
- **The admin activity page was opened on full data:** an account's requests, offers, conversations and contacts were read on a database with four months of history, on a phone and on a desktop screen.

## [2.120.0] - 2026-12-10 · feat

Start a request without an account: you fill the form first, and create your account when you publish.

- **The form opens for everyone:** « Demander un transport » no longer asks you to sign in first. You fill in what, when, where and your budget; the last button, « Créer mon compte et publier », keeps your request on your device while you create your account, and you find it again right after, ready to publish.
- **Photos come once you have an account:** a guest's form says so where the photos go, and invites you to add them when your request is back on screen.
- **Weight and size on the home page:** the home page's form has two new lists, « Poids » and « Taille ». What you choose there is already filled in when the request form opens.

## [2.119.0] - 2026-12-10 · feat

Four more points of the open feedback: a map on the home page, a page for carriers, favourites, and who each account talks with.

- **A map on the home page:** under the latest requests, a small map now draws each one as a line between its two towns. It places a town, never a street: the points are rounded to about ten kilometres before they leave the server.
- **A page for carriers:** « Devenir transporteur » in the site's menu and footer now opens its own page, which says what a carrier does on Expeditop, what the application asks for and how it is checked, with one button to start.
- **Favourites:** on a delivery's page, a heart keeps the carrier (or, for a carrier, the requester) you worked with. « Mes favoris », from your profile, lists them with their rating, how many jobs you did together and the towns of those jobs. Only someone you already shared a job with can be kept.
- **For the team, who talks with whom:** an account's activity page has a « Contacts » tab: each person the account talked with, with the conversations, linked requests and messages between them. The top of the page also says how many requests were awarded and how many offers were accepted.

## [2.118.0] - 2026-12-10 · feat

Phones: asked once when you publish your first request, and shown to the other side only once a job is paid.

- **Your phone, asked once:** the first time you publish a request, the last step asks for your phone number. It is saved to your profile and not asked again. Saving a draft never asks for it.
- **The other side's phone, after payment:** on a delivery's page, the requester now sees the carrier's phone and the carrier sees the requester's, as soon as the job is awarded and paid. Before payment the page says the number will appear there; after a cancellation it is hidden again. Messages stay open the whole time.
- **A second number for your contact person:** « Coordonnées personnelles » on your profile takes a second phone for the person to contact. Their numbers are seen only by you and the Expeditop team, never by a carrier or a requester.

## [2.117.0] - 2026-12-10 · feat

Two rules changed for people in the middle of a job: offers are no longer lost when bidding closes, and a delivery photo no longer needs your phone's position.

- **Your offers wait for you:** when the time to send offers ended, a request used to close at once and every offer on it was lost, even with hours left before the pickup. A request that has offers now stays open for your choice until its pickup window ends. No new offer comes in, you are told once, and the request shows « Offres closes · à choisir ».
- **Same-day requests:** a request for today at a set hour still takes offers for 30 minutes, but you now have until the pickup to accept one of them.
- **Photos without a position:** a pickup or delivery photo used to be refused when the phone gave no position, which left a driver unable to mark a job delivered. If your position cannot be read you can now try again or send the photo without it. It is marked « Position indisponible », flagged to the team, and shown as « Sans position » to the client.
- **Decided, not built:** the home page will not promise fast payouts or compare fees with other services; an offer is never accepted automatically; a private driver is still approved by hand.

## [2.116.0] - 2026-12-10 · feat

Six changes asked for by testers: messages you can reuse, a way to rate the app, a message icon beside the bell, and a job board that can show only what lies on your trips.

- **Saved messages:** a new button beside the message box opens your own list of messages. Tap one and it is placed in the box for you to change and send; nothing is sent for you. You can add messages, save the one you are writing, edit and delete them. A few ready-made ones are there to start with.
- **Rate the app:** in « Envoyer un retour » and on the Help page you can now give the app one to five stars, with or without a comment. Your rating goes to the team only and is not published.
- **A message icon beside the bell:** on a computer or a tablet, an envelope shows how many messages you have not read, and its menu opens your messages on the filter you pick. The bell now counts notifications only.
- **Drivers, « Sur mes trajets »:** a new button on the job board shows only the jobs that lie along a trip you declared, in the right direction. Your dashboard shows that number too. If you have not declared a trip yet, the board tells you where to do it.
- **Carriers, the client's note where you look:** the access conditions and the contact on site that the client wrote now appear on the delivery page you open from your runs, with the phone number ready to call.
- **Say your request aloud:** « Ou dictez votre demande » under the search card on the home page takes you to the request form with the assistant open. It fills the form for you; you still check it and press « Publier » yourself.

## [2.115.0] - 2026-12-10 · ux

Fourteen small points from testers' feedback, built in one go: clearer labels, a field in a better place, and a few rules that protect you from a mistake.

- **Duplicate any request:** « Republier » is now « Dupliquer », and it is offered on a request that is live, taken or under way, not only on one that has ended. You get a copy as a draft to check before publishing; the original does not change.
- **« Publication programmée »:** a request waiting for its publication date no longer reads « Planifiée », which was easy to confuse with a request that has been awarded.
- **How it works, before you start:** the short explanation of what happens after « Publier » now sits at the top of the first step, folded under one line, instead of at the very end.
- **Access height asked with the addresses:** the lowest clearance on the way in is now the last question of the « Où » step, and a move is asked it too.
- **Fragile items:** the hint now says to explain the care needed in « Détails ».
- **A question before withdrawing an offer:** in a conversation, « Retirer et proposer un autre prix » now tells you the offer and any counter-price will be removed, and waits for your yes.
- **Payment methods in a set order:** when you pay for an offer, the card comes first, then PayPal, Link and the phone wallets.
- **No rating where there is nobody to rate:** a carrier is no longer offered « Noter le client » on a job that came from Expedion, whose client has no account here.
- **Drivers, on the dashboard:** the figure for offers awaiting a decision is titled « Missions – offres en attente ».
- **« Mon espace »:** when you are signed in, the button at the top of the home page says where it takes you.
- **Home page:** the line under the slogan is smaller and wraps evenly on a phone, and the page now says plainly that every carrier is checked by hand before a first offer.
- **For admins:** giving someone the driver or carrier role now asks for their address when they have no driver file yet, instead of creating one with an empty address.

## [2.114.4] - 2026-12-10 · infra

Nothing you can see changes yet. The assistant that fills in a request from one sentence was made ready to run on another service, so it can come back without waiting on the one that ran out of credit.

- **The request assistant has a second engine:** reading a typed sentence and dictation can now run on a free service. They come back as soon as the team switches it on; nothing changes in how you use them.
- **The open questions from testers were decided:** the feedback list now records what was chosen for each point that was waiting on a decision, so building can start.

## [2.114.3] - 2026-12-10 · infra

Nothing you can see changes. Two new requests from testers were added to the list that tracks their feedback.

- **A review of the app:** you can already send us a bug, an idea or a comment from the top of the screen and from Help, but you cannot rate the app. The feedback list now asks the client whether a rating should stay with the team or appear on the site.
- **Saved messages:** you still have to type the same first message again in every conversation. The feedback list now carries a proposal: save your own messages and drop one into a conversation in one tap, then change it before you send.

## [2.114.2] - 2026-12-07 · infra

Nothing you can see changes. The list that tracks testers' feedback was updated after a check of the request assistant on the live site.

- **The feedback list says why dictation failed:** the problem a tester reported with the dictation assistant came from the outside service it relies on, not from the app, and the list now names what fixes it.

## [2.114.1] - 2026-12-07 · fix

The link to a carrier's reviews is easier to spot on a phone.

- **« see reviews » on an offer now looks like a link.** It was grey like the lines around it, and a phone shows nothing under your finger before you tap, so nothing said it opened the carrier's reviews. It is now blue, easy to read in dark mode too, and easier to tap.

## [2.114.0] - 2026-12-07 · feat

Trips by town and by size, carriers' reviews one tap away, a reminder to rate after a delivery, and a dictation assistant that asks for your budget.

- **Drivers declare a trip from town to town.** The trip form no longer asks for a street: type a postcode and the town fills in, or type a town and the postcode fills in, and the map follows. The list of towns is no longer cut off by the map.
- **Drivers say how much space is left, as a size.** « Space available » offers the same sizes as the request form, from XS to XXL; the weight stays, optional. A trip only alerts you, and only shows you to clients, for jobs that fit.
- **Clients can read a carrier's reviews before choosing.** The rating on each offer opens the carrier's page, with their average, how many reviews they have and what clients wrote.
- **Both sides are reminded to rate after a delivery.** When a run for a request posted on Expeditop is delivered, the client's notification invites them to rate the driver and the driver's invites them to rate the client; the driver's run page has its own « Rate the client » button.
- **The dictation assistant goes one step faster and asks for your budget.** « Stop » now reads what you said straight away, dictation works in Firefox, and the assistant asks for your budget last. It only keeps an amount you said yourself, and you still check it before publishing.

## [2.113.0] - 2026-12-07 · feat

Answer a client's price without leaving the conversation, and see which of your requests have unread messages.

- **Drivers can answer the client's price right in the conversation.** When a client proposes another price, the offer card in your messages now shows it, with their note, and lets you accept it, keep your price or send another one.
- **The offer card shows where the price started.** When a price changed after the offer was sent, the card shows the new price and the first one under it.
- **Clients see that their price is waiting for the driver**, on the same card in the conversation.
- **Each request in « My requests » shows its unread messages.** A small badge counts the conversations with a message you have not read, and the detailed view has a link straight to them.

## [2.112.0] - 2026-12-07 · ux

Clearer words after a price negotiation, and a few smaller fixes for drivers.

- **When you take the client's price, your bid says so.** On the job page your offer now reads « You accepted the client's price » instead of « You offered », which made it look like the price was your own.
- **The client's note reaches you with their price.** When a client proposes another price with a message, the message is now in your notification, not only on the job page.
- **On « My trips », the title of a bid waiting for an answer opens the job**, as it already did for runs in progress and finished.
- **In Messages, an empty filter says so plainly** and its button takes you back to « All ».
- **Your past withdrawals line up as rows** on a tablet or a computer, as they already did on a phone.

## [2.111.4] - 2026-12-07 · infra

Nothing you can see changes. The list that tracks testers' feedback was brought up to date after the last release.

- **The feedback list now matches what is live:** it shows which points are already built, which can be built without waiting on anyone, and which wait on a decision, an answer or a check on a real phone.

## [2.111.3] - 2026-12-07 · fix

The December review sheet, first batch: nobody can write into a conversation they are not part of, a counter-price now reaches people by e-mail, notifications open what they announce, and the request form is easier to follow.

- **Only the people in a conversation can write in it.** Until now anyone signed in who held a conversation's link could post a message into it.
- **A counter-price reaches you by e-mail.** The driver is e-mailed when the client proposes another price, and the client when the driver answers. The client also receives an e-mail for each new offer on a request and for Expeditop's recommended offer.
- **A notification opens what it is about.** A counter-price, an acceptance, a cancelled or withdrawn run now take you to the right page instead of the list of notifications.
- **The home screen follows who you are.** A client sees « My requests » with the number of live requests, a driver sees « Assigned missions » (only the runs they carry), and a driver gets a red « Cancelled or withdrawn runs » count when a run was ended.
- **When a paid Expedion job closes with no driver, the team is told.** Administrators and operators receive a notice pointing to the Expedion page, and a job awarded at the last moment can no longer be closed over.
- **The price boxes say what the minimum is.** Under the counter-price fields, « Minimum €1.00 » appears, in red when the amount is below it.
- **An offer shows the driver's first name and pseudonym** (« Jean D. · @pseudo »), and the round avatar shows both initials.
- **The request form opens each step at the top.** After « Next » or « Back », the next step no longer starts halfway down the page.
- **Dates start where people expect.** Pickup starts today and runs for 15 days, delivery follows a day later, and the « past slots » notice no longer appears on a form nobody has touched.
- **Wording:** « Maximum access height for the vehicle », « Help with loading and/or unloading », « Add photos to help the carrier », « Sign up for free », and « All » / « Completed » in the conversations filter (French « Tous » / « Terminés »). The lorry picture that read as the carrier's truck is no longer offered.
- **Lists:** « Mes trajets » shows the runs in pickup order and no longer lists your own requests under « Completed », « My requests » no longer offers an « In progress » filter that was always empty, and the administrator's user list shows each person's phone above their e-mail.

## [2.111.2] - 2026-12-07 · fix

A driver can finish a run again, the job board and « My offers » can be read as cards or as a list, the job page shows its route on a map, and trips can start or end abroad.

- **A driver can start, photograph and deliver a run from the page « My trips » opens.** « My trips → In progress » and the « Open the run » button on the home page led to the tracking page the client sees, which had no buttons, so two paid runs could not be finished. The tracking page now carries the same controls as the driver's own page — confirm the pickup, confirm the delivery, up to six photos per step — for the run's own driver, and for nobody else. After a move, the run, « My trips » and the home page all update at once.
- **The job board reads as cards or as a list.** Cards come first, as asked; the list is one line per job (title, both towns, day, price) and fits seven or eight jobs on a phone. The choice is remembered. The search card is now darker, with a firm border, so it stands apart from the jobs in light and dark.
- **« My offers » has the same two views,** and on a phone each offer keeps only what you need: status, reference, price, title, both towns and the dates asked for. Your own slot comes back on a tablet or computer, and on an accepted offer. The status colours were changed to the shared ones, so a rejected or withdrawn offer is readable in dark mode. **« View the job »** now shows on any offer whose job can still be opened; « Find another job » only appears when the job is gone.
- **The job page shows its route.** On a computer the mission is on the left and a map on the right, with the two towns and the line between them; on a phone the map is a short strip above the details. A job with no map position has no map.
- **A trip can start or end in another country.** Each end of a trip has its own country; the map and the postal-code format follow it, and a trip abroad no longer refuses a code that is not five digits.
- **The driver's home page puts the three counters first.** A « driver approved » badge sits at the top right, and « Run in progress » comes last.
- **Two wordings are back, with a test so they stay:** the board is titled « Voir les demandes », and the size field of the request form is « Taille », with no « facultatif » and no « passez cette étape » line.

## [2.111.1] - 2026-12-07 · infra

Nothing you can see changes. Feedback about the app is now tracked in one place.

- **Every point testers have raised is tracked in one list:** the December review sheet, the messages of November and the feedback button in the app, each with its state and what is left to do, so none is lost between channels.

## [2.111.0] - 2026-12-04 · ux

On a phone, lists now run from one edge of the screen to the other, the request form is much shorter, cards stop doubling their margins, the bottom bar fits on one line, and the space kept for it matches the bar.

- **On a phone, lists are rows from one edge of the screen to the other.** Open jobs, « My offers », « My requests », deliveries, trips, the offers on a request, the carriers on your route, notifications, conversations, reviews, addresses, withdrawals and the staff queues read like a feed: a thin line between items instead of a card with a margin around it, and the text 12 pixels from the edge of the screen. The job you point at, the offer that was accepted or picked by Expeditop, your default address and the request you chose on the map are marked by a coloured bar on the left. The tiles view of « My requests », the dashboard and the forms keep their cards. Lists look as before on a tablet or a computer.
- **Three more boxes no longer zoom the page on an iPhone.** The conversation search, the country search of a phone number and the « Additional details » of a saved address had text too small for iOS, which zooms in when you tap a box like that.
- **Nothing runs off the side of a phone screen any more.** The third tab of the reviews (« As a carrier »), on your profile and on a public profile, sat past the edge of the screen where nobody could tap it; the three tabs now wrap. On a small phone, « Mark all as read » and the download button of your transaction history no longer run past the edge either.
- **The request form is shorter on a phone.** The assistant that fills in the form from one sentence is a single line until you tap it. Weight and size are small buttons, three to a row, with the example of the one you chose underneath. Dates, days of the week and times of day take fewer rows, and the kind of place and the floor share one. The first step of a request for items is about 40 % shorter, every other step about a fifth. Nothing was removed. On a tablet or a computer the form is as before, apart from the card spacing described below.
- **The map's search box no longer zooms the page on an iPhone.** Its text was too small for iOS, which zooms in when you tap a box like that.
- **Cards keep the same 12-pixel margin on a phone.** Your profile, the driver's list of deliveries, the offers on a request, support conversations and a few other cards counted their margin twice.
- **On a tablet or a computer, cards look as they did before 2.108.0.** A side effect of that release added space inside some cards from tablet width up — the delivery page, the job page, the settings, the feedback and support lists, the Expedion client tables. It is gone.
- **The bottom bar fits on one line.** « My requests » is « Requests » on the bar (« Mes demandes » is « Demandes ») so that no label wraps, and the bar is 58 pixels tall on a phone instead of 69; a screen reader still reads the full name. The admin bar does the same: « Bridge », « Clients » and « Support » (« Passerelle », « Attribution », « Clients » and « Support » in French) instead of two-line labels, 58 pixels instead of 66 on a phone and 62 instead of 70 on a tablet. On a tablet the bar shows the same short word. The cross that removes a notification was invisible on a phone, which has no hover: it is now always shown, in grey, with a 32-pixel target, and the blue dot of an unread notification sits at the left edge of the row so it no longer covers it (on a tablet it follows the pointer: always shown if you touch, on hover if you use a mouse). Folding the box that fills the form from a sentence while the microphone is recording now stops the recording instead of leaving it running behind a hidden button.
- **The last item of a list always stops just above the bottom bar.** The space kept for the bar now follows the bar's real height at every width where the bar shows, up to 1,023 pixels, so it also changes on a tablet: on a phone it is 78 pixels instead of 88 and on a tablet 82 (6 less than before), the same for every bar, the admin one included. The yellow banner shown while you are logged in as another user stands on the same space.

## [2.110.0] - 2026-12-03 · ux

Your trips, the job page and the request form are shorter on a phone.

- **Your trips take less room.** A trip is one line for its route, the vehicle and the weight sit on a smaller line, and « Edit » and « Delete » are icons. The card is about a third shorter.
- **The job page is tighter.** The sections follow each other with less space, and the line under each section title is gone on a phone.
- **The request form is tighter.** The four steps at the top are smaller and the fields are closer together. Nothing changes on a tablet or a computer.
- **Cards for your runs, offers and delivered requests lose the extra space above and below the text.**

## [2.109.0] - 2026-12-03 · ux

The open jobs, your requests, your deliveries and your trips now take the same compact room on a phone as « My offers ».

- **Open jobs fit more on the screen.** The photo is smaller, the title and the figures are one size down, and the « Make an offer » button sits closer to the card. The nearest big city under each town is shown on a tablet or a computer only.
- **« My requests » is shorter.** Pickup and delivery dates now sit side by side, the buttons are closer to the text, and the cards are about a quarter shorter.
- **The search card on the open jobs page is tighter.** Its labels are smaller and « Search » and « Clear » share one line.
- **Deliveries, trips, the dashboard, the job page and the profile follow the same sizes.** Titles, prices and subtitles are a step smaller on a phone, and nothing changes on a tablet or a computer.

## [2.108.0] - 2026-12-03 · ux

The app now reads at the size of Instagram on a phone: smaller text, tighter spacing, more on each screen.

- **Text is smaller and closer to what you see in Instagram.** Titles, descriptions and dates are one size down on a phone; the text you type in a form stays the same size, so the page does not zoom when you tap a field.
- **Cards take less room on a phone.** The padding and the gaps between lines are about half what they were, so you see two or three jobs, offers or requests where you used to see one.
- **« My offers » is rewritten as short blocks.** The status, the reference and the price share the first line; the job, its route and its dates follow, then your slot and a small button. One offer is about half as tall.
- **Page titles are smaller on a phone**, on every driver, requester and admin screen. Nothing changes on a tablet or a computer.
- **The bottom bar is slimmer**, with 11-pixel labels, so it covers less of the page.

## [2.107.0] - 2026-12-02 · ux

« Become a carrier » now stands on its own in the top bar.

- **A highlighted « Become a carrier » button** sits beside the three menus on every page of the site, instead of inside the « Carry » menu, so it is visible without opening anything.
- **On a phone, it is the first line of the « Carry » list** in the menu, as before.

## [2.106.0] - 2026-12-02 · fix

Search engines now see the help page, the changelog and the auction-house page as pages of their own.

- **The help page has its own name in search results.** It carried the home page's title, so a search engine could take it for a copy of the home page; it is now « Aide et questions fréquentes », with its own description.
- **The help page's five questions can be quoted by search engines and AI assistants**, word for word as the page prints them.
- **The auction-house page and the help page are now listed for search engines**, alongside the other public pages; the changelog names its own address too.

## [2.105.0] - 2026-12-02 · ux

The site's menus now lead to everything, including the blog, and the top bar is no longer a row of loose links.

- **Three menus in the top bar:** « Send », « Carry » and « Resources » open a short list each, so the blog and guides, route pages, help and the changelog are one click away on every page of the site, signed in or not.
- **The phone menu carries the same three lists**, with the same links, under the page's own sections.
- **The footer has a « Resources » column** with the blog and guides, route pages, help and the changelog, and a short guide for people who want to become carriers; contact and the legal pages share the last column.

## [2.104.0] - 2026-12-02 · feat

EXPEDITOP now has guides that answer the questions people ask before they need a carrier.

- **Ten guides** at « Guides »: moving a piece of furniture, protecting a fragile object, measuring and weighing, comparing carriers' offers, moving a piano, what to do when an object arrives damaged, sending an object abroad, collecting an auction lot, a small move, and becoming an occasional carrier. Each one ends with its own questions and answers and a button to post your request.
- **A guide is easy to share and to follow:** every guide has its own preview image when shared, and the site offers an RSS feed so new guides reach people who subscribe.
- **Search engines and AI assistants can read the guides in full**, with each guide dated by its own last update; a plain-text version of all guides is available for assistants.
- **Route pages point to the guides** that prepare a request, and the footer links to them.

## [2.103.0] - 2026-12-02 · feat

The site now has a page for every route people really ask for, and a request can be shared as soon as it is posted.

- **Route pages: « Transport Lyon → Nantes ».** When several clients have asked for the same route, EXPEDITOP now has a public page for it, with the number of requests over the last 12 months, the usual budget once there are enough requests to say, how many verified carriers declared that route, and a button that starts your own request already filled in. These pages are what people searching for « transport Lyon Nantes » can land on. No street, name or exact position is ever shown.
- **A hub of all routes** at « Trajets », grouped by departure town, linked from the footer and listed in the sitemap that search engines read.
- **Share your request right after posting it.** The confirmation page has a « Share the request » button: your phone's share sheet where there is one, WhatsApp otherwise. The message names only what you typed (title and the two towns); the link opens the request, and whoever opens it still has to sign in.

## [2.102.0] - 2026-12-02 · feat

Google can show the site's icon, the site is easier to find and to share, and on a phone the pages use the whole screen.

- **The site's icon is fixed for search results.** The old icon file was 416 KB and nothing told Google which one to use; it is now a light file in the sizes Google asks for. Google refreshes icons on its own schedule, so it can take days to weeks to appear.
- **A link to EXPEDITOP shows a proper preview** when shared on WhatsApp, LinkedIn, iMessage or X: the name, a one-line description and an image.
- **Search engines and AI assistants can tell what EXPEDITOP is.** The home page now carries a clear definition, the questions of the FAQ in a form search engines can show as answers, a sitemap, and a plain-text presentation for AI assistants.
- **Account screens stay out of search results**, and so does the test site.
- **On a phone the pages sit 8 px from the screen edge instead of about 32 px**, on every screen of the app, so lists and cards get the width they need. Page titles keep a little more room.
- **The top bar lines up with the page:** its logo and buttons start where the cards start.
- **The top bar and the tab bar hide when you scroll down and come back when you scroll up** (phones and tablets), so a long page has the whole screen to read. They stay when a page is too short to scroll, and a keyboard user reaching for them brings them back.
- **A counter-price shows as soon as you return to the tab**, even if the page was loaded a minute ago, and « My offers » no longer leaves a blank gap under an offer with no counter-price.

## [2.101.0] - 2026-12-02 · fix

The client's feedback of 1 December: a driver can answer a counter-price where they land, a same-day job can be accepted, and « My offers » is readable on a phone.

- **A driver can answer a counter-price from « My offers » and from the job page.** The three answers (accept the client's price, keep yours, or send another) were only on the Trips screen, while the notification and the menu sent the driver elsewhere — so the client's 1.10 € looked unanswerable.
- **A time slot that is already under way can be accepted.** A driver offering « this afternoon » at 13:00 could never be accepted; now a slot can be booked until it ends, from the moment of acceptance. A same-day job works after the morning.
- **« My offers » reads properly on a phone.** The title and route no longer wrap one syllable per line: the buttons drop below the text on a narrow screen.
- **A chat offer card shows the bid's current price.** After a counter-price was accepted or a driver revised the price, the card kept the first figure while the payment used the new one.
- **Withdrawing a bid anywhere closes its card in the chat.** A card left « pending » for a withdrawn bid stopped the next bid from appearing in Messages.
- **« Offer another price » sits beside « Accept » and « Decline »** on a price card in the chat, instead of on a row of its own after a refusal.
- **Offers and job pages refresh when you come back to the tab**, so a counter-price sent from the other side shows up without reloading.
- **The photos of a request show on its page and open full size.** They were stored and never displayed; a tap now zooms, with previous and next for several.
- **The contact phone at pickup and at delivery is optional.** Leave it blank and nothing is stored; a number you do type is still checked.
- **Driver application: address, city and postal code are marked required**, and a field of spaces alone is refused.
- **The admin payments list shows the request each payment is for**, with its number, title and route, linked to the page.
- **Home page wording:** the form now reads « Ville de destination », « Date de retrait » and « Objets à transporter », and the badge ends « France et Étranger ».
- **Header:** « Become a carrier » joins the links in the top bar (signed in or not) and leads to the application page, and the sign-in button and menu now sit to the left of the language and theme switches.

## [2.100.0] - 2026-12-02 · ux

The bottom of the website now says who builds the platform.

- **A credit line in the footer: « Platform built and maintained by PRIONATION ».** It sits beside the copyright on every public page and opens PRIONATION's website in a new tab, in French or English to match the language you are reading.

## [2.99.4] - 2026-12-01 · fix

The home page headline changes again, to the client's new words.

- **Home page headline: « Fast, secure transport at the best price ».** In French it reads « Le transport rapide et sécurisé au meilleur prix ».

## [2.99.3] - 2026-11-26 · fix

Paying to accept an offer behaves better when a card is refused and when you come back from PayPal.

- **A refused card tells you what to do next.** The payment window already said the card was declined; it now adds « Try another card or another payment method », and the form stays open so you can.
- **Coming back from PayPal finishes the booking once.** The window could ask the server to confirm the same payment twice within a split second. Nothing was ever charged twice, but it now asks once.
- **Failed attempts no longer pile up in the payment records.** Each declined try used to leave an unused payment attempt behind, which support could read as a failed payment. They are cleared when you try again.
- **A driver finishing Stripe onboarding can no longer be sent to a developer address.** If the site's address setting were ever missing, they would have landed on a page that does not exist; they now land on the Expeditop site.

## [2.99.2] - 2026-11-25 · fix

The home page headline says exactly what the client wrote.

- **Home page headline: « Ajouter partagé après transport ».** The title now
  carries the client's words, word for word, in French and in English.

## [2.99.1] - 2026-11-25 · fix

The home page headline now says what the client asked for.

- **Home page headline: « Trouvez un transport partagé pour vos objets ».** The
  word « partagé » now follows « transport », as in the banner above it, instead
  of « transporteur ».

## [2.99.0] - 2026-11-25 · ux

The site opens in your language straight away, the logo takes you to the website, and a handful of fixes from today's feedback.

- **The site now opens in your language from the first moment.** A phone or
  computer set to English shows English straight away instead of French for a
  second and then a switch; anything else opens in French. The language button
  still wins, and your choice is remembered.
- **Open the website from the app.** The logo at the top of the menu — and the
  one at the top of the screen on a phone — now takes you to the public
  website, whichever space you are in. « Ouvrir l'app » on the site brings you
  back, and Home stays in the menu.
- **« Mes trajets »: the address no longer changes by itself.** Searching a
  departure or arrival place filled the fields under the map with another
  address, and a second search left the first one's text in place. The place you
  pick is now the one written; a town leaves the street empty for you to add,
  and what you typed yourself is never overwritten.
- **« Mes offres » has its own icon.** The auction gavel is replaced by a price
  icon in the menu, the bottom bar, the dashboard and on the job cards, since an
  offer here is a price for a transport, not a bid in an auction.
- **Home page: « shared », the banner, and one word less.** The headline now
  asks you to find a « transporteur partagé ». The line at the top of the page
  now reads « Transport partagé d'objets, meubles et déménagements · France et
  étranger », sits in the middle, higher up, in a larger type. The word
  « vérifiés » no longer follows « transporteurs » anywhere on the site, in page
  titles or in the welcome e-mail.

## [2.98.0] - 2026-11-25 · ux

A full read of every word in both languages, a calmer look across the site and the app, and a new section that shows the app from the inside.

- **The wording was reviewed line by line, in French and in English.** More than
  550 labels and sentences were corrected: mistranslations, auction words left
  over from an older product (« enchérir », "Buy now"), plurals that read
  « 1 offres » or "1 days ago", and places where the two languages did not say
  the same thing. One thing now keeps one name from screen to screen.
- **Notifications are in French throughout.** « New offer received »,
  « Delivery in transit », withdrawal notices and a dozen others were written in
  English whatever your language; they now read like the emails you already get.
- **Dates follow the language you chose**, not your browser's, on deliveries,
  messages, documents and incidents. An error now shows a sentence telling you
  what to do, never a code.
- **The sign-in, sign-up and password screens were redrawn**: one plain layout
  with the form on the page and a photograph beside it, the same on all six.
- **The site's header keeps two doors**, « Log in » and « Sign up ». « Become a
  carrier » is now among the header's links and in the menu.
- **A new section on the home page, « Inside the app »**, follows one transport
  through eight steps — the request, the offers, the choice, the messages, the
  photos, the tracking, the receipt and earnings, and our team's checks — on real
  screens of the app, on a computer and on a phone. The names in them are fictional.
- **One set of status colours everywhere.** « En attente », « En cours de
  livraison », « Livrée », « Annulée » and every other status now wear the same
  colour on every screen, readable in light and dark.
- **Tidier pages**: the empty band under card titles on a request and on a
  delivery is gone, notifications are plain cards, and every page of the site has
  its own title in the browser tab — including a page for an address that does
  not exist.

## [2.97.0] - 2026-11-25 · ux

A new home page: the same search card, a calmer and richer page around it.

- **A moving road behind the search.** The top of the home page now plays a short
  silent video of a motorway under our blue, with the same four-field search card
  and the same « Get offers » button. On a slow connection, with reduced
  motion or data saving on, a still picture shows instead.
- **A floating menu bar.** It sits over the top of the page and turns solid as
  you scroll. The three-line button opens a full-screen menu with every section,
  the request form, help, contact, sign-in and the language and colour choices.
- **Smoother scrolling** on the home page with a mouse or trackpad, and sections
  that ease into view as you reach them. Nothing moves if your device asks for
  reduced motion.
- **What we move**, in four tabs — parcels and objects, furniture and
  appliances, home moves, France and abroad — each with a button to start.
- **How it works in three steps**, **our four commitments**, a section for
  carriers, and **answers to the common questions**, all on the home page.
- **A new footer** with the links grouped by what you came to do.

## [2.96.1] - 2026-11-24 · infra

Nothing you can see on the live site changes. The test site now behaves like
the real one for payments and scheduled tasks, without touching real money.

- **Test payments on the test site are confirmed back to it**, the way real
  payments are on the live site. They run in Stripe's test mode, so no card is
  ever charged.
- **The test site's scheduled tasks can be run on demand** — closing expired
  requests, publishing scheduled ones, document checks — while the site itself
  stays open to the team only.

## [2.96.0] - 2026-11-24 · feat

The last open points of 19 November: a code to confirm your address, colours you choose, a menu that answers at once, and a new home page.

- **A code to confirm your address.** The confirmation e-mail now carries a
  6-digit code above the button. Type it on the « Vérifiez votre email » page —
  handy when the mail opens on your phone and you signed up on your computer.
  The link still works too.
- **E-mails come from no-reply@expeditop.fr**, the site's own address.
- **Safer accounts.** If someone signed up with your address but never
  confirmed it, signing in with Google now removes the password they set.
  Resetting your password also confirms your address and signs out your other
  devices.
- **Google sign-in problems are explained in French** on the sign-in page,
  including a suspended account, instead of an English error page.
- **The colours change only when you choose.** The site stays light unless you
  pick Dark in the app — your phone's or browser's dark mode no longer changes
  it, and browsers that darken pages on their own leave it alone.
- **The menu answers at once.** The menu and the bottom bar appear with the
  page and work on the first tap, even while the page is still loading.
- **A new home page.** Say where from, where to, when and what — « Obtenir des
  offres » opens the request form already filled in. The page also shows recent
  requests, how it works in three steps, and what changes for you whether you
  send or carry goods.

## [2.95.1] - 2026-11-24 · infra

Nothing you can see on the live site changes. Every change is now tried on the
test site first, and reaches you only after it passes there.

- **The test site, dev.expeditop.fr, is open to the team.** It runs on its own
  database — a copy of the real one with every name, e-mail, phone number,
  address and document removed — with its own file storage and Stripe in test
  mode, so nothing done there can reach a real driver, request or payment.
- **A change reaches the live site only after it has run on the test site and
  passed every automatic check.** If a check fails, the live site keeps running
  the previous version.
- **Database updates happen on their own when a change goes live**, and only
  once those checks have passed. An update that would delete or rename stored
  information is refused unless it is explicitly marked as intended.

## [2.95.0] - 2026-11-22 · fix

What the page-by-page inventory turned up, fixed.

- **Operators, support and finance can open the back office.** Until now only
  an administrator could; the others were offered « Admin » and sent back to
  the home page. Each now lands on, and sees only, the pages their role allows.
  Support can open and answer a support conversation.
- **A signed-out visitor on « Demander un transport »** is sent to sign in and
  returns to the form afterwards, instead of filling five steps and failing at
  the end. On a request's page, a visitor who is not signed in is offered a
  « Connectez-vous pour faire une offre » button.
- **Notifications** read in your language, name every kind of notification, and
  open the right page.
- **The help pages tell the truth.** The invented phone numbers are gone, and
  the answers describe what the platform really does: a request, offers, your
  choice, payment at acceptance, photos at pickup and delivery.
- **Reviews** are sorted « En tant que demandeur » and « En tant que
  transporteur »; the « Utile » and « Signaler » buttons, which did nothing,
  are gone.
- **« Confirmer la livraison »** replaces « Marquer livrée sans photo »: a
  delivery always needs its photo, and the button now says so.
- **Deleting a conversation** has a button on a computer, not only a swipe.
- **« Compte & Sécurité » notifications** show as always on, with the reason,
  instead of a switch that did nothing.
- **A paid quote delivering abroad** can be published even when the country has
  no 4-to-6-digit postal code (for example « SW1A 1AA »).
- **Signing in takes you back** to the page you were trying to open, such as
  the request form or a request you wanted to bid on, instead of the home page.
- **« Supprimer mon compte »** now says what happens: it opens a message to the
  team, who delete the account after a check. The confirmation button used to
  close and delete nothing.
- The header and footer no longer link to sections that do not exist.

## [2.94.0] - 2026-11-22 · feat

The client's feedback of 19 November, the points that were still open.

- **Becoming a driver starts with one choice.** The application opens with two
  options: « Particulier — chauffeur interne Expeditop » (a short form, no
  company and no documents) or « Professionnel — transporteur ». An in-house
  driver is still validated by a person at Expeditop, and is told so.
- **Drivers are congratulated when their file is approved**, by e-mail and in
  the app, in French, with a button to where their work is.
- **Professionals from abroad can register.** A company number that is not a
  SIRET, a foreign phone number, postal code, VAT number and number plate are
  all accepted.
- **Operators: the type of driver comes first.** The alert e-mail for a new
  file names « Particulier (interne) » or « Professionnel » in its subject and
  opens the file directly; the drivers page uses the same two words.
- **Every country in the world** can be chosen for a pickup or a delivery, in a
  list you can search. Outside the fourteen usual countries the postal code is
  optional.
- **One search on the missions board**: departure town, destination, date and
  « Titre de l'annonce », with a « Rechercher » button. A departure alone
  searches around it; with a destination it searches along your route.
- **Messages show the pseudo.** Someone who chose a pseudo appears under it in
  the list of conversations; the sign-up page now says so. You can search a
  conversation by pseudo.
- **Larger text on phones and tablets.** Everything is a little bigger below a
  laptop-sized window.
- **A sheet of every page and action**, by role, each with a reference you can
  quote when asking for a change.

## [2.93.0] - 2026-11-21 · ux

The release history now reads in French, and in full.

- **The release history is in French.** When the site is in French, « Ce qui a
  changé » shows every release in French, from the first to the latest; in
  English, it stays in English. From now on each new release is written in both
  languages before it goes out.
- **Each item is shown in full.** The page used to stop every item at the end of
  its first line, cutting sentences short. They now read to the end, and each
  release opens with its one-line summary.

## [2.92.0] - 2026-11-21 · feat

More of the client's feedback of 19 November.

- **A side bar on laptops.** From a 1024 px-wide window the menu is a narrow
  column of icons on the left, with a three-line button at the top to open it
  fully; your choice is remembered. Phones and tablets keep the bottom bar.
- **The bottom bar answers at once.** The button you tap lights up immediately
  and a second tap on it does nothing, instead of seeming to ignore you. Pages
  show a loading screen while they open. Notifications now appear at the top on
  phones, so they no longer hide the bar.
- **Messages by state of the request.** Filter your conversations by
  « En attente de transporteur », « En cours », « Terminées » or « Sans
  annonce », each with its count. The conversation list shows initials in the
  round picture and uses less room per row.
- **The first screen of the site.** On a phone, the header offers
  « Connexion / Inscription » where there was only « Devenir transporteur »; on
  a larger screen, « Inscription » sits beside « Connexion ».
- **Sign-in problems explained in French.** A wrong password, an e-mail
  already registered, a suspended account, too many attempts or a lost
  connection each tell you what to do next, instead of an English message.
  Being sent to « Vérifiez votre email » now already knows your address.
- **A request for « a precise day, any time »** takes offers until the end of
  that day's collection window, not before the day starts.
- The bottom bar of the admin panel has the same larger labels as the others.

## [2.91.1] - 2026-11-21 · infra

Nothing you can see on the live site changes. This prepares a separate test
site, `dev.expeditop.fr`, where the team can try changes and debug without any
risk to real drivers, requests or payments.

- The test site has its own database, its own file storage, its own login
  secrets and Stripe in test mode, and cannot read or write the real ones.
- Every page on the test site carries a small « Dev » tab and asks search
  engines not to list it.
- Refreshing the test data copies the real data with every name, e-mail, phone
  number, address and document removed.

## [2.91.0] - 2026-11-20 · feat

The client's feedback of 19 November, the points that needed nobody's answer.

- **Signing in.** « Pas encore de compte ? S'inscrire » is now at the top of
  the sign-in page, under the title, with no scrolling. The sign-up page says
  what an account is for: ask for a transport right away, and apply to drive
  from inside the app.
- **The confirmation e-mail can be sent again.** The « Vérifiez votre email »
  page has a « Renvoyer l'email » button and says so plainly when a send
  fails. Signing in with an address that is not confirmed yet takes you to
  that page and sends a new link, instead of an error in English. The e-mail
  is in French.
- **A welcome e-mail** arrives once your address is confirmed.
- **The assistant reads your dates.** « Enlèvement le 20, livraison le 22 »
  now fills the dates of your request. If a reading fails, your sentence is
  kept and you can try again; it no longer waits forever.
- **Your weight stays your weight.** Choosing a suggested title no longer
  replaces the weight or the size you had already chosen — a request posted
  as « 5 – 30 kg » could read 100 kg.
- **« N'importe quand » on a precise date**, for pickup and for delivery: that
  day, at any time.
- The pickup and delivery address labels are larger and bolder.
- **Drivers: towns outside France.** The search on the missions board and in
  the planner finds Brussels, Geneva, Turin and every country we serve.
- **Drivers: « Mes offres » says which job.** Each offer shows the title, the
  reference, the towns and the requested dates.
- **Messages name the request.** Each conversation shows the towns and the
  dates, and inside a conversation the request stays at the top of the screen
  while you scroll.
- **After a refused offer, a next step.** The person who refused can propose
  another price; the transporter is told, and can withdraw and send a new
  price in one tap.
- **Your requests in the bottom bar** on a phone, in place of « Devenir
  chauffeur », which is now under the access badge at the top and on your
  profile. The bar's labels are larger and no longer cut.
- On a request's page the title is no longer cut, and shows the towns and the
  pickup date.
- **Older iPhones.** The selected button of the bottom bar showed as a black
  block with no label, and coloured badges could be unreadable. Both are
  corrected for those phones; we could not test on one, so tell us what you
  see.
- **Operators: « Message » works.** From a user's profile in the admin panel
  the button now opens the conversation; it used to bring you back to the
  panel.
- **Operators: « Demandes et messages ».** From the users list, see the
  requests a person posted, the offers they made and their conversations, to
  read only.

## [2.90.2] - 2026-11-20 · ux

- **The platform is now called EXPEDITOP.** The name changes everywhere you read
  it: the page title, the logo and the install prompt, every screen in French and
  English, the legal notice, the terms and the privacy notice, the PDF receipts
  and the text of every e-mail. The address `www.expeditop.fr` and the name now
  match.
- **E-mails come from « Expeditop ».** Messages are sent from
  `no-reply@expeditop.fr`, so the sender you see is the same name and domain as
  the site.
- Your account, your jobs, your offers and your preferences are untouched: only
  the name moved.

## [2.90.1] - 2026-11-20 · infra

- **EXPEDITOO now lives at www.expeditop.fr.** The address is ours: links in
  e-mails and notifications (receipts, shipment updates, offers, payouts, the
  welcome message, the confirmation link sent to a client) open there, and
  expeditop.fr takes you to the same place. Signing in works from the new
  address, so you will be asked to sign in once more.
- **Contact addresses follow the domain.** Support, drivers, carriers, privacy
  and billing now read `…@expeditop.fr` on the help pages, the contact page, the
  legal notice, the terms and the privacy notice, in French and English.
- **A link can no longer point at someone else's site.** When the app's address
  was not configured, e-mail links fell back to a domain that was never ours;
  they now fall back to expeditop.fr.

## [2.90.0] - 2026-11-17 · ux

- **The driver help page is in French.** « Assistance chauffeur » — the operations
  team, the emergency line card, and four answers: how you are paid, what to do
  when the recipient is not home, how to take a new job (and that in-house drivers
  are assigned runs rather than bidding), and how to update your vehicle. It now
  names the real menu entries (« Missions », « Mes gains », « Mon dossier »).
- **Signing up and password reset speak your language.** The email-verification
  page (waiting, verifying, verified, failed), the « Check your email » screen
  after a reset request and its validation messages are translated. The
  verified screen no longer promises « Go to Dashboard »: it takes you on to your
  account, and says so.
- **A crash screen you can read.** If the whole page breaks, the message and the
  « Réessayer » button now follow your browser's language.
- **A driver's file shows the runs in progress**, and removing a driver warns you
  before you press, instead of refusing afterwards.
- **An in-house driver can no longer put a price on the table from a conversation.**
  The quote button no longer appears for them in a job's chat, and a request sent
  anyway is refused. They are given work, they do not bid.
- **Smaller things that were in English:** the notices when a refund is processed,
  a review is posted or settings are saved; the « could not open the chat » notice;
  the admin listings page now offers « Réessayer » when it fails to load; the
  admin menu bar and the shipment map's « coordinates missing » line.

## [2.89.0] - 2026-11-17 · ux

- **« Faire une offre » now sits on the same line as the card's badges.** On a
  tablet and a computer, the badges (« Immédiat », « Urgent »…) and the size (« L »)
  are together on the left and the button is on the right, instead of the button
  dropping under them. On a phone, or when the line is too tight, the button
  takes its own full-width line.
- **The floating menu no longer covers the last job.** On a tablet and a small
  laptop the bottom bar hid the last card and its « Faire une offre » button, and
  the map's credits. The list and the map now stop above it.
- **Five notices on the jobs board were showing as code** (« jobBoard.modeNotice »
  and « jobBoard.modeNoticeAction ») — the Driver-mode reminder, the
  « application pending » notice and its button, and the « View the job » button
  of the new-job alert. They read as sentences again, in French and in English.
- **Some of the app's own labels were still in English for French users.** The
  notifications bell (title, « Tout marquer comme lu », unread messages, « Voir
  toutes les notifications », the empty state), the theme switch (Clair / Sombre /
  Comme mon appareil), the verified badge and the empty result of an admin table
  are translated, and say what pressing them does.

## [2.88.0] - 2026-11-17 · ux

- **The drivers page now shows who needs you first.** It opens on « À examiner »
  (or « Actifs » when nothing is waiting), with tabs for Active, Away or
  suspended, Closed and Not submitted, and a count on each. You can also filter
  by driver type (in-house or outside) and by « Pas encore joints ».
- **Every driver file opens with the person, not the company.** The list leads
  with the driver's name, then their status and type, and shows the contact
  state and how many documents are validated (« 2/3 »). An active driver's file
  shows completed runs, rating and vehicles; an in-house driver's file no longer
  shows bank details they do not have.
- **No more cropped buttons in a driver's file.** The footer shows only what
  makes sense for the driver's state — Approve and Reject for a new application,
  End absence or Reactivate when it applies — and everything else is under
  « Plus d'actions ».
- **Each serious action now says what it does before you confirm it.** Suspending
  blocks new bids and runs, lets runs in progress carry on, and can be undone.
  Removing a driver (« Désinscrire ») withdraws their pending bids, keeps earned
  payouts payable, is refused while a run is in progress, and lets them apply
  again.
- **« Candidat joint » is now clearly a note.** It records that someone spoke to
  the applicant and never approves anything; it shows only while an application
  waits for a decision.
- **« Restore driver access » is gone from healthy drivers.** An approved driver
  whose account really lacks the driver role now gets a warning with
  « Réparer l'accès »; everyone else sees nothing. A refused or removed driver is
  approved again with « Approuver quand même » / « Réactiver le chauffeur ».

## [2.87.0] - 2026-11-17 · feat

- **There are now two kinds of driver, with two separate roles.** An **in-house
  driver** drives for Expeditoo itself: they are given the runs, they do not
  answer ads, and they never see a price. A **carrier** is an outside driver who
  passed the full application: they answer ads and are paid. Until now both
  roles came together; each person now gets only the one that fits them.
  Accounts approved before this keep what they have.
- **Becoming a driver: one tick for an in-house driver.** On the driver
  application, « Je suis chauffeur interne Expeditoo » replaces the company
  questions with just a phone number and an address — no company, no SIRET, no
  documents. An administrator still approves the file.
- **Add an in-house driver from the admin, registered or not.** The form no
  longer asks for a company, SIRET or legal form. You choose between someone who
  already has an account (turned into a driver, nothing sent) and someone who
  does not (an account is created and they get an email inviting them to choose
  their password).
- **« Gérer le rôle » can now add an in-house driver or a carrier.** The person
  immediately appears in the Drivers list with the right role. If they had a
  pending application, it is approved at the same time.
- **An administrator can finish a driver's file for them.** « Compléter le
  dossier », on any driver file, lets you fill in the contact details and
  company, switch the type while the file is not yet approved, and add a vehicle
  — so a pending application no longer has to wait on the person. Documents and
  bank details stay with them.
- On the job page, an in-house driver is told their runs are assigned to them
  instead of being invited to apply. In the « assign a driver » list, in-house
  drivers appear by name.

## [2.86.0] - 2026-11-16 · feat

- **You can now describe your request in a sentence and the form fills itself.**
  At the top of « Demander un transport », type or dictate what you need moved,
  from where and to where — « un canapé 3 places de Lyon à Bordeaux » — and you
  are shown what was understood: the item, its size, its weight, the pickup town
  and the delivery town. « Remplir le formulaire » puts it all in the form.
- **If something is missing, you are asked for it.** Say only « un canapé à
  prendre à Lyon » and the box asks which town it goes to; your answer is added
  to what you already said.
- **Nothing is posted for you.** The assistant only fills the form. You still
  check each step — dates, addresses, budget — and press « Publier » yourself.
  Size and weight are estimates you can correct, and the postal code is the town
  centre's until you give your own.
- **A town in a country we do not serve yet is said as such**, instead of being
  put in the form wrongly.
- The box appears for signed-in customers on a new request. Your text or
  dictation is read by an artificial intelligence service (OpenAI); the privacy
  page now says so.

## [2.85.0] - 2026-11-16 · ux

- **An admin now sees who has applied to be a driver, right in the Users list.**
  Until now, someone who had applied had a blank « Rôle » cell and nothing said
  they were waiting. They now carry an orange « Candidature chauffeur · à examiner »
  tag (or « Dossier chauffeur non envoyé » if they started and never sent it),
  and clicking it opens the applications. The « Dossiers » tab shows how many are
  waiting, and each file's status is now the third column, so it is no longer
  hidden off the edge of a tablet screen.
- **« Chauffeur » can no longer be handed out from the role list.** It used to
  create a driver with no file and no checks. Driver access now comes only from
  approving an application, and the role window says so and links there.
- **A driver can now find where to send a price.** Every request on the job board
  has a « Faire une offre » button that goes straight to the offer form, and on a
  tablet or phone a « Faire une offre » button stays on screen while the form is
  out of sight. The person who posted a request is told why they cannot offer on
  it, and an operator or admin without a driver account is told why there is no
  form, instead of an empty space.

## [2.84.1] - 2026-11-15 · fix

- **You now also get an email when a driver sends you a price quote from your
  request's page.** The email arrives like any other driver message. Before, a
  quote sent that way only rang the bell inside the app, so you heard nothing
  while the app was closed.

## [2.84.0] - 2026-11-14 · feat

- **You now get an email when a driver writes to you.** It names your request and
  links to the conversation. If a driver sends several messages in a row you get
  one email, not one per message. The email never repeats what the driver wrote.

## [2.83.2] - 2026-11-14 · fix

- **The pickup and delivery towns now show on the home screen's current delivery,
  and on your delivery and driver lists.** They used to show only the street, and
  nothing at all when no street had been given.
- **A request posted without a delivery street no longer says the address is
  "shared with verified carriers".** It says no exact address was given, and, on
  your own open request, that you can add it with « Modifier ».
- **A driver now sees the towns, floors and lift of a run** on the run's page, and
  the « Livraison à » line of the update email no longer starts with a stray comma.

## [2.81.0] - 2026-11-07 · ux

- **Admin menu: « Driver applications » is gone as a separate entry.** The same
  list was already a tab inside Drivers. Drivers now shows one badge for the
  applications waiting for review and the paperwork about to lapse together,
  and the old link (in emails and notifications) still lands on the right tab.
- **The admin menu is grouped** — Operations, People, Money, Quality, System —
  instead of one long list.
- **On a phone, an admin can finally open Awards, Withdrawals and Incidents.**
  The phone bar was missing them; it now shows exactly the pages the sidebar does.
- **Driver menu, grouped** into Work, Money and Account. « Mon dossier » only
  shows while the file is not approved (in review, refused, suspended or
  deregistered); once approved it lives in Profile as « Mon dossier chauffeur ».
- **Requester menu, grouped** around shipping: Request transport, My requests,
  Tracking. The job board is no longer offered to someone who cannot bid on it,
  but stays for applicants and drivers.
- A deregistered driver's status now reads « Désinscrit » instead of a blank.

## [2.83.1] - 2026-11-12 · fix

- **A quote sent from a job now shows in Messages.** The price, the pickup day
  and the vehicle appear as an offer card in the conversation with the person
  who posted the job, so the two can talk about it. Before, only a quote typed
  inside the chat made a card.
- **A quote that proposes several days says so.** The requester is sent to the
  job to choose a day, instead of accepting blindly from the message.
- **« En attente » says whose answer it is.** A sent quote now reads « En attente
  de la réponse du demandeur, qui choisit et valide l'offre ». It is the
  requester who decides, not an Expeditoo validation.
- **The « Offre envoyée » message pointed to the wrong place.** It now says the
  quote is in « Mes offres » and in the messages.

## [2.83.0] - 2026-11-11 · feat

- **A driver can declare a trip with towns and dates only.** The trip form no
  longer waits for a street address and a map pin: town, postcode and the days
  are enough, and the form says what is still missing instead of staying grey.
  The pin is found from the postcode and town.
- **Applicants hear which documents are missing.** On submitting a driver file,
  an applicant who lacks required documents gets an email (in French and
  English) and a notification naming them; a complete file gets none.
- **Exact hours on a request.** At pickup and at delivery a request can now
  also say « de 09:00 à 12:00 », beside morning, afternoon and evening. It shows
  on the job page and in the offer form. Without hours nothing changes.
- **« Contact confirmé » for driver applications.** An operator ticks it once
  they have reached the applicant; it shows who and when. It does not change the
  approval, which stays a manual decision.
- **A request with no photo can carry an illustration.** Four generic pictures
  (furniture, parcel, pallet, vehicle) are offered, never applied unless the
  requester ticks the box, and labelled « Illustration » wherever they appear.
- **A shorter, friendlier homepage.** One message and one button on a phone,
  three steps, two reasons to stay, one closing button. The « verified in 24
  hours » promise is gone.
- **The profile in five parts.** Identity, Contact, Addresses, Driver and
  Account; every existing link is still there. The Driver part appears only for
  drivers and applicants.
- **The offer calendar says why days are closed.** It now shows the dates the
  request runs from and to.

## [2.82.2] - 2026-11-07 · infra

- Nothing you can see changes yet. This adds the tools to finish the Airtable
  documents import: a check of where the files were stored, and a way to write
  them again to the right place. The slips' documents open once that has run.

## [2.82.1] - 2026-11-07 · fix

- **Slip documents open on the real site.** Imported slips pointed at an
  address that only exists on a developer's computer; they now always open from
  the live site.
- **Every row of Slips can show its documents.** « Voir les documents » opens a
  pop-up with every file of the quote — slip, invoices, powers of attorney and
  photos — instead of a row with nothing to click.
- **From a slip to its quote.** Each row carries the quote number (DEV-…), which
  opens that quote in the Expedion bridge.

## [2.82.0] - 2026-11-07 · feat

- **Every document of a quote in one place.** The admin quote detail now lists
  the client's bordereau and, once the Airtable import has run, the second
  bordereau, invoices, powers of attorney and photos that sat in Airtable.
  The Airtable import has been run: the older slips, invoices and powers of
  attorney are now beside the quotes they belong to.
- **A « Bordereaux » table in the admin.** One row per slip — number, client,
  e-mail, phone, billing address, sale date and description — with a search over
  all of it, a link to the document, and a CSV export of whatever the search
  matches. It replaces the spreadsheet kept in Airtable.

## [2.80.0] - 2026-11-07 · feat

- **« Envoyer l'offre » says why it is dark.** A driver with one suitable
  vehicle no longer has to open a menu to choose it, and the button now names
  what is still missing — vehicle, price or day — instead of just fading.
- **« Ajouter un jour » explains itself.** When every day a request can take is
  already chosen, the calendar says so rather than opening with nothing to tap.
- **Over-budget offers read simply.** « Au-dessus du budget du client. C'est
  autorisé. » — the wording that sent drivers hunting for a field to explain
  themselves is gone.
- **A request can state the lowest height on the way in** (a car park, an
  archway). It shows on the job page for the carriers.
- **The street line of an address is optional.** Town and postal code are
  enough to post; the pin is found from them.
- **Phone screens are quieter.** Language, theme, full screen, install and
  « Un avis, un souci ? » now sit behind one button in the top bar, and the
  bottom bar is a floating, frosted capsule. Profile is no longer a tab: it is
  your avatar at the top.
- **Install the app, and go full screen.** A button offers « Installer
  l'application » when the app is not yet installed, and « Plein écran » where
  the browser allows it.
- **A whiter, lighter look.** The light theme is pure white, the dark theme is
  less heavy, and a first visit opens in light.
- **Nicknames appear in the driver and tracking tables** for operators.
- **« Retour » on Historique des transactions and the driver dashboard.**
- **The home page announces new jobs.** « N nouvelles courses dans les
  dernières 24 h », with a button to the jobs.
- **Approved drivers can switch from the home page.** When you hold driver
  access but are browsing as a requester, the dashboard offers « Passer en
  mode Chauffeur » in one tap.
- **A lighter top bar on phones.** Only the logo, quick settings, the bell and
  your avatar stay; the access switch moved into quick settings, and the two
  shortcuts that the bottom bar already has are gone from the top.
- **The request form asks What, then When, then Where**, as the client asked.
- **Choose how to give an address.** At each end, two clear buttons: « Saisir
  une nouvelle adresse » or « Choisir une adresse enregistrée ».
- **An offer is checked before it is sent.** « Envoyer l'offre » shows the
  price, vehicle and days, and « Confirmer l'offre » sends it.
- **« Mes trajets » is one tap from the driver profile**, where trips are
  added, edited and deleted.

## [2.79.1] - 2026-11-07 · fix

- **An admin can now repair any driver account from the screen.** Reactivating a
  suspended driver also gives the driver access back, so « Approved, but driver
  access is off » can no longer be the end of the road. An application that was
  never submitted, was refused, or was closed by a deregistration can be
  approved directly, and an approved account that lost its driver access has a
  « Rétablir l'accès chauffeur » button.
- **A suspended driver can leave.** The « Me désinscrire » option used to be
  shown to approved drivers only, so a suspended one had no way out and no
  explanation. It now shows, with a line saying the account is suspended.

## [2.79.0] - 2026-11-07 · feat

- **A driver can now find the jobs.** Drivers who were on the « Utilisateur »
  access could not see the job board from the phone bar at all. The bar now
  keeps « Missions » for every approved driver, whichever access they are on.
- **The access (Chauffeur / Utilisateur / Admin) can be changed from a phone.**
  The switch used to exist only on a wide screen. It now sits beside the logo
  at every size.
- **A newly approved driver opens on Chauffeur access**, once. An admin who is
  also a driver opens on Chauffeur too, instead of the back office with no
  jobs. Choosing « Expédier » at sign-up no longer overrides a driver account.
- **Applicants whose file is in review can browse the jobs**, with a note that
  they can bid once approved. Drivers on User access get a one-tap
  « Passer en mode Chauffeur » on the board.
- **Every approved driver is alerted when a new job goes live**: the bell lights
  up and a notice appears on screen with a button that opens the job. Drivers
  whose declared trip fits the job get the same notice. The bell also refreshes
  by itself every minute if the live connection drops.

## [2.77.1] - 2026-11-04 · fix

- **The dashboard no longer says « This did not load » when the real answer is
  « you do not have driver access ».** An account whose application is
  approved but which no longer holds the driver role now just sees the
  « Approved, but driver access is off » notice, without a retry button that
  could never work.
- « My offers » explains that offers are for approved carriers and links to
  the application, instead of offering to try again.
- A refusal (not allowed, not signed in, not found) is no longer sent twice.

## [2.77.0] - 2026-11-02 · feat

- **More ways to pay than typing a card.** When you accept an offer, the
  payment window now also offers **Link**, Stripe's quick checkout, and
  **PayPal** as soon as it is switched on for Expeditoo — beside the card
  fields, Apple Pay and Google Pay. With PayPal you approve the payment on
  PayPal's site and come straight back to finish the booking; if you cancel
  there, the window says so and lets you choose again.
- « Enregistrer cette carte » now appears only when you pay by card, since only
  a card can be kept for next time.
- The « Ajouter une carte » page is now in French, offers Apple Pay and
  Google Pay, and lets you try again if it does not load.

## [2.76.0] - 2026-11-02 · feat

- **Request a moving quote.** On the first step of a request, « Vous
  déménagez ? Cliquez plutôt ici ! » switches the form to a move: photos, the
  size of your home in m² (or the exact volume in m³ if you know it), and
  anything the movers should know. Movers then send their offers as for any
  request. The job shows a « Déménagement » badge everywhere.
- **An address book for each end.** « Carnet d'adresses de retrait » and
  « Carnet d'adresses de livraison » now always appear on the request form,
  with your pickup addresses listed first on the pickup side and your
  delivery addresses first on the delivery side. An address you saved without
  placing it on the map now shows up too; before, it never came back. Your
  profile's address list is sorted the same way, with a button to add one to
  each.
- **Pickup and delivery countries.** Each end has a « Pays de retrait » /
  « Pays de livraison » field: France by default, or one of 13 neighbouring
  countries. The address search, the map and the postal code all follow the
  country you choose. Carriers see the country next to the town.
- **Floors are shown to the carrier.** Until now the floor and lift you gave
  were saved but never shown on the job, so a carrier only knew if you also
  wrote it in the notes. They now appear at each end (« 3ᵉ étage · sans
  ascenseur »), on the job page and on the driver's run. You can give a floor
  for a house, an office, a shop, an auction house or a storage unit, not
  only an apartment. The lift is now a plain Oui / Non, asked only from the
  first floor up.
- **« Ni protection ni emballage »** is a fifth packaging choice, ticked by
  default, and the job says so instead of leaving carriers guessing.
- **« Commissaire-priseur »** (« Auction house » in English) is a new type of
  place. Jobs coming from Expedion now say their pickup is an auction house.
- **A clearer price estimate.** The last step shows an « Estimation du prix »
  card you can apply with one tap. It now counts every item (ten boxes used to
  be priced as one), and works when an address was typed without a map point.
  Underneath, four steps explain what happens next. Moves have no automatic
  estimate yet: the movers make their offers.
- The address fields now say which end they are for: « Adresse de retrait »,
  « Adresse de livraison ».

## [2.75.0] - 2026-11-02 · ux

- **No screen leaves you stuck any more.** When something cannot be done, the
  app now says what to do instead, with a button for it.
- **Accepting an offer:** if the offer cannot be accepted, the window now
  offers the way on — choose another time slot, see the other offers, see the
  transporters who drive this route, or change the request — instead of
  « Fermer » alone. When you had already pressed Pay, it says your card was
  not charged.
- **Your requests:** a request that is online can now be **changed** (it
  becomes a draft while you edit it, then you publish it again) or
  **cancelled**, from its page or from « Mes demandes ». Any transporter who
  had made an offer is told. A request that has expired, been cancelled or
  been delivered can be **posted again** in one tap, as a copy you check
  before publishing. Once a transporter is chosen, the request points you to
  its delivery.
- **No offers yet?** The request page now leads to the transporters who
  already drive that route.
- **Transporters:** if you already made an offer on a job, the job now shows
  it, with « Retirer mon offre », instead of a second form. A refused offer
  says why and offers the next step — manage your availability, add a vehicle,
  see other jobs. When none of your vehicles can carry the load, the offer
  form says so. « Mes offres » is now in French.
- **Drivers:** when the goods are already moving and something must change,
  the message comes with « Contacter le support ».
- **When a page fails to load**, it says so and offers « Réessayer » —
  messages, notifications, deliveries, your requests, the home page, your
  application, your fleet and the admin queues. Before, some showed a blank
  page, « nothing here », or an empty form.
- Empty pages now point to where the next thing comes from: request a
  transport, see the available jobs, become a driver, or show everything again
  after a filter.


## [2.73.1] - 2026-10-31 · fix

- On the map view of « Mes demandes », the request you select now shows its
  price on top. Before, when two of your requests left from the same town,
  the other one's price could cover it.

## [2.73.0] - 2026-10-31 · fix

- **Choosing a transporter is no longer blocked when a request has no map
  point.** If the pickup or delivery address was typed without placing it on
  the map, the app now finds it from the address — or at least the town — and
  the payment goes through. New requests get their map point as soon as they
  are posted. Only an address that cannot be found at all still asks to be
  corrected.

## [2.72.0] - 2026-10-31 · infra

- Nothing you can see changes, apart from one line under the route planner's
  result crediting OpenStreetMap, whose data it uses.
- The planner's routing service can now be switched to a paid provider with a
  setting, and the server no longer runs with a wrong environment flag.

## [2.71.0] - 2026-10-30 · feat

- **Admins can pause the automatic publication of a paid quote** from its
  detail window, and resume it later. Nothing is deleted, and « Publier »
  still works by hand.
- **Drivers get an email** when a client writes to them about a job and when
  their offer is accepted. Texts will follow once the SMS service is set up.
- **Each driver's file shows their type**: every driver is « Professionnel »
  for now, and the application alert says so.
- Payments to drivers stay as they are: you request them, an operator approves
  and records the transfer.

## [2.70.0] - 2026-10-30 · feat

- **Drivers: a route planner.** « Planificateur » in the menu: choose where you
  start (or use your position), add your jobs — each adds its pickup and its
  delivery — and any town as a stop, reorder them, and set where you finish
  (it can be where you started). The trip is calculated twice, by motorway and
  without, with the distance and the driving time of each, drawn on a map. A
  delivery placed before its own pickup is flagged.

## [2.69.0] - 2026-10-30 · feat

- **Drivers: a payout waits while the client reports a problem.** If the
  client (or support) reports damage, a cargo that is not what was described,
  a safety issue or another problem with the goods, that job's payment is
  shown as « en attente » on « Mes paiements » and cannot be withdrawn until
  support resolves the report. Your own reports never hold your pay.
- **Drivers get an email for every payout**: when a delivery adds to what you
  are owed, and when the transfer is made, with its reference.
- **Drivers get a text message** when the client writes to you about a job
  (at most one every 30 minutes per conversation), and when your offer is
  accepted. The text never contains the message itself.
- **Automatic payouts are ready, and switched off until the bank side is set
  up.** Once Stripe payouts are enabled and your payout account is connected,
  your share of a delivered job is sent to your bank 48 hours after delivery
  if no problem was reported. Until then, payments are requested and paid as
  today.
- Admins: in Supervision, choosing a period in « Récents » works — it failed
  in the previous build before it ever went live.

## [2.68.0] - 2026-10-30 · feat

- **« Mes demandes » can be shown on a map.** Pick « Carte »: your requests
  are listed beside a map of their routes. Tap a request to zoom onto its
  pickup and delivery, or tap a price on the map to find its request.
- **Drivers: search from where you are.** « Partir de ma position » fills the
  departure from your phone's location. « Retour au départ » makes the
  arrival your starting point, for a round trip.
- **The area you search is drawn on the map** — the circle around your city,
  or your trajet — and a small preview of it under the search opens the map.

## [2.67.0] - 2026-10-30 · feat

Nicolas's answers of 28–29 October, part two: choosing and negotiating.

- **Admins can pick the transporter for a client's request.** On a request
  posted on the site, « Proposer au client » marks one offer as Expeditoo's
  choice. The client sees it outlined, labelled « Choix Expeditoo », with a
  « Payer pour confirmer » button: nothing is booked and no card is touched
  until they pay.
- **Clients can make a counter-offer.** On any offer for their request,
  « Contre-proposition » sends the transporter another price with a short
  note. The transporter accepts it, keeps their price, or answers with a new
  one, from « Mes trajets ». Up to five rounds per offer; the price you pay is
  the one on the offer when you accept.
- **A suggested price when posting a request.** For parcels the platform can
  price (up to 100 kg), the budget step shows « Prix conseillé » with a range
  and a one-tap « Utiliser ».
- **Before paying, the payment window shows what you are booking**: the pickup
  slot, the delivery date the transporter promised, and the delivery days and
  times you gave when posting.
- If a transporter changes their price while you are paying, the payment is
  refused and you are told to reopen the offer — you are never charged a price
  you were not shown.

## [2.66.0] - 2026-10-29 · feat

Nicolas's answers of 28–29 October, and the driver field test.

- **A job's reference is its number alone, « 100018 ».** The route letters
  shown since last week are gone. A reference copied with them still finds the
  job.
- **Admins: the requests and shipments tables read number · departure ·
  arrival · requester**, with the requester's initials beside their name.
- **Supervision: « Récents » now covers every quote, not just the 25 newest.**
  Pick a period and it searches all of them, a hundred at a time. Each tab has
  a button that turns the order round: « À traiter » opens with the oldest
  first, « Récents » with the newest first.
- **« Immédiat » badge**: an open request whose pickup window has already
  started — the goods can be collected now — wears an amber « Immédiat »
  badge, alongside « Urgent » when its pickup must also happen within 48 hours.
  A request past its bidding deadline no longer reads « Urgent ».
- **The « Directe » tag reads « Site Expeditoo »**, so it says where the
  request came from rather than looking like a box someone ticked.
- **Drivers: « Mes livraisons » shows the pickup and delivery dates of every
  run**, planned or done, sorts soonest or latest first, and filters by period.
  Transporters get a « Mes paiements » button there and on « Mes trajets ».
- **Drivers can say they are away.** « Je m'absente » on your driver file, with
  a return date or until you come back: no new jobs are offered to you
  meanwhile, and runs already booked, your money and your documents stay as
  they are. « Me désinscrire » closes the account once no run is in progress;
  your pending offers are withdrawn and money already earned is still owed to
  you.
- **Admins: a driver is now Actif, Absent, Suspendu or Désinscrit.** From a
  driver's file you can mark them away or back, suspend them, reinstate a
  suspended driver, or deregister them with a reason.
- **Admins are told when a driver submits an application**, in the app and by
  email.
- **Clients can pay with Apple Pay or Google Pay** when choosing a transporter,
  on devices that offer them.

## [2.65.0] - 2026-10-24 · feat

Nicolas's review of 21 October, point by point.

- **Operators: « À traiter » is now the whole to-do list.** It used to look
  only at the 25 most recent quotes, so the sidebar said 48 while the tab said
  1. It now lists every quote waiting for you, however old, oldest first, and
  says in one line what counts. The sidebar badge counts each quote once — a
  paid quote past its deadline used to count twice. « Tous » is now
  « Récents », and the « Reçu » column shows the date and its sort arrow.
- **Every Expedion quote has a number of ours, « DEV-04659 »**, including the
  ones sent from the new site, which had none and showed the auction house's
  lot number instead. The Airtable number is shown underneath when there is
  one, and the search finds all of them.
- **One reference format for every job: « PAR-CLA-100018 »** — departure and
  arrival letters in front of the number, on job pages, « Mes demandes », the
  admin and the shipments table. The number alone still finds the job.
- **The shipments table names the driver**, shows the job's reference instead
  of a random code, and speaks the statuses in French. The « Propositions »
  column, which always said 0, is gone.
- **The award queue shows every request still without a driver**: on top, the
  Expedion jobs you choose a driver for; below, everything else, saying who
  decides on each. Its badge no longer shows a job you cannot open.
- **Urgent requests say so.** An open request whose pickup is less than 48
  hours away wears a red « Urgent » badge everywhere it appears. The board's
  old badge about bidding closing now reads « Clôture bientôt ».
- **On a job page, the title, reference, requester and price stay at the top**
  while you scroll. On a phone, pickup and delivery are two cards you swipe
  between.
- **In a conversation, every offer shows the requester's budget beside it**
  and how far above or below it the price is.
- **Your dashboard lists all your live requests, one line each**, instead of
  one large card for the newest. « Mes demandes » can be shown as a list, as
  cards or in detail, and remembers your choice.
- **Messages: search by town, by route (« Paris → Clamart ») or by
  reference**, and your live listings are offered as one-tap filters. A listing
  with no conversation yet points you to the transporters on that route.
- **Your profile shows how many requests you have published and how many a
  transporter took**; admins see the same on « Voir le profil ».
- **Drivers: offer confirmations and refusals are in French** (« Offre
  envoyée », « Le délai pour faire une offre … est écoulé »). Deleting a
  conversation now confirms it.
- **The password reset email and page are in French.** If the email cannot be
  sent, the reason is now recorded instead of disappearing.
- **Admins: Paramètres has a « Tâches planifiées » card** showing when each
  automatic job last ran — expiring requests, publishing paid quotes,
  publishing scheduled requests, checking drivers' documents. A request whose
  deadline has passed now reads « Expirée » instead of « Ouverte ».
- **The « Directe » tag explains itself** when you point at it.

## [2.64.1] - 2026-10-17 · fix

- **An Expedion client who pays and closes the page is still recorded as
  paid.** The payment used to count only once the client's browser came back
  to the confirmation page; a client who closed the tab first stayed « en
  attente de paiement » here. Stripe now tells this platform directly, and the
  quote moves to paid as long as the amount is exactly the accepted price. A
  different amount is flagged on the quote for an operator to check.
- **The new Expedion app no longer depends on Airtable or n8n** for anything:
  sign-up, profile, quotes, tracking, support and payment all go through this
  platform. The client's current Expedion app keeps using them until the new
  one replaces it.

## [2.64.0] - 2026-10-17 · feat

- **Your company details, typed once, in the admin.** Admin → Paramètres has
  a new « Informations de l'entreprise » card: legal name, legal form,
  capital, registered office, SIRET, RCS, VAT number and rate, billing email,
  publication director and host. Once the legal fields are filled, every
  payment document becomes a **Facture** instead of a « reçu de paiement »,
  and the card says exactly which fields are still missing until then. The
  Mentions légales page fills itself from the same details.
- **A Stripe check you can read without a developer.** The same page shows
  whether payments are ready to take real money: live keys, the Stripe
  account allowed to collect, the webhook pointed at this app, the last
  event Stripe sent, and the first real payment. It also lists the other
  webhooks on the Stripe account, such as the current Expedion app's
  automations, so nobody switches them off by mistake.
- **Paying drivers: where the money goes.** Each payout request in Admin →
  Retraits now shows the last digits of the driver's IBAN and BIC to check
  against their RIB, or warns that they have not given one. Drivers still
  ask for their balance from « Mes gains » and follow it from « Demandé » to
  « Payé ».
- **The Expedion app can keep its clients' details here.** Name, phone and
  postal address now have a home in this platform, ready for the new
  Expedion app to stop sending them to Airtable.

## [2.63.0] - 2026-10-15 · feat

- **A flexible request takes offers until its last possible day.** A request
  collecting « du 8 au 31 octobre » closed to offers on the 8th, and its
  thank-you page said so: « jusqu'au 8 oct. ». It now stays open until the
  31st — six hours before the end of the window — and the thank-you page
  names that date. Requests with a precise date are unchanged.
- **« Flexible » comes first.** On « Quand », « Vos dates sont-elles fixes ? »
  now starts on « Flexible », with « Date précise » beside it. A saved draft
  opens the way you left it.
- **« Détails » is optional.** You can post a request without describing it
  beyond what you are moving. The address notes are now called « Détails –
  conditions d'accès », for the floor, the code and the parking, and the
  driver sees them under that name on the run.
- **Sign up with your first and last name.** « Nom complet » is now
  « Prénom » and « Nom », with an optional « Pseudo ». The password fields no
  longer show a row of dots before you type.
- **Your contact details, and someone to call.** Your profile has a
  « Coordonnées personnelles » card: your name, pseudo and phone, and the name
  and phone of someone close the team can call if they cannot reach you. Only
  you and the Expeditoo team see it — never a carrier or a requester.
- **« Historique des transactions » replaces « Mes factures ».** Your receipts
  and invoices now say which is which — « Facture », « Reçu de paiement » or
  « Avoir ». Carriers get a second tab with every delivered run: the price,
  the platform's commission, what is left for them, whether it has been paid,
  and the period's activity statement to download.
- **« Mes trajets » follows your work.** Beside « Prévus », three new tabs:
  « En attente de réponse » (the offers you sent that nobody has answered
  yet, with a way to withdraw one), « En transit » (the runs you were given
  and have not delivered) and « Terminés » (what « Effectués » used to show).
- **« J'ai une demande » is under « Contact & Aide ».** It left the quick
  links on your profile and is now a card on the help page — for drivers too.
- **The bottom bar is no longer cut off on iPad.** The space an iPad keeps at
  the bottom of the screen ate into the bar, slicing its labels in half. The
  bar now sits above it, labels whole.
- **An account can no longer give itself the « vérifié » badge.** Signing up
  or editing an account could set its verified status or its payment account
  from outside the app. Only the platform sets them now.

## [2.62.0] - 2026-10-07 · ux

- **Your saved address no longer fills both ends of a request.** A new request
  opened with the same saved address as both the pickup and the delivery. Now
  the pickup is filled from your addresses and the delivery opens on « Saisir
  une nouvelle adresse », ready to type — unless you keep an address for
  deliveries, in which case that one is filled in.
- **Keep an address for pickups or for deliveries.** In your profile,
  « Utiliser pour » marks an address as where things usually leave from or
  arrive at, and an address you save while posting a request remembers which
  end it was typed at. Each end of your next request starts with its own.
- **Saved addresses are a dropdown.** On « Où », each end has one « Adresse
  enregistrée » list instead of a stack of cards, with « Saisir une nouvelle
  adresse » always last. An address already used at the other end says so.
- **« Suivant » says when the pickup and the delivery are the same address.**
  It used to refuse without a word. The delivery now shows « Le retrait et la
  livraison sont à la même adresse » the moment it happens, and « Suivant »
  explains it in a message too.
- **Addresses show their names.** Addresses showed
  `profile.address.labelPresets.home` where they should have read
  « Domicile ». « Domicile », « Travail », « Stockage » and « Voisin » now
  show in your language. Saving an address from a request offers the same
  names, and one saved without a name takes its town's.
- **Your profile lists all your addresses.** The « Adresses » card said there
  were none unless one was your default, and its button only led to adding
  another. It now lists every saved address — three, then « Tout afficher » —
  each opening its edit page, with « Ajouter une nouvelle adresse » and
  « Gérer mes adresses » underneath. The « Mes adresses » page is now in
  French as well as English.

## [2.61.0] - 2026-10-07 · ux

- **« Devenir chauffeur » opens, wherever you start from.** The access menu's
  option to add driver access sent an administrator back to the
  administration panel the moment the page appeared, and did nothing at all
  when you were already on your file. It now opens a short explanation first
  (your details, your documents, our review), and « Commencer ma
  candidature » takes you to your file and keeps it open.
- **The sidebar has its own way in.** On a computer, a green « Devenir
  chauffeur » entry now sits above « Panneau d'administration », as one
  already did in the phone's bottom bar. Once you have started, it reads
  « Mon dossier » and shows where your file stands: Brouillon, Envoyé, En
  examen, Approuvé, Refusé or Suspendu.
- **An approved file no longer claims access you do not have.** If your file
  is approved but driver access is switched off on your account, the page
  says so and what to do, instead of « Vous êtes un chauffeur approuvé ».

## [2.60.0] - 2026-10-05 · feat

- **Finish a draft from « Mes demandes ».** A saved draft now has its own
  buttons: « Publier » opens it at the budget step, ready to publish;
  « Reprendre » opens it from the start to change anything; « Supprimer »
  deletes it once you confirm. The same buttons sit on the draft's own page,
  and the card says when you last saved it. If a draft's saved time is not one
  the form offers any more, it opens on the dates step and says which time it
  now holds, so nothing is published at a time you have not seen.
- **A scheduled request can still change before it goes live.** « Publier
  maintenant », « Modifier », « Repasser en brouillon » (it then waits for you
  instead of publishing at its time) or « Supprimer ». The card says when it
  will go live.
- **« Publiée le » is the day your request really went live**, not the day it
  was first saved, and the newest requests come first on the board. A request
  that never went live says « Créée le ».
- **You choose who carries your request.** A carrier could take a request you
  posted at its budget without you choosing them. Now you always compare the
  offers, choose your carrier, and pay only when you accept an offer. Drivers:
  « Prendre cette course » no longer appears on these requests — make an offer
  instead.
- **Your details stay private.** A request no longer shares anyone's email
  address or payment details, and a carrier's offer no longer shows the
  requester their number plate. Contact names, phone numbers and access notes
  go only to the person who posted the request, our team and, once the job is
  awarded, the carrier doing it. The street address and the exact point on the
  map go only to approved carriers; anyone else sees the town and an
  approximate point, and searching the board by distance works to that same
  approximate point. Browsing requests now needs an account; a link to a
  single request still opens for anyone.
- **Number boxes keep what you mean.** « 040 » becomes « 40 » as you type, in
  every number box of the request form and in the carriers' price boxes. Cents
  take a comma in French and a point in English (« 40,50 »). Deleting a digit
  no longer shrinks the amount: in « 200 », replacing the « 2 » with a « 1 »
  gives « 100 ». The budget says straight away when it is under 1 € or over
  100 000 €, and the number of items now goes up to 99 999.
- **Fixed: weights and amounts saved wrong.** A weight of 1,05 t was saved as
  15 t. In the operators' quote window, an accepted price or a declared value
  of 40,05 € was saved as 405 €, and a weight of 12,05 kg as 125 kg.
- **Carriers: the Stripe card is gone from your profile.** It asked you to
  connect a Stripe account to be paid, which is not how you are paid: after a
  delivery, ask for your balance in « Mes gains » and an operator pays it by
  bank transfer. The website no longer promises payment within 7 days, the
  privacy and verification pages now say exactly what happens to your bank
  details, and a delivered trip reads « Crédité sur votre solde » rather than
  « Versement programmé ».
- **Carriers: a job counts in your balance once it is delivered**, never
  before, and a job that is refunded comes out of what you can withdraw. A
  delivery confirmed by you and your driver at the same moment counts once.
- **Operators: a withdrawal holding a refunded or undelivered job can no longer
  be approved or recorded as paid.** An approved request can now be refused,
  after confirming that the transfer was never sent, which puts what the
  carrier is still owed back in their balance. A decision taken from an
  out-of-date list — a request a colleague has just approved — is refused and
  the list refreshes, instead of landing unconfirmed.

## [2.59.0] - 2026-10-04 · feat

- **A thank-you page once your request is posted.** After « Publier la
  demande » you land on a page that thanks you, gives your request's reference
  number, reads the request back, says until when carriers can make offers,
  and offers three ways on: view the request, see all your requests, or post
  another one. A scheduled request gets the same page, with the date it goes
  live. The page also says plainly that nothing is charged before the
  transport is awarded.
- **Say which days, and pick several times of day.** When your dates are
  flexible, each pair of dates — pickup and delivery — now has the days of the
  week underneath, all ticked to start with: untick the days nobody is there.
  You can also pick morning *and* afternoon (and evening), not just one;
  « N'importe quand » means all three. Carriers see your days and times on
  your request, and right where they choose when to come.
- **Saving a draft no longer fails because its pickup is too close.**
  « Enregistrer le brouillon » used to show « Le retrait est trop proche… » and
  save nothing. A draft now saves however close its pickup is — it still needs
  the form filled in — and if the pickup would stop it being published, the
  confirmation says so.
- **The form says it when the pickup is too close to publication — on the
  dates step, in plain words.** It names the earliest pickup that works,
  repeats it beside « Publier », and holds publishing until you change it.
  When carriers would have only a few hours to make an offer, it tells you
  until when.
- **A flexible request starting today now works.** « Du » today used to count
  from midnight, or from this morning, which had already passed, so such a
  request could never be published. It now starts at the first time still
  possible, and the form shows from when.
- **No more buttons that silently do nothing.** When something needs fixing,
  « Publier » and « Enregistrer le brouillon » take you to the step that holds
  it and say which one — one step at a time if you have not reached it yet,
  so no step is ever skipped unseen.
- **On a phone**, the buttons at the bottom of the form, the time-of-day
  choices and the « Saisissez l'adresse » link no longer run off the screen.

## [2.58.0] - 2026-10-01 · feat

- **You no longer need a saved card to accept an offer.** Accepting now opens
  a payment window: pay with your saved card in one tap, or type a card right
  there. Tick "Enregistrer cette carte" if you want it kept for next time; it
  is never kept unless you tick it.
- **You see what you pay before you pay it.** The window shows the transport
  price, the service fee and the total taken now. It is taken when you choose
  the carrier, and refunded if the transport is cancelled.
- **Payments your bank wants to confirm now go through.** If your bank asks
  you to approve the payment in its app or with a code (3-D Secure), its
  window opens and you approve it there. Before, those payments failed.
- **The same window opens when you accept an offer sent in a message.**
  Before, a requester without a saved card got "something went wrong" in the
  chat.
- **Postal codes of 4, 5 or 6 digits are accepted on a transport request**:
  4 in Belgium, Switzerland, Austria and Luxembourg, 5 in France, 6 in
  Romania. Before, "1000 Bruxelles" was refused with "Doit comporter 5
  chiffres".
- **Operators: Expedion quotes with a 4- or 6-digit postal code are no longer
  marked "postal code missing".** A quote that delivers abroad can therefore
  be published to the board once it has a point on the map, as quotes with a
  5-digit foreign code already could. None of today's quotes is affected: none
  delivering abroad has a map point.
- **Fixed: an offer you declined in a message kept showing "En attente" with
  both buttons.** It now shows "Refusée" on your side and no longer asks you
  to accept it, or to pay for it.
- **The dashboard reminder about cards now says what is true**: a saved card
  makes accepting faster, and you can accept without one.
- **Fixed: accepting an offer on a request with no point on the map showed an
  error code.** It now explains that a carrier cannot be chosen without a map
  point for the pickup and the delivery.

## [2.57.1] - 2026-10-01 · fix

- **Fixed: your request's summary said "Not stated" when you had asked the
  carrier to protect or package the item.** On your home page and in "My
  requests", the Protection line now shows "Needs protection" and "Needs
  packaging" when you asked for them, next to "Already protected" or "Already
  packaged" and "Fragile".
- **Fixed (admin): "Direct requests" on the Overview listed drafts.** It now
  lists only requests that were actually posted. A draft, or a request
  scheduled for later, can only be opened by its author, so clicking one
  there showed a loader that never finished.

## [2.57.0] - 2026-09-30 · feat

- **Every transport request now has a reference number.** It reads "Réf.
  100042" and it's the same number for everyone involved: you see it on the
  request's page, in "Mes demandes", on your deliveries, on the driver's
  delivery screen and at the top of a conversation about the request. Give
  it to the carrier, the client or support and everyone knows exactly which
  transport you mean. On the request, delivery and driver pages, a small
  button copies it.
- **Find a request by its reference.** Type the number into the search on
  "Voir les demandes", with or without "Réf.", and the request comes straight
  up (as long as it's still open to offers). Admins can search for it in the
  requests table too.
- **The reference is in the email and the notification you get when your
  request goes live**, so you have it before anyone asks.
- **Completed trips and your activity statement show the request's
  reference.** They used to show an internal code that meant nothing to
  anyone else.
- **When the client confirms a pickup or a delivery from the link in their
  text message, the page shows the request's reference.** It used to show
  the request's title under "Référence".
- **"Voir les demandes" no longer mentions Expedion Enchères.** The banner at
  the top of the board and the "via Expedion" label on requests are gone, and
  the description of an auction-house pickup no longer ends with "Job escaladé
  depuis Expedion Enchères". A request is a request, wherever it came from.
  The delivery timeline now says the client confirmed "via their mobile app".

## [2.56.0] - 2026-09-30 · feat

- **Tell the carrier what to do with your item before it moves.** When you
  request a transport there are two new switches: "Needs protection" (the
  carrier wraps it — bubble wrap, blankets) and "Needs packaging" (the carrier
  brings a box and packs it). You can ask for either or both. Carriers see
  them on the job board, on the job page and on their delivery screen, so they
  can price the work and bring what it takes.
- **"Protected" and "Boxed" now read "Already protected" and "Already
  packaged".** They always described how you've prepared the item yourself;
  the new names say so, and they sit just above the two new services. Pick one
  that contradicts another and the other switches off — an item that's already
  packaged doesn't need packaging.
- **Auction lots from Expedion say what they need.** A lot the client says is
  unprotected now shows "Needs protection" instead of "Help loading", and a
  protected one shows "Already protected".
- **Fixed: a second scroll bar on the right of "Request transport".** Dragging
  it slid the page onto a blank white area below the form, which looked like
  the page was broken. There is one scroll bar again, and it scrolls the form.
  The driver and admin areas get the same fix.

## [2.55.0] - 2026-09-30 · ux

- **Your request now reads in full on your home page.** "Your request" shows
  the route next to the item's name, the pickup and delivery windows, how
  the item is protected, what is being moved and the budget, where it used
  to show only the item's name. "My requests" shows the same summary on
  every request.
- **The "Start driving with EXPEDITOO" card no longer greets people who post
  requests.** Once you have posted a request, your home page is about that
  request. You can still apply to drive: open any job and the invitation is
  there, at the moment you would want to make an offer.
- **Requests posted on Expeditoo now appear on the admin Overview
  (« Supervision »).** A new "Direct requests" card under "Recent quotes"
  lists the five newest requests made with "Request transport", and how many
  there are in all. "Recent quotes" only ever listed Expedion quotes, from
  the Airtable import and the Expedion app, so a request posted on the site
  never showed there. Click one to open it.
- **Admin Listings shows where each job came from and where it goes.** Each
  row says "Direct" or "via Expedion" and shows the route, the search also
  finds cities, and the "Seller" column is now "Requester".
- **Fixed: a new request could look missing from admin Listings.** The list
  kept showing what it had loaded up to five minutes earlier. It now
  refreshes every time you open it.
- **Your name is now at the top right of every screen**: the app, the driver
  area and the admin panel. Click it to open your profile. On a phone your
  initials show instead.

## [2.54.0] - 2026-09-24 · feat

- **Can't find your place on the map? You can now paste a Google Maps link
  instead of typing the address.** After "Can't find it?", choose between
  "Type the address" and "Google Maps link". Paste the link from Google Maps
  (press and hold the spot, Share, Copy link) and the exact point is used,
  with the address filled in for you — correct it if it's not quite right,
  and use "Check it on Google Maps" to make sure the point is the right one.
- **A place given as a link comes with a description of the spot.** A link
  shows the carrier where to go, not what to look for when they get there, so
  it asks you to describe the spot — "blue gate on the left, 200 m after the
  church". The carrier reads it on their delivery screen, under the map of
  the exact point.
- **Fixed: filling in the address from the map could leave old errors on
  screen.** After a failed "Next", picking a place on the map filled in the
  city and postal code but kept saying "City is required" and "Must be 5
  digits" until you pressed "Next" again.

## [2.53.0] - 2026-09-23 · feat

- **Admins and operators can now add a driver who works for Expeditoo
  directly.** "Add in-house driver" on the Drivers page takes the driver's
  details and one vehicle, and the driver is approved the moment you save —
  there is no application to review. Someone new gets an email with a link
  to set their own password; if the email already has an account, that
  account is converted instead and keeps its sign-in.
- **A driver added this way can be booked straight away.** Their vehicle is
  on file from the start, so they show up in "assign from the pool" on a
  paid Expedion job with nothing left to fill in first.

## [2.52.3] - 2026-09-23 · infra

- **Nothing you can see changes yet.** This release adds the tool that fills
  the platform with a first set of realistic transports for the beta: a
  delivered run with its receipt and the driver's payout, a run waiting for
  its driver to set off, a job with a bid waiting to be chosen, a draft, a
  conversation with a driver, and an escalated Expedion job for an operator
  to award. Once it has been run, the owner account has something real on
  every screen, on every side — driver, requester and operator.

## [2.52.2] - 2026-09-23 · fix

- **"Back" in the admin and driver panels now actually leaves them.** Clicking
  it used to bounce straight back to the panel you were trying to leave.
- **Switching to "Driver" or "User" from inside the admin panel now works.**
  It used to snap back to "Admin" on its own the moment you picked something
  else.
- **A long admin page no longer scrolls the whole screen out from under the
  sidebar.** Scrolling down a page with a lot of content used to scroll the
  sidebar away with it, leaving blank space; now only the page content
  scrolls and the sidebar stays put.

## [2.52.1] - 2026-09-23 · fix

- **The admin sidebar no longer swallows its own bottom links.** On a laptop
  screen, "Withdrawals", "Incidents", "Feedback", "Support Chats" and
  "Settings" could be cropped off the bottom of the panel with no way to
  scroll down to them — the list simply stopped, cut off mid-page.

## [2.52.0] - 2026-09-23 · feat

- **Notification settings now show how you'll hear about something, not just
  whether you will.** Each category on the Settings page is its own box, with
  a checkbox for every way EXPEDITOO can reach you — trip pickup, in-transit
  and delivery updates can now be turned off by email and by push
  notification independently.
- **A new "Route match alerts" section lets you turn off route-match push
  notifications for your whole account in one place.** Declaring a trip on
  "My trips" and asking to be alerted about matching jobs still works exactly
  as before; this is the account-wide switch for that alert, so you no longer
  have to turn it off on every declared trip one at a time.

## [2.51.0] - 2026-09-23 · ux

- **The feedback button now tells you what it's for before you click it.**
  The icon-only button in the header, and "I have a request" on the profile
  screen, both used a paper-plane-style icon with no explanation beyond its
  label. Both now show a bug icon, and hovering over either reveals "Report a
  bug or share an idea — we read every message."

## [2.50.2] - 2026-09-23 · feat

- **The vehicle picker on a driver's fleet screen now offers the categories
  people actually think in** — little car, sedan, estate, van, 20 m³ truck,
  truck, and a tailgate truck — instead of the old technical weight classes
  (3.5 t / 7.5 t / 19 t). A tailgate/lift-gate checkbox already existed
  separately for any vehicle; "tailgate truck" is a new option alongside it,
  for when that's the vehicle's whole category rather than an add-on.

## [2.50.1] - 2026-09-23 · ux

- **Carrier and Driver are now one role, "Driver," in Admin → Users.** They
  were never two different people on this platform — approving someone's
  driver application already grants both together, and every other screen
  that shows a role already displays them as the same thing — so letting an
  admin grant or remove one without the other, which the role dialog
  allowed, could only ever create an inconsistent account. Adding or
  removing "Driver" now always moves both at once.
- **"Shipper" no longer appears in the role list.** Every account gets it
  automatically the moment they sign up, and it doesn't unlock anything on
  its own — so it's no longer offered as something to add or remove, only
  roles that actually change what an account can do are.
- **"Manage User Role" now shows the roles an account already holds as
  removable chips, with a dropdown underneath for adding another** — instead
  of one dropdown and a "current role" line that only ever showed a single
  role, even for accounts that hold several.

## [2.50.0] - 2026-09-23 · feat

- **Posting a transport request no longer forces you to place a map pin.**
  Type the pickup or dropoff address by hand instead — the map is there to
  help you get the exact spot, not to block you if you'd rather skip it.
  Once the map has found an address for you, those fields lock (they're the
  map's answer, not a second thing to type); "Can't find it?" switches to
  typing it yourself instead, and hides the map while you do.
- **The exact-weight field now takes kilograms or tonnes** — a dropdown next
  to it, so a heavy load doesn't have to be typed out as a five-digit
  kilogram figure.
- **The weight and size cards are bigger and easier to read**, with a third
  example item added to each one's hint text.
- **Fixed a label overlapping its own field** on the exact-weight input.
- **Clicking anywhere on a driver application row now opens it** — not just
  the small eye icon on the right.

## [2.49.0] - 2026-09-23 · feat

- **Email notification settings are now specific, not one catch-all.**
  "Listing messages" is replaced by three separate switches: *Listing
  published* (a confirmation the moment your request goes live), *Driver &
  payment* (your receipt, the moment a driver is confirmed and paid), and
  *Trip & delivery updates* (one email at pickup, one in transit, one on
  delivery). Each can be turned off on its own. The old single switch
  silently did nothing when flipped; these three actually work.
- **The admin panel now has a language switch.** FR/EN, next to the
  notification bell, matching every other screen in the app.
- **`/admin/listings` now shows every job, not just open ones.** The endpoint
  reused the driver board's own query, which only ever returns `open` jobs
  still inside their bidding window — an awarded, completed, cancelled or
  expired job was invisible to staff, silently, with no error. The table
  itself was still wired to the old goods-auction shape too (a `seller`, a
  plain price, `sold`/`ended`/`active` statuses that don't exist on a
  transport job), so a real row rendered as an unnamed seller at €0.00
  instead of the shipper and their budget. Both are fixed: a dedicated
  moderation query with no status filter, and a table that reads the actual
  job fields.

## [2.48.0] - 2026-09-23 · feat

- **A trip you declare on `/carrier/trips` can now actually alert you.**
  Switch on "M'alerter des courses correspondantes" and you'll get a
  notification the moment a job appears that matches it — inside your
  radius, travelling your direction, on a day you run it. The switch has
  existed for a while; until now it only saved your preference and did
  nothing with it.

## [2.47.0] - 2026-09-23 · feat

Fourteen items from the feedback queue, all filed through the in-app button.

- **A new XS size**, for a watch or a phone, and "S" now shows a pair of shoes
  as its example instead — sized right for what people were actually trying
  to fit it to.
- **You can now give us the exact weight**, not just a bracket, on any weight
  category except "not sure" — useful when you know it and want a more
  accurate match than "5 – 30 kg" gives.
- **Two new buttons for how an item is protected** — "Protégé" (bubble wrap,
  blanket, polystyrene…) or "Emballé" (protected, then boxed) — next to
  Fragile and Help loading, so a carrier knows what they're picking up before
  they arrive.
- **The weight and size cards are easier to see** before you've picked one —
  the frame around each was barely visible against the page.
- **Saved addresses can now say what they're for** — Home, Work, Storage,
  Neighbour or a custom label — picked from a list instead of typed by hand
  every time.
- **Adding an address no longer requires the map.** Type the street, city and
  postal code and you're done; the map is there to help pin the exact spot,
  not to block you if you'd rather skip it. It also no longer overwrites an
  address you've already typed when you move the pin.
- **A driver's declared trip can now say which country** each end is in, and
  a new vehicle can be marked as having a tail lift.
- **Several screens now say what they mean.** "Résultats d'enchères" in your
  notification settings is now "Messages d'annonces"; the "Zone dangereuse"
  in Settings is now "Suppression de compte"; the request form's intro text
  no longer talks about carriers "bidding"; the size step dropped its
  "optional, skip it if you don't know" hint; the open-jobs board no longer
  reads "Missions"; and the word "TRANSPORT" under the EXPEDITOO logo is
  gone from the app (it stays on the marketing site).
- **"Add another item" on the request form** is confirmed working — it
  shipped quietly in an earlier release and had gone unannounced.

## [2.46.0] - 2026-09-23 · feat

- **Posting a request no longer requires a card up front.** Your request can go
  on the board right away — add a card from your profile whenever you're
  ready, and you'll only be asked again if you try to accept an offer with
  none on file. If a request of yours is open for bids with no card yet,
  you'll see a reminder on your home screen.
- **Choose when your request goes live.** "When" now has two options — publish
  it right away, or pick an exact date and time to publish it later. A
  scheduled request stays hidden from carriers until that moment arrives.
- **Admins can now set a platform fee**, added on top of what a client pays
  once a carrier is chosen, from a new Settings page — separate from the
  driver's own commission, and shown as its own line on the receipt.

## [2.45.0] - 2026-09-22 · feat

- **Posting a transport request now confirms it three ways.** Submit "Request transport" and you'll get a confirmation email in your inbox, an alert in your notification bell, and your request's status — open, awarded, or on its way — right on your home screen, so you always know it went through and where it stands.

## [2.44.0] - 2026-09-22 · feat

- **Applying to drive now takes minutes, not a finished file.** You can submit your application with just your company and contact details — your ID, licence, insurance, bank details and vehicle can all be added later, at your own pace. If your file looks good on that alone, an admin can approve you and you can complete the rest afterward.
- **Payout details can be added any time after you're approved**, not only before you submit, so getting your first documents in order doesn't have to happen before you're allowed to start.

## [2.43.1] - 2026-09-22 · fix

- **The SIRET field is less picky.** It used to check the 14 digits against an internal checksum on top of their count, which could reject a real SIRET over a single mistyped digit. It now only checks that there are 14 digits — confirming the company itself already happens when the application is reviewed.

## [2.43.0] - 2026-09-22 · feat

- **A note for the carrier, and a real phone number, at pickup and at delivery.** "What are you moving?" now lets you say where exactly and who to call: an optional note for access instructions ("second floor, past the red door") and a required contact phone — because the person posting the job isn't always the one who opens the door. The carrier sees both once they're awarded the job, including on the delivery run itself.
- **Can't find your address on the map? Paste a link instead.** The pickup and delivery picker now accepts a Google Maps, Apple Maps, Bing Maps, Waze or OpenStreetMap link — including a short share link from your phone — and drops the pin for you.
- **The "What are you moving?" field now accepts a 2-character answer** instead of demanding 5, and offers many more common items to pick from — mattresses, wardrobes, a dining table, a TV, a piano and more, alongside the originals.

## [2.42.1] - 2026-09-22 · fix

- **A SIRET pasted the way it's printed on an official document now works.** French registry paperwork groups a SIRET into blocks — `732 829 320 00074` — and typing or pasting it exactly that way, or with a stray trailing space from a keyboard's autocorrect, was rejected as invalid even though every digit was correct. It is now accepted with or without the spacing, and the field groups the digits into that same pattern for you as you type it.
- **The carrier phone field is now marked as a French number**, with a 🇫🇷 +33 shown next to it and an example filled in, instead of a plain box with no hint of the expected format.

## [2.42.0] - 2026-09-18 · ux

- **Feedback cards now wear the color of their status** — the same open, in-progress, needs-review, resolved and archived colors already used on the status tiles and icons — so an admin scanning the triage queue no longer has to read every card's dropdown to know where it stands.
- **The feedback queue can be sorted**, not just filtered: triage order (the default), newest first, oldest first, by reporter name, or by priority.
- **A feedback screenshot now opens in place.** Clicking a thumbnail in the triage queue used to leave the console for a new browser tab; it now opens a dialog beside the ticket, so an admin never loses their spot in the queue to look at a screenshot.

## [2.41.1] - 2026-09-13 · fix

- **The Expedion quote history is back.** Every quote requested through Expedion — 4,656 of them, including 65 that had never been brought across before — is visible to the team again, after the move to a new database left the admin panel empty. Nothing that already existed was replaced.

## [2.41.0] - 2026-09-13 · ux

- **Quantity now sits beside what you are shipping.** On the transport request form, "how many" is asked on the same line as "What are you moving?", instead of on its own further down the page after the weight and size. This one came in through the feedback button.

## [2.40.5] - 2026-09-13 · fix

- **Images you upload now show up.** Screenshots attached to feedback, photos on a transport request, incident photos and profile pictures all uploaded without error, but every one of them appeared as a broken image. The address each upload was given pointed at a server that does not exist. Images now load from the platform itself.
- **The one screenshot sent before this fix** keeps its old, dead address until a one-line correction is applied to it; everything uploaded from now on works straight away.

## [2.40.4] - 2026-09-13 · infra

- **Nothing you can see changes.** When the job that updates the live database fails, the run's summary page now shows the database's own explanation, instead of only "Process completed with exit code 1".

## [2.40.3] - 2026-09-13 · fix

- **Your payment documents are now proper invoices.** Each one issued from today carries the company's full legal identity — ATOUT GLOBAL SERVICES, SAS, SIRET, RCS and VAT number — and is titled *Facture* rather than *Reçu de paiement*. VAT is stated as not applicable (article 293 B du CGI) for now, pending confirmation of the company's VAT position. Documents already issued stay as they were: a receipt cannot become an invoice after the fact.
- **The job that updates the live database can connect again.** The connection address our database host provides carries a setting that its own tools understand and our driver passed straight to the database, which refused it. Once that job has been run, confirming a pickup or a delivery from inside the app works.
- Nothing else you can see changes: code and packages that nothing used have been cleared out.

## [2.40.2] - 2026-09-13 · infra

- **Nothing you can see changes.** The job that applies database changes to the live site refused the connection details it was given, and said only that it wanted a different kind of address — which was not true and gave nobody anything to act on.
- Connection details are typed into a web form by hand, so they arrive wrapped in quotes or carrying the `psql` that a database dashboard's copy button puts in front. Those are the same address wearing something, and the job now sees through all three. When it genuinely cannot read a value it now says what it received, so the next person is not guessing.

## [2.40.1] - 2026-09-13 · infra

- **Nothing you can see changes.** The job that applies database changes to the live site could not start: it asked which version of its build tool to use and the project never said, so it stopped before reaching the database. It is fixed, and the answer now lives in one place that both the live checks and the database job read, so the two can no longer drift apart.
- This mattered because the release before it shipped a change the database had not been told about yet. Confirming a pickup or a delivery from inside the app would have failed until the job ran.

## [2.40.0] - 2026-09-10 · feat

- **You can confirm a pickup or a delivery from the app itself.** Until now the only way to say "yes, this happened" was the link in the text message or the email — so if you had deleted it, you were stuck, even while looking at the delivery on screen. There is now a button on the delivery page. It shows only the moments the transport has actually reached, and once you have confirmed one it says so, with the date, instead of offering the button again.
- **Confirming still changes nothing by itself.** It records that you agree it happened. The transporter is the one who moves the transport along, and nothing you press can advance it, take a payment or close a job — which is exactly why the link we text you is safe to send to someone with no account.
- **The transporter cannot confirm on your behalf.** They move the status; you attest it. An operator confirming for a client who cannot is recorded as the operator, never as the client.
- **You can see what kind of business a transporter is, where they have said so.** Their legal form — auto-entrepreneur, SASU, and so on — now shows on the card when they have declared one, on the *Transporteurs disponibles* tab. Where nobody declared anything, nothing is shown: an empty answer means "not stated", not "an individual", and guessing at someone's legal status would be inventing it.
- **Your receipts say where they are sent.** The invoice page now tells you each receipt is emailed to you the moment payment is taken, and that WhatsApp is not available yet — so nobody waits for a message that is not coming. Sending the document to yourself again was already possible and stays one press.

## [2.39.0] - 2026-09-10 · ux

- **The payout setup button works, and tells you when it cannot.** Pressing *Continuer la configuration* on your profile did nothing whatsoever — no message, no spinner, no error. It now shows that it is working, and when Stripe turns the request down it says so instead of leaving you pressing a button that appears broken. Stripe has currently suspended new payout accounts on our side, so that is what most people will see until we clear it with them; before today you had no way of knowing that.
- **Coming back from Stripe with an expired link now explains itself too.** That trip also ended in silence, on the same profile page, with nothing said.
- **Anyone signed in can post a transport request from anywhere in the app.** The two buttons at the top only appeared for approved drivers, so a brand-new account saw an empty bar that read as broken. Worse on a phone: the bottom bar offered the job board — which a new account cannot bid on — and no way to post a request at all. Posting is now offered to everyone with an account; the job board stays with approved drivers, who are the only people who can bid.
- **The location stamped onto pickup and delivery photos is now readable.** The band across the bottom of each photo arrived as a black bar with no letters once the app was running on its live server. The date, the place and the reference now print properly, in the same typeface the app uses everywhere else.
- **Payout setup now points at the right account.** When automatic payouts are switched on, they will reach the Stripe account a driver actually connected. Until today they would have failed for every driver, because the app looked for that account somewhere nothing had ever written it.

## [2.38.0] - 2026-09-10 · feat

- **You can now tell us something from anywhere in the app.** A new button in the top bar opens a short form — is it a bug, an idea or a comment, which screen it happened on, what happened, and up to four screenshots. It is there on every screen, on a phone as well as a computer, and it is there for everyone, not only approved drivers.
- **You can see what happened to what you sent.** A second tab lists everything you have written to us with its current status, so a report you filed is no longer something that disappears.
- **The team has somewhere to work through it.** Staff get a new Feedback screen: five counters across the top, search and filters, and the ability to set a priority, move something along, and keep private notes against it. Everyone who triages is told the moment something new arrives.

## [2.37.2] - 2026-09-10 · fix

- **The weekly image sweep can no longer empty the photo store.** It decided what to delete by asking the database which pictures are still in use, and treated anything else as rubbish — so with the platform on a fresh database it would have deleted every photo it found, at three on Sunday morning, unrecoverably. It now refuses to run when the database points at nothing, or when a single run would remove more than a fifth of what is stored.

## [2.37.1] - 2026-09-10 · fix

- **Signing in works again.** For several days nobody could get in — not with Google, not with an email and password — and every page that needs an account failed. The database the platform runs on had been removed by the service hosting it. The platform has been moved to a new one and is back.
- **Accounts have to be created again.** The old ones could not be recovered. Sign up with the same address and you are back where you were.

## [2.37.0] - 2026-09-10 · ux

- **Every screen now tells you which version you are running.** The release number sits at the left of the top bar — in the app, in the driver panel and in the admin panel — and beside the copyright line at the foot of the website.
- **Tapping it opens the release notes.** "What changed since last week?" is now one tap from wherever you already are, rather than a page you had to know existed.

## [2.36.0] - 2026-09-05 · feat

- **A transporter backing out no longer destroys the client's delivery.** Calling a job off and handing a job back were the same button, and they are opposite things: the client no longer needs the transport, or the driver cannot run it. A driver who dropped a job used to kill a paid client's delivery outright, silently, with no way back. Handing a job back now returns it to the board, restores the bids that lost to it, and the client keeps their transport.
- **The client is told which of the two happened**, rather than being told their transport is cancelled when in fact it is being re-run.
- **Drivers who lost the bid are told when a job comes back**, so a job returning to the board reaches the people who already wanted it.
- **Everyone says why, from a short list.** A van breakdown, an ill driver, cargo that was not what the job described, a pickup site nobody could reach — or, on the client's side, no longer needed, dates changed, arranged elsewhere. Cargo and access sit on the list on purpose: the driver presses the button, but the cause is the description or the site, and a future reliability score must not charge those to them.
- **Handing a job back before pickup needs nobody's approval.** A driver with a dead van at six in the morning who has to wait for someone to click approve is a job that dies during the only hours it could still be re-sold.
- **Once the goods are collected, one person can no longer end the run alone.** After pickup the goods are in a vehicle, and ending someone else's transport becomes an operator's decision.
- **An operator can now stop a run that is already on the road.** The product has claimed this since day one and has never been able to do it.
- **A cancellation always releases the client's money**, and an Expedion client who cancels from their own app has the refund owed to them recorded there rather than assumed.

## [2.35.0] - 2026-09-05 · feat

- **You can now see which transporters already drive your route, instead of waiting in silence.** A job page has a new *Transporteurs disponibles* tab listing the approved drivers whose declared trip covers your pickup and your drop-off, in that order, within the days you asked for collection.
- **One tap starts the conversation, with the opening message already written.** *Contacter* opens a thread about that job, and because the thread is attached to the job, the driver can send you a price from inside it.
- **It is a way to be found, not a second way to award.** Nothing here places a bid, moves money, or changes a job's status — an operator still chooses the winner from the offers.
- **Operators do this in the client's place on Expedion jobs**, because nobody signs in as the account those jobs belong to.
- **Drivers decide whether their trips make them findable, and no existing trip was exposed without being asked.** Every trip declared before today starts hidden; the switch is on each trip, and new ones are findable by default.

## [2.34.0] - 2026-09-05 · feat

- **You now get your receipt as soon as you pay, by email, with the PDF attached.** Until today the document was only produced once the goods had been delivered — days after your card was charged — and the email that announced it carried a link rather than the document itself.
- **You can ask for it again at any time.** Every document at *Mon profil → Factures* has a *Envoyer par e-mail* button that sends it to the address on your account. It only ever goes to your own address.
- **If a job is cancelled and you are refunded, you get an avoir.** A document that has already been issued and emailed is corrected by a second document rather than quietly changed, so your records and ours agree.
- **The documents are in French, and they say exactly what they are.** While the company's legal identifiers are still being registered, each one is a *reçu de paiement* and says so; it becomes a full *facture*, with the VAT treatment, the moment those details are filled in.
- **A test booking no longer produces a document stamped "payé".** During the current testing phase no money actually moves, and the document now says so instead of implying a debit.
- **The period filter on your invoices list works.** Choosing *Ce mois-ci* changed the bulk download but left the list showing everything.
- **The payment terms now describe what actually happens.** They still said funds were held at award and taken on delivery; you are charged when the transport is confirmed.

## [2.33.0] - 2026-09-05 · feat

- **There is now a public page listing everything that has changed on the platform.** It is at `/changelog`, linked from the footer, and it reads in French and English and in both light and dark like the rest of the site.
- **The history goes back to the first day of the transport platform.** Every one of the 69 releases since the pivot away from the goods marketplace is written up in plain language — what you can now do, or what visibly broken thing was fixed — rather than left in commit messages only a developer would read.
- **Nothing that changes the platform can ship unrecorded from now on.** A release that does not appear on this page, with a matching engineering write-up and a matching version number, now fails the build instead of shipping quietly.

## [2.32.0] - 2026-08-30 · feat

- **Search the board by the trip you are actually driving.** Name a départ and an arrivée, up to three étapes in between, and the days you can drive. The board answers with the jobs on your way and going your direction — Bordeaux to Paris offers you Angoulême to Orléans, and never the reverse.
- **Adding a stop finds work the straight line misses.** A trajet is treated as a path, not a single segment, so putting Lyon in the middle reaches jobs between the stops. Progress is measured along the whole path, so you are not offered a load that would make you double back.
- **A map, with each job's price pinned on its pickup point and your trip drawn underneath.** On a computer you see the list and the map side by side; on a phone there is a switch, placed above them rather than buried inside the half it hides.
- **Job cards now say where, precisely enough to act on.** The commune, the postcode, and the town you would know it by — "à 13 km de Clermont-Ferrand" — plus the whole collection window, "Entre le 2 sept. et le 16 sept.", where it used to print only the first day and make a fortnight look like a fixed date.
- **"Voir les courses correspondantes" actually shows them now, and a search can be shared.** The board never read its own address, so that link from a declared trip produced a search the board quietly ignored.
- **Two things that broke as you used it are fixed.** Searching with the same town at both ends failed outright instead of returning results, and typing into an étape deleted the field you were typing in, so a stop could never be filled in at all.

## [2.31.1] - 2026-08-30 · fix

- **Photos attached to an incident report are no longer deleted.** They were being filed where the weekly Sunday clean-up could not tell them apart from abandoned uploads, so every one of them would have been erased within a week — exactly the evidence a damage dispute is argued from. They are now recognised and kept.
- **Driver identity documents are stored privately again.** On the live site they were landing in the public store, reachable by anyone who guessed the address, and on the same weekly delete timer. They now go to the private store, and the system refuses to fall back to a public one. Nothing was lost: no documents, incident reports or delivery photos existed on the live site when this was found.
- **Copies of the database made for testing no longer keep what people wrote.** Incident descriptions and resolution notes, delivery confirmation notes and notes on prices offered in chat were being carried across untouched, and the check meant to catch exactly that was not looking at them. Both now cover every free-text field.

## [2.31.0] - 2026-08-30 · feat

- **Drivers photograph the pickup and the delivery, and the location is printed onto the photo itself.** Several photos per stage, each stamped with where it was taken before it is stored. A run cannot be marked collected or delivered without one, so there is always a record of what changed hands.
- **The client confirms the pickup and the delivery themselves.** From the Expedion app, or by tapping a link in the text message they already receive — no account needed. Their word is recorded separately from the driver's own update, and confirming never moves the job or the money on its own.
- **Anyone on a job can report a problem.** Damage, a delay, trouble at the door — described, with photos, and visible to the team in one queue.
- **The client pays when the transport is chosen, not on delivery.** A direct request now asks for a card as a final step when it is posted; nothing is charged at that moment, because the price is whatever the winning driver bids.
- **A driver can offer several time slots instead of one, and the award books one of them.** Someone free on the 25th or the 27th no longer has to pick one and hope it is the one the client wanted.
- **A price can be sent inside a conversation.** A button in the thread opens a short form — price, pickup date, delivery date — and it appears beside the ordinary messages. On a job that is still open it counts as a real bid, and accepting it there is the same accept as anywhere else.

## [2.30.2] - 2026-08-26 · infra

- **Nothing you can see changes** — this release is groundwork: Journal Test Fails The Build On An Unregistered Migration. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.30.1] - 2026-08-26 · ux

- **The Expedion client list reads properly, in French and in English.** Every label on that screen — the search box, the account filter, the sort options, the table headings, the page counter, and what it says when there is nothing to show or the list fails to load — is now written in both languages, so none of it falls back to a raw code name.
- **The sidebar names your access level in words.** Admin, Finance, Support, Operator, Driver or Shipper, with "Your access level" underneath, in whichever language you are using. The withdrawals and "My earnings" links are named in both languages too.

## [2.30.0] - 2026-08-26 · feat

- **You can switch the app between French and English from the header.** A FR | EN toggle now sits in the app header, in the same position and the same order as the landing page and the Expedion app, so the three surfaces behave alike.
- **Live updates reach the deployed site again.** On the live site every page was listening on the wrong channel name, so real-time updates were refused outright and never arrived. Pages now listen where they are meant to.
- **Jobs that came in through Expedion say so on the board.** The Expedion logo and wordmark now appear on the job board with a short banner explaining where the job came from, and a link out to Expedion.

## [2.29.0] - 2026-08-26 · ux

- **The sidebar now shows which access you are signed in with.** Staff access is shown prominently, ordinary access quietly, and it appears the same way in every part of the app because it comes from a single place.
- **Support and finance accounts no longer show up as "Shipper" in the admin user list.** They were being labelled with whatever role happened to come back first from the database, which is not a meaningful order.
- **Nothing flickers while you are signing in.** The badge stays blank until the session has actually arrived instead of flashing a placeholder, and its row keeps its height either way, so the menu below it does not jump.

## [2.28.0] - 2026-08-26 · feat

- **Expedion's own clients now have an admin screen of their own.** They never showed up under Users and never could: they exist only as the owners of quotes, and not one of the 4,592 of them has an account record on this side. Looking for them in the wrong place was never going to work.
- **The list is grouped one row per client and searched on the server.** Searching a delivery-note number finds the client who filed it, and the thousands of owners are paged from the server rather than downloaded into the browser.
- **A client who has genuinely signed in here shows a link to their account, and that link now lands on them.** The Users screen had been ignoring the search term it was handed, so the link opened an unfiltered list instead.
- **Every account still showed the Expeditoo badge, and that is a settings problem, not a bug.** The setting that marks an account as coming from the Expedion app is not switched on, so all 28 accounts read as Expeditoo. It does not go back and re-label old accounts by design.
- **The screen is deliberately read-only.** Quotes are still edited on the Expedion screen — a second place that could change one is how two screens come to disagree about the same row.

## [2.27.1] - 2026-08-26 · fix

- **"My earnings" was a completely blank page, and now it loads.** Two faults were stacked. The tables the screen needs had never actually been created in the live database, so every request failed — and when it failed the screen rendered nothing at all: no heading, no message, nothing to retry. The only evidence was in the browser console.
- **A failed earnings screen now says what went wrong and offers a retry.** Silence was the reason this took a developer console to diagnose.
- **Taking a job outright and requesting payment now work on the live site.** The database changes behind both had been written weeks earlier but were never applied anywhere, so the features existed in the code and not in the database.

## [2.27.0] - 2026-08-26 · feat

- **Drivers are owed 90% of the job again.** The platform takes a tenth. The rate had briefly read 100% while the split was undecided; the split is now decided.
- **A driver can ask to be paid what they have earned.** One request claims every delivery earned so far and freezes the total — there is no amount to type, because a partial request would mean choosing which deliveries it covers, and an operator approving a figure needs to know exactly which jobs that is. A delivery that lands afterwards belongs to the next request, and only one request can be open at a time.
- **The wording no longer implies the money arrives instantly.** The transfer is made outside the app by a person, so the screen says so — a driver who expects money in minutes and waits two days has been misled by the interface, not by the operator.
- **Operators get a queue for those requests, with three answers that mean three different things.** Approve says yes and moves nothing. Marking it paid records that the transfer happened and demands a reference to reconcile against. Rejecting releases the earnings back into the available balance rather than making them vanish.
- **One screen for a driver's trips — planned and completed — plus downloadable earnings statements and invoices by period.** The completed side carries the money for each job.

## [2.26.0] - 2026-08-26 · feat

- **A driver can now take a job outright at the posted price, with no bid.** The price is the one already on the job, so there is nothing to fill in — the point is that there is no negotiation. If two drivers tap at the same moment, the second is told plainly that somebody got there first, in their own language.
- **Bidding under the price is still there, and both routes sit on the job page.** Take-it-now comes first, and the option to bid lower is right beside it. Vehicles too small for the load are shown greyed out with the reason, rather than quietly hidden.
- **An operator can now take a job back off the wrong driver.** Before this, the only way to undo an award was to cancel the job, which killed it outright — the right move when the job is off, useless when the point is to let somebody else have it. The job goes back on the board and the client's money is released first, so the next award does not ring-fence a second amount.
- **Once the goods have been collected, taking the job back is refused.** A pickup is a real-world event that cannot be un-done from a screen; the honest action from that point on is to cancel and refund.

## [2.25.2] - 2026-08-26 · fix

- **Revenue figures in the admin screens now show what actually arrived.** They had been reporting a tenth of it, because every payment recorded a 90% share owed to a driver — a share the business decided not to pay out during this phase. The money itself never moved differently; only the numbers were wrong.
- **The platform keeps the whole payment for now.** That is the client's decision of 26 August, and it changes nothing about how money flows: nothing in the system had ever transferred a share to a driver automatically. A payout has only ever been a recorded line, not a transfer.
- **One published sentence is now out of date.** The terms page still says the commission is deducted and the balance paid to the carrier; at the current rate that balance is zero. The wording was left untouched on purpose — it is a legal decision, not an engineering one.

## [2.25.1] - 2026-08-26 · fix

- **The backup reader for Expedion paperwork works again.** When the main reader is unavailable the system falls back to a second one, and that fallback had been quietly failing for months because the model it asked for had been withdrawn. It now asks for a current model, and when it does fail it records why — retired, out of quota, or not switched on — instead of just going silent.
- **Client names that were filed back to front can now be repaired.** Some clients were stored with their surname in the first-name box, because a French delivery note prints "DUPONT Jean" as often as "Jean DUPONT". The original text was kept, so the correction re-reads it rather than guessing — and it deliberately leaves alone any name a person has already fixed by hand.
- **A fresh test database can now demonstrate the whole job, not just the board.** Until now the setup could show jobs being listed but nothing past that, because there was no way to produce an approved driver. Setup now creates one, with a vehicle, so bidding, winning and delivering can all be walked through.

## [2.25.0] - 2026-08-26 · feat

- **Anyone signed in can ask for a transport again.** The form for posting a delivery had been removed when Expedion escalation was the only way a job could arrive; the client asked for it back, so it is here again.
- **The form works this time.** In the version that was removed, the date fields rendered blank, clearing a number field produced an error message about zero, and the button that removes a photo submitted the whole form instead. All three are fixed, and the form now checks the same address and distance rules the server does, rather than letting you submit something that would be rejected.
- **Drivers now see every open job, not only Expedion ones.** The board was pinned to Expedion escalations and would have hidden all of these new requests. It is the board of all open jobs now, and the count on the dashboard matches what the list shows.
- **You no longer have to file your request into a category.** Somebody describing a wardrobe should not have to pick a taxonomy entry, so one is chosen for you.
- **The form speaks French.** The recovered version was entirely in English; both languages are now complete. A hidden button sitting invisibly over the photo area — left over from automated testing, and capable of adding a fake photo for anyone who found it — was removed.

## [2.24.4] - 2026-08-26 · fix

- **A client's name is now read the right way round off the slip.** French slips print "DUPONT Jean" at least as often as "M. Jean DUPONT", and the surname was landing in the first-name field for roughly half of them. The name is now read by how it is printed, and a multi-part surname like "DE LA TOUR" stays whole.
- **A company is no longer given an invented first name.** A slip made out to a business is recognised as one and kept as a single name rather than split in two.
- **A name that cannot be read with confidence is left alone.** Where the reading is uncertain nothing is written, so a name an operator corrected by hand is never overwritten by a guess — and a person's first name is never paired with a company's name.

## [2.24.3] - 2026-08-26 · fix

- **Expedion clients can attach a bordereau again.** Uploading the slip had been failing for every account created since the sign-in change, and the quote form will not submit without it — so new clients could not request a quote at all. Uploads now go to this app's own storage and the form completes.
- **Those documents are private.** A bordereau is served only to the person who uploaded it or to an administrator, through a link that expires after five minutes. Anyone else is simply told the file does not exist, so a stranger cannot even work out whether it is there.
- **Slips uploaded the old way still open.** Nothing already stored was moved, changed or deleted.

## [2.24.2] - 2026-08-26 · fix

- **Expedion clients can see their own quote history again.** Anyone signing in through the shared account system got an empty list and no error message, even though their quotes were all still there. Past quotes are now matched to the account on signup *and* on every sign-in, so an existing account finally picks them up.
- **Signing in with a Google work account no longer dead-ends.** A Google account on a domain that does not report the address as verified hit "account not linked", with no way to recover. Google is now trusted for linking those accounts together.
- **Expedion's emails look and behave like Expedion.** Verification and password-reset mail was branded EXPEDITOO and sent everyone to the driver sign-in page. It now brands and routes by the app the account was created in. The reset link itself still opens here on purpose, because this is the only app with a reset page.
- **A silent misconfiguration that once broke Google sign-in is now caught before release.** The two apps are gated by four separate approved-address lists and one of them was out of step, so the sign-in popup was refused. A check now runs on every change and nightly.

## [2.24.1] - 2026-08-23 · fix

- **An operator can once again enter a missing price on a paid quote.** Some imported quotes arrived already paid but with no price recorded, and they can never be published without one. The field for entering it was hidden on exactly those quotes, and anything typed into it was thrown away on save. It now works, and the two published figures beside it stay read-only.
- **Reopening a paid quote no longer traps it.** A quote an operator deliberately reopened could be quietly re-marked as paid behind them and land in a state with no buttons at all and no way forward. That move is now refused outright instead of half-applied.
- **"Assign a driver" no longer appears on quotes that cannot take a driver.** The menu was offering it on every blocked quote in the queue — all of them — where pressing it would only have failed. A blocked quote now shows a single Fix button and offers nothing the system would refuse.

## [2.24.0] - 2026-08-23 · feat

- **A paid quote is now a decision an operator makes, not a countdown they watch.** The row reads "Needs a driver", shows how long until the timer would publish it anyway, and offers both routes as buttons: hand the job to a driver from the pool, or publish it and let carriers bid.
- **Handing a job to a driver from the pool now actually reaches that driver.** It used to write a few fields and stop. It now produces exactly what winning an auction produces — the job, the offer, the delivery record and the payment — so both routes end in the same place.
- **The price stops being editable once the client has paid.** "Adjust price" no longer sits in the menu of a settled quote, and a background re-read of the slip can no longer rewrite it. Correcting a price that was genuinely paid goes through unwind and re-quote, which reopens the quote and shows the payment reference; no money moves here, because that payment was taken in the Expedion app.
- **Quotes were showing as due to publish hours early.** The dashboard and the automatic publisher disagreed about the same quote depending on the server's clock. They now read the same times.
- **The "needs a driver" queue was mostly jobs that did not need one.** It was listing over a thousand imported deliveries that had already been collected outside the system; it now shows the 42 genuinely waiting.
- **A client is now told who won their job.** Awarding an escalated quote hit an internal mismatch that was silently swallowed, so the award went through but the quote sat as escalated forever and the client heard nothing. The winner is recorded and shown on the timeline.

## [2.23.0] - 2026-08-22 · feat

- **Every button on the home page now leads somewhere.** Typing an offer into the demo card or pressing bid on a job row used to do nothing, or drop you on a signup form that had forgotten what you pressed. Each one now validates, confirms, and takes you to the right place — and the sign-in and signup pages tell you what you were doing when you arrive.
- **Drivers who have used this browser before are sent to sign in, not sign up.** The site remembers that an account has been used here, so coming back after signing out no longer asks you to create a second one.
- **The demo offer card checks your price properly.** It refuses anything under 50 EUR or anything that does not beat the price already on the table, shakes, explains itself and keeps what you typed instead of failing quietly.
- **All ten footer links now open a real page.** Contact, legal notice, verification and auction houses were added. The contact form sends your message to the team, and drops it into your own support conversation if you already have one.
- **Signing up as a driver no longer asks for a Kbis.** A sole trader does not have one, and the verification page already said it was not required — it asks for the SIRET now. The three example jobs on the home page are also labelled as samples, so nobody mistakes them for real work.

## [2.22.0] - 2026-08-22 · feat

- **A message sent from the Expedion app now reaches a real person and gets a reply.** The contact form used to write into a separate spreadsheet with no way back, so someone who wrote in never learned whether anyone had read it. It now opens a proper conversation in the same support inbox the website chat uses, answered the same way.
- **One person is one conversation again.** Anyone who had ever messaged a carrier got a brand-new support thread on every visit, so the support inbox showed the same person as several unrelated conversations.
- **The support inbox no longer fails on the second visit.** Once a staff member had joined a thread and read it, going back to the inbox stopped loading at all. It now opens every time.
- **Support conversations are staff-only.** Any signed-in account — a driver, for example — could read every support conversation on the platform, including other people's names, email addresses and message text. Access is now restricted to admin and support staff.

## [2.21.0] - 2026-08-22 · feat

- **The Expedion dashboard now updates itself.** A new quote, a payment, an edit by another operator, an automatic price, an escalation, or a status change coming back from a driver appears on an already-open dashboard without pressing refresh.
- **It reaches every operator, not just the one who made the change.** Checked with two sessions side by side: a quote created in one tab showed up in the other's open dashboard with no reload.
- **A dropped live connection cannot break anything.** The live update is best-effort — if the signal fails, the underlying save still goes through and the dashboard behaves as it always did, with a refresh showing the change.

## [2.20.0] - 2026-08-21 · ux

- **"To handle" now puts the newest quote at the top.** It used to rank by how urgent each type of item was and, within that, oldest first — so a request that arrived minutes ago could sit below one from days ago. It now reads newest first.
- **Every tab in the panel orders the same way.** Switching between tabs no longer reshuffles the list into a different order.

## [2.19.3] - 2026-08-21 · fix

- **Opening a quote no longer wipes the page.** Some quotes carried a photo entry the screen could not read, and simply opening one blanked the whole page with nothing left but a reload. Bad entries are now skipped and the quote opens normally.
- **An unexpected failure now shows a message and a retry button.** Anywhere in the app, a crash used to leave an empty screen with no explanation; there is now an error screen with a way to try again.

## [2.19.2] - 2026-08-20 · infra

- **Nothing you can see changes** — this release is groundwork: Tests For geocodeMissingCoordinates. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.19.1] - 2026-08-20 · fix

- **A quote is map-ready as soon as it has an address.** Quotes whose size and weight had not been filled in yet were left with no position on the map, which blocked them from being published to drivers until an operator typed the dimensions by hand. The address on its own is now enough to place both pins.
- **Correcting an address moves the pin with it.** Editing a pickup or delivery address used to leave the map still pointing at the old location; the outdated pin is now dropped straight away and replaced once the new address is looked up.

## [2.19.0] - 2026-08-20 · feat

- **A quote now reads its own paperwork the moment it arrives.** When a client submits a quote with a transport docket attached, the system extracts the details straight away instead of waiting for an operator to press a button. It only fills in boxes that are still empty, so nothing the client typed themselves gets overwritten.
- **The quote screen tells you when a reading is ready.** A pending quote now opens with a banner at the top announcing what was extracted, with a "review now" shortcut straight into editing, instead of leaving it buried further down the page.
- **The address picker shows real words again.** The postal code and city fields were printing internal placeholder labels rather than French or English text, which is what made them look like they were sitting on top of each other. Both languages are fixed.
- **The close button no longer lands on the other buttons.** The window's own close cross was overlapping the row of buttons in the quote header; it is now part of that row and cannot collide with it.
- **The quote window can be made full screen.** Editing two maps and a long form inside a small pop-up was cramped, so there is now a maximize and restore control, on desktop and on mobile.

## [2.18.1] - 2026-08-20 · infra

- **Nothing you can see changes** — this release is groundwork: Clear Two Exhaustive-Deps Warnings In QuoteDetailDialog. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.18.0] - 2026-08-20 · feat

- **A quote that cannot be published can now be fixed on the page instead of in the database.** Rows missing coordinates, an address, a weight or an agreed price used to show a greyed-out Publish button with no way to find out what was wrong. Publish now opens the quote in edit mode with a live checklist of exactly what is still missing, a map for placing the pickup and delivery points, and a field for the agreed price.
- **Correcting a quote no longer clears its weight and size.** Saving the quote form was writing back an empty weight, length, width and height even when those fields were never touched.
- **The data-quality counters are clickable.** The tiles counting quotes with missing coordinates or missing dimensions now jump straight to the list of those quotes instead of just stating the number.
- **Storage terms can finally be edited.** The storage queue has a dialog for extending a free period or changing the daily fee — the change was always accepted behind the scenes, there was simply no screen for it.

## [2.17.0] - 2026-08-20 · feat

- **A client waiting on a quote can now be shown an AI price estimate while it is still being priced.** The same analysis an operator sees when repricing — a standard price, an insured price, and the reasoning behind them — is now available to the Expedion app. It is worked out once and remembered, so reopening the screen does not recompute it, and it stops being offered once the quote has a real price.
- **Correcting a quote throws away a stale estimate.** Changing weight, dimensions or either postal code clears the old AI figure rather than leaving a number on screen that was based on the values you just changed.
- **An operator can now correct a quote's details in the page.** The quote panel was read-only; it now has an edit mode covering the client's identity and address, the pickup, the delivery and the cargo, saved through the audited staff route rather than the client's own confirm-details screen — which an imported quote with no client account could never reach.
- **Staff can re-read a quote's uploaded document.** For a client who uploaded a bordereau but never finished confirming the details, an operator can run the analysis again over the stored document. It only fills in blanks — anything already corrected by hand is left alone.
- **Admin lists can be filtered by date range.** Today, yesterday, the last 7 or 30 days, this month, or a range you pick yourself — on carrier applications, deliveries, listings and users. The button says which range you are on rather than showing two raw dates.

## [2.16.1] - 2026-08-20 · fix

- **Large euro amounts are readable again.** The separator between thousands was a very thin space that many fonts render as nothing at all, so an amount printed as one unbroken run of digits and was easy to misread by a factor of a thousand. Amounts now print with a visible dot — 189.543,65 €.
- **Every amount is now formatted the same way.** The dashboards, the award queue, payments, the job and bid cards, the invoices and the text message the client receives all print money identically, so the same number cannot look different depending on which screen you are on.

## [2.16.0] - 2026-08-20 · ux

- **The newest admin screens now read properly in both French and English.** The "log in as" and account-moderation dialogs, the "all statuses" filter on carrier applications, and the new recent-quotes worklist — its tabs, its next-step badges and its document-preview labels — all have real wording in both languages.
- **Both languages carry exactly the same set of texts.** Checked entry by entry rather than by eye — 1,340 on each side, with nothing present in one language and missing in the other.

## [2.15.1] - 2026-08-20 · fix

- **The EXPEDITOO logo now keeps the same proportions everywhere it appears.** The symbol and the wordmark beside it were sized independently, so the same lockup read as a noticeably different shape on the mobile header than in the landing page's navigation bar. Every part of it — text sizes, spacing, corner rounding — now scales together from one size.

## [2.15.0] - 2026-08-20 · feat

- **The operator dashboard no longer hangs while loading.** It used to ask the database for eighteen things at once, and once that ran past what the connection could serve, the page sat there loading for ever instead of failing. It now loads in three smaller waves, and a figure that fails costs you that one card rather than the whole page.
- **Recent quotes is now a worklist, and it sits at the top of the page.** Switch between the ones still waiting on someone and all of them, most urgent first. Every row that is waiting says what it is waiting for and carries the button that does it — Set price, Assign, or Publish — so the label and the button can never disagree.
- **Opening a quote now shows the client's contact details and their documents.** The bordereau and the photos the client uploaded preview inside the panel instead of being a link you have to open somewhere else.
- **The sidebar and the mobile menu carry counts.** Red where work is waiting on staff, grey for volume, refreshed about once a minute — so you can see what needs attention without opening each page to check.

## [2.14.1] - 2026-08-20 · ux

- **Opening driver applications now shows every one waiting for review.** The page used to open on a single status, so an application in any other state was invisible unless you already knew to go and widen the filter.
- **The newest applications are at the top.** Now that the page opens on the full queue rather than a short slice, it is ordered newest first.
- **The status filter works exactly as before.** Every status is still there to narrow down to — it is simply no longer applied for you, with "All statuses" as the starting point.

## [2.14.0] - 2026-08-20 · feat

- **An admin can now log in as another user to see exactly what they see.** The borrowed session lasts an hour, shows a banner the whole time it is active, and is recorded so it is always clear who looked at what and when.
- **Suspending an account finally does something, and cutting off access takes minutes instead of a week.** Marking someone as suspended used to change nothing at all — they could still sign in as normal; it now blocks new sign-ins and ends the sessions they already have, and a sign-out or suspension takes effect within about five minutes rather than going unnoticed for up to seven days.
- **More can be done from the user list.** You can see when someone last signed in, open their profile, send them a password reset, sign them out everywhere, or delete the account — and when an action is not allowed, the menu tells you why instead of quietly hiding the option.
- **Looking at someone's account never changes it.** While an admin is viewing as another person, nothing is written on that person's behalf: their messages are not marked as read and no payment details are set up in their name.
- **A suspended or unverified account is still viewable by the admin who needs to see it**, rather than being locked away from the one person trying to sort it out.
- **The user list can now tell an EXPEDITOO signup from an Expedion one** — but only for accounts created from now on, because nothing in the records says where an older account came from and guessing would have been wrong more often than right.

## [2.13.6] - 2026-08-20 · infra

- **Nothing you can see changes** — this release is groundwork: APP_ENV, Fail-Closed DB Guards And An Anonymised Mirror. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.13.5] - 2026-08-19 · fix

- **A price an operator publishes can now actually be accepted.** The client was shown the price and then got an error the moment they tried to accept it. Publishing the price now moves the quote to the stage where accepting is allowed.
- **A priced quote no longer disappears from every queue.** It used to drop off the "to price" list without arriving anywhere else, so nobody on the team was watching it any more.
- **Correcting the price on a job that is already accepted or paid does not send it backwards.** The stage only moves forward from the two points where that makes sense.

## [2.13.4] - 2026-08-19 · fix

- **Being granted admin now actually gives you the admin dashboard.** An account could be given admin access and still see no admin link anywhere — the app was failing to load that person's permissions at all and treating them as having none.
- **Leftover access labels from the old version no longer wipe out real ones.** A few accounts still carried labels that stopped meaning anything when the marketplace was retired, and a single one of those was enough to hide every genuine permission the person held.
- **Ten accounts have been tidied up.** The dead labels were removed; they granted nothing, and anyone left with none falls back to the ordinary default.

## [2.13.3] - 2026-08-16 · infra

- **Screens that were failing outright now load again.** The job board, deliveries, the award queue and the admin money screens were all returning an error because the database still held the shape of the old marketplace version while the app expected the new one. An earlier attempt to bring it up to date had stopped on the first bad value and undone itself completely, so nothing was left half-changed — it simply had not happened yet.
- **Nothing was lost on the Expedion side.** All 4,592 quotes came through intact, along with every account, bid, driver profile, vehicle and conversation.
- **The last leftovers of the old marketplace version are gone.** A handful of stale jobs, shipments and payments from the previous product were cleared out, along with seven leftover pieces of the database nothing uses any more.

## [2.13.2] - 2026-08-16 · fix

- **Signing in on the live site works again.** The site had started turning away sign-in attempts that came from its own web address, showing an "Invalid origin" message that looked like a crash, and the Google button failed before it ever reached Google.
- **The address people actually use is now trusted automatically.** Whichever address a deployment is served on — the live one or a temporary test one — sign-in works there, without anyone having to remember to update a setting first.
- **Google sign-in on a brand-new address still needs one manual step from the team.** Until the new address is registered on both sides, the Google button will not work there; ordinary email sign-in is unaffected.

## [2.13.1] - 2026-08-16 · fix

- **Six screens that only showed an error now work.** Deliveries, the award queue and the admin lists of jobs, shipments and payments were all failing outright. The stored data was still shaped for the old goods-auction product, so anything that looked up a transport job broke.
- **Nothing anyone depends on was lost.** Accounts, roles, offers, drivers, vehicles and all 4,591 imported Expedion quotes are untouched. The only records removed were 31 old auction listings and a handful of related rows from the retired product, none of which was attached to a transport job.
- **Four dead pages removed.** An empty "reports" placeholder, a public profile page, an FAQ and a startup splash screen had no link pointing at them from anywhere in the app.

## [2.13.0] - 2026-08-16 · feat

- **Expeditoo is the driver's app now.** The screens for posting a transport job yourself are gone — the four-step job form, its confirmation page and the "my jobs" list. Work arrives from Expedion instead, and the old "my jobs" link takes you to the new job board.
- **The home screen is a driver dashboard.** It shows where your application stands, the run you are currently on, the jobs open for bids and the bids of yours still waiting on a decision.
- **A job board that shows only Expedion work.** The board moved to its own page and is pinned to jobs that came from Expedion, so nothing else clutters it — and it reads in French or English now, having been English-only before.
- **An operator awards escalated jobs, from one queue.** Those jobs belong to Expedion rather than to a person who could sign in and choose, so an operator or administrator picks the winner — from the job page or from a new award queue. The client who paid is the one charged, never the operator who clicked.
- **Applying as a driver no longer asks for a company registration document.** A sole trader does not have one. A SIRET number and one vehicle are still required, the vehicle because your offer has to name the one that will do the job.
- **Granting a role in the admin panel works.** Carrier, driver, shipper, support and finance were all refused as invalid, and the one option the form did accept then failed when it was saved. All of them can be granted now.

## [2.12.0] - 2026-08-16 · feat

- **One operator screen for the whole platform.** The Expedion admin page and the old admin dashboard are now a single page: six headline figures, the quote funnel, and cards on supply and data health — all fed from one place, so no two numbers on the page can disagree with each other.
- **Four work queues you can clear without leaving the page.** Quotes to price, quotes with no driver, storage at risk and escalation due, with repricing, assigning a driver and escalating to the marketplace all done on the row itself instead of one round trip through a detail page per quote.
- **Escalating a quote asks you to confirm, and refuses when it cannot work.** Escalation cannot be undone, so it sits behind a confirmation, and the button is switched off outright when the pickup location has no coordinates — the exact thing that would have made the escalation fail anyway.
- **The operator screen speaks your language.** It could only ever appear in French, whatever language the rest of the app was set to. It is now complete in French and English.
- **Money on this page is labelled provisional, because it is.** Payments still run in test mode and payouts never leave "scheduled", so the figures are indicators rather than accounts.
- **Old links still land somewhere useful.** The previous admin dashboard, and the five links pointing at it, now bring you here.

## [2.11.1] - 2026-08-16 · fix

- **"Mes devis" no longer shows every customer's quotes to an operator.** An account holding operator rights that opened its own quote list in the Expedion app got the entire table back — 4,591 quotes belonging to everyone — with the counters totalling the whole platform and the bordereau box searching across other people's customers. It returns only that person's own quotes now.
- **"Mes paiements" no longer reports company-wide revenue as one person's earnings.** For an operator it had been totalling the whole platform's money as though it were their own.
- **Seeing everything is now something you have to ask for.** A wide view of all quotes must be requested explicitly and requires administrator rights; a caller who asks for it without them is told no, instead of quietly being handed only their own rows and left believing they saw everything.
- **Nothing needs updating in the Expedion app.** The whole fix is on this side — the app never sent a user id in the first place, only its sign-in.

## [2.11.0] - 2026-08-14 · ux

- **The app now opens in your phone's theme.** It always started in light mode before, whatever the device was set to. It follows the device now, and a theme you pick yourself still overrides that.
- **The app now opens in your device's language.** Anyone who had never chosen a language got French. An English device gets English, and French remains what a device asking for a language the app does not ship falls back to.
- **The theme setting no longer shows the wrong option ticked for a moment as the app starts.** Before the page finished loading, the switch briefly marked "light" as your choice even when it was not.

## [2.10.3] - 2026-08-14 · infra

- **New versions of the app can be released again.** Every attempt to publish an update was being rejected before it started, on every account tried, because the plan the app runs on does not allow automatic background work more than once a day — and the app needs four such jobs. That work now runs elsewhere and updates go out normally.
- **The automatic background work keeps its old timetable.** Expired jobs are still swept every 15 minutes, paid Expedion quotes are still checked for escalation every 10 minutes, driver document expiry runs once a day and the image cleanup once a week.
- **A background run that fails is not repeated automatically.** These jobs send emails and change payment-related records, so a half-finished run is never replayed — it is left failed, visibly, and the next scheduled run picks the work up.

## [2.10.2] - 2026-08-14 · fix

- **Your own sign-in is now what proves who you are on the Expedion quote screens.** The app used to present a shared secret alongside a claimed customer id, and anyone holding that secret could ask for anyone's quotes. The signed-in account is checked first now, and nothing about who you are is taken from the app's own word.
- **Operator access follows the role on your account, not the secret you present.** Whether a caller counts as an administrator is decided by the same admin role the rest of the app reads, instead of being inferred from which key came with the request.
- **The older Expedion app keeps working unchanged.** Callers with no sign-in — the previous version of the client, and the automatic background jobs that talk to us directly — still go through the shared key, so nothing had to be updated on their side.

## [2.10.1] - 2026-08-14 · fix

- **A driver can now start the job they won.** Winning an offer created the delivery but left it stuck: there was no button anywhere to begin it, and the winning carrier was thrown out of the driver area entirely. Approved carriers are now set up to drive their own jobs, jobs waiting to start show up in the driver's list, and a "Start job" action moves them along.
- **Password reset works again.** Asking to reset your password sent the account-verification email instead, and the link in it could not complete the reset. Reset now has its own message and its own link.
- **Delivery progress is readable again.** The highlighted step in the delivery timeline was white on white, so you could not tell how far along a job was. The same invisible colours affected badges in fourteen places across the app.
- **Drivers no longer see what is none of their business.** A driver opening a delivery was being sent the client's email address, payment references and the job's budget. Only what is needed to do the run is sent now.
- **Dead ends in the menus are fixed.** The driver menu pointed at a screen drivers are not allowed to open, one sign-in link led to a missing page, and "My jobs" had no way in.

## [2.10.0] - 2026-08-14 · feat

- **Signing up with an email address works again.** Every email signup used to fail before the verification message was even sent, because the account was being given a role the system no longer recognises. New accounts now get a valid role, and a problem assigning it can no longer swallow the verification email.
- **Drivers can finally place a bid from the app.** The bid form was fully built but was not shown on any screen, so there was no way to make an offer through the interface. It is now on the job page.
- **Carriers can apply and manage their vehicles on screen, and staff can review those applications.** The application form, the document checklist, the bank details and the vehicle list existed only behind the scenes with no page to reach them; the review side was pointed at an address that never existed and now reads the real applications.
- **Deliveries, the driver area and "My jobs" stopped being dead ends.** The first two were left over from the previous version of the product and broke on real data, and saving a draft already sent you to a "My jobs" page that did not exist. All three now work against how deliveries actually run.
- **The money side runs end to end for testing — with fake money.** Accepting an offer used to reserve nothing, so nothing could be charged on delivery and no payout ever ran. For the test period it now completes with stand-in payments and the real 10% commission. No real card is charged.
- **The public website was rebuilt around transport.** The out-of-date pricing page is gone, and the app's French and English text is back in step at 1,283 phrases each.

## [2.9.1] - 2026-08-13 · infra

- **Nothing you can see changes** — this release is groundwork: CLAUDE.md Header No Longer Contradicts Its Own Status Section. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.9.0] - 2026-08-13 · ux

- **The bottom bar now matches what you actually do.** Drivers and carriers get the job board, their offers and their deliveries. People posting jobs keep the post button. One bar could not serve both, and the compromise version buried the driver's work.
- **If you both post and drive, you get the driver bar.** That is the side with time-sensitive work on it — a bidding window that closes, a run to start — so it wins the tie.
- **The new labels are in French and English.** Both languages were checked key by key, not by eye.

## [2.8.0] - 2026-08-13 · feat

- **The board now reads like a list of jobs instead of a shop.** Each card leads with where the load goes, how heavy it is, when it moves and what it pays — the four things a driver actually decides on. The long description no longer appears on the card at all.
- **Jobs about to close are marked.** Anything whose bidding window shuts within six hours is flagged, so a job is not lost simply because the deadline passed unnoticed.
- **You can see at a glance which jobs you have already bid on.** They are marked on the board, so it reads as your worklist rather than a catalogue you have to remember your way around.
- **Filters ask the questions a driver asks.** Filter by what it pays, by the kind of load, and by weight framed as what your vehicle can carry. Searching no longer wipes the screen — typing keeps the current results visible instead of collapsing to a spinner on every keystroke.
- **The map keeps up with the board.** Pins now sit on each job's collection point and the view frames itself around the jobs currently listed, without re-zooming every time the list refreshes.

## [2.7.0] - 2026-08-13 · feat

- **Jobs are now sorted by what is being moved, not what is being sold.** The choices are furniture and moving, appliances, pallets and freight, construction materials, vehicles, machinery and equipment, fragile items and artwork, documents and parcels, refrigerated, bulk goods, animals, and other. Whoever posts a job picks one, and drivers can filter the board by it.
- **The old shopping checkout is gone.** There is no basket and nothing to buy here — the money is arranged when an offer is accepted and taken on delivery, so the three checkout screens served no purpose and have been removed.
- **Payment reminders now take you to the delivery.** The pending-payments panel and the payment email used to lead to the checkout screen; they now open the delivery the payment belongs to, so the link no longer leads nowhere.

## [2.6.4] - 2026-08-13 · infra

- **Nothing you can see changes** — this release is groundwork: Transport-Only Refinement Plan And Pivot Residue Audit. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.6.3] - 2026-08-13 · fix

- **A completed delivery no longer sits with its money unaccounted for.** Marking a job delivered now takes the payment that was being held and records what the driver is owed, in the same moment.
- **Cancelling a job that was never delivered now lets go of the money held on the client's card**, instead of trying to give back a charge that never actually went through.
- **A client who came in through Expedion now sees the delivery move without leaving their app.** Being handed to a driver, every status change, proof of delivery and cancellation are all reported back — before this, the link existed but nothing was ever sent down it, so "retrait en cours" never appeared on their side.
- **A brief payment outage can no longer stop a delivery from being recorded as delivered.** The goods genuinely arrived; the money is retried separately.

## [2.6.2] - 2026-08-13 · infra

- **Nothing you can see changes** — this release is groundwork: Listings Spec Tests, With The Bidding-Window Edges Pinned. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.6.1] - 2026-08-13 · infra

- **A job whose bidding window has passed now closes by itself.** It used to stay open and keep taking bids that could never be accepted; now it closes, the pending bids are marked expired, and the client is told. Nobody's money is touched — nothing was ever held on a job that was never awarded.
- **Drivers are warned 30 days before a licence or insurance certificate runs out.** If a required document does lapse, the account is suspended until it is renewed, so you find out ahead of time rather than at the moment you try to bid.
- **The automatic background jobs can no longer be set off by a stranger who guesses the web address.** If the shared password for them is missing, the request is turned away outright instead of being let through.

## [2.6.0] - 2026-08-13 · feat

- **Drivers get their first screen: a list of every bid they have placed.** Each one shows its state — pending, accepted, rejected, withdrawn or expired — and a bid still pending can be pulled back.
- **The bid form and the driver-application calls are built but no screen opens them yet.** Everything below is how they behave once something links to them.
- **A van that is too small for the load is shown greyed out rather than hidden.** A driver who cannot find their own vehicle assumes the form is broken; now they can see why it is not selectable.
- **Bidding above the client's budget is allowed — you get a warning, not a wall.** The budget is what the client expects to pay, and drivers routinely bid over it.
- **Identity and licence documents never travel by the public upload path.** They are sent straight to the server with the request and read back only through a link that expires.
- **Refusals say what went wrong in words you can act on:** not approved yet, you already bid on this job, that vehicle is too small, that pickup time is outside the job's window.

## [2.5.1] - 2026-08-13 · infra

- **Nothing you can see changes** — this release is groundwork: Spec Tests For The Offers Engine And Carrier Onboarding. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.5.0] - 2026-08-13 · feat

- **When an offer is accepted, the client's card is held so the driver can see the job is funded.** The money itself only moves once the goods are delivered.
- **Drivers who lose a bid are now told they lost, in the app.** Bidding into silence while holding capacity open was the worst thing that could happen to a driver; the winner is told too.
- **A completed job now pays one person: the driver.** The old money split a single order between a seller and a driver, which no longer matches how a transport job works. It is now one payment to the driver of the price less the platform's share, taken at source.
- **Prices were defaulting to Indonesian rupiah on a France-only product.** Money is now recorded in euros.
- **The French and English text is complete again.** English was missing 3 phrases and French 57, and the leftover wording from the old auction product has been taken out of both.

## [2.4.0] - 2026-08-13 · feat

- **Posting a transport job is now a four-step form: what, where, when, and budget.** Each step is checked on its own, so you are never stopped by a field on a screen you have not reached yet.
- **An apartment address now has to say which floor it is on and whether there is a lift.** Both change how hard the job actually is, and a driver prices against them.
- **The budget field now says plainly that it is what you expect to pay, not a limit.** Drivers can and do bid above it, and a bid over budget is shown as a normal offer with the difference spelled out rather than flagged as a mistake.
- **The job page shows the competing offers side by side.** Each bid is shown against the budget and the lowest one is marked, but nothing is picked automatically — a person still chooses the winner. You only ever see the offers you are entitled to see; the ones you may not see are never sent to your device at all.
- **The leftover screens from the old goods marketplace are gone.** The automatic price suggestion, the purchase-slip upload and the seller profile page have been removed rather than left to rot.
- **Two refusals now come back as something you can act on** instead of a raw code: the job has just been awarded to someone else, or you need to add a payment method before you can accept an offer.

## [2.3.0] - 2026-08-13 · feat

- **Applying to drive is now a proper, savable process.** You can keep a draft, submit it, withdraw it, add your banking details, upload your documents and manage your vehicles — and an admin reviews the queue and approves, rejects or suspends.
- **Your identity documents can no longer be opened by anyone holding the link.** They are stored privately and opened through a link that lasts five minutes, issued only after we have checked who is asking.
- **Reviews are now about a delivery, not a listing.** Only the two people involved in a delivery can review it, only once each, and only once it has actually been delivered.
- **Admin figures now measure transport.** Total value is what has actually been delivered, and platform revenue is the commission taken on payments — no longer leftovers from the old goods marketplace.
- **A miscounted review list is fixed.** When reviews were filtered, the page said how many reviews there were in total instead of how many matched the filter.

## [2.2.0] - 2026-08-13 · feat

- **Applying to drive tells you everything that is missing, all at once.** The application is checked in a single pass, so you see the whole list of gaps instead of fixing one thing, resubmitting, and being told about the next one.
- **A mistyped SIRET, IBAN, BIC, number plate or phone number is caught immediately.** These checks catch typing mistakes, not unregistered businesses — a human reviewer still confirms the company actually exists.
- **Your full bank details are never kept here.** The IBAN and BIC are checked, then cut down to the last 4 characters before anything is saved; the full value stays with the payment provider.
- **Drivers never see prices, offers or payouts.** Commercial figures are removed before a delivery is sent to a driver's device, rather than merely hidden on the screen.
- **Upload the auction-house slip and the details are read off it for you.** You confirm what was read on a review screen before the quote is priced, so nothing is filled in behind your back.
- **A paid job nobody picks up now reaches drivers here automatically.** When no driver takes a paid Expedion job in time it becomes an open job on this app, drivers bid on it, and the client stays in their own app — with a text message when the quote is ready, when a driver is assigned, and when the delivery moves.

## [2.1.1] - 2026-08-13 · infra

- **Nothing you can see changes** — this release is groundwork: CLAUDE.md Rewritten For The v2.0 Transport Product. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.1.0] - 2026-08-13 · feat

- **Carriers can now bid on a transport job.** A carrier submits an offer with their price and the vehicle that will do the run, can withdraw it, and can see their own offers in one place.
- **Two people can never win the same job.** If a job is accepted twice at the same instant, exactly one offer wins — the other attempt is turned away instead of creating a second delivery.
- **A failed card no longer strands a job half-awarded.** If the payment authorisation fails after an offer is accepted, the job goes straight back on the marketplace with every bid still on it.
- **Pressing accept twice on the winner is harmless.** It simply gives you back the delivery that already exists, rather than starting a second one.
- **A carrier sees only their own bid.** Everyone else sees how many offers there are and the lowest price; only the person who posted the job sees them all — and that is enforced by the system, not just hidden on screen.

## [2.0.2] - 2026-08-13 · infra

- **Buying and selling goods is gone.** The auction pages, "My auctions", "My bids" and the winner's checkout have all been removed. This app is now only about moving things, not selling them.
- **A listing is now a transport job.** Instead of an item with a price, a job says what is being moved, where it is collected and delivered, when it needs to happen, and what the client has already paid.
- **Carriers make offers, not bids.** An offer is a competing quote on a job, and it names the vehicle that will actually do the work. You can hold one live offer per job — withdraw it and you are free to offer again.
- **A driver's profile can now hold more than one vehicle.** The old profile could only ever describe a single one, which made it impossible to say which of your vehicles a given job would use.
- **Money is counted in euros.** New payments had been defaulting to Indonesian rupiah, which is plainly wrong for a France-only service.

## [2.0.1] - 2026-08-13 · infra

- **Nothing you can see changes** — this release is groundwork: SDD Plan And Four Specs For Phase A Bidding Core. What it was for is recorded in [STATUS.md](./STATUS.md).

## [2.0.0] - 2026-08-13 · infra

- **The app is now EXPEDITOO, and it no longer calls itself an auction site.** The word "Auctions" is gone from the app title, from the name on your home screen when you install it, and from the shortcuts — because selling goods is no longer what this is for.
- **The old goods marketplace is still here for now.** This is the last full snapshot before it is taken out and replaced by transport jobs and driver bidding, kept deliberately so there is something to fall back to.
