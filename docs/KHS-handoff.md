# KHS (Kurdistan Health System): complete build handoff for Claude Code

Written 11 December 2026. This file holds every decision, every built screen and every open question from the KHS project so far. Build the app from it, push to GitHub, and deploy the server parts on Railway.

**How to read it**
- "DECIDED" means the owner (Bruce) asked for it. Build it.
- "PLAN" means the earlier technical plan recommended it. Follow it unless Bruce says otherwise.
- "GUESS" means nobody confirmed it. Build it so it is easy to change, and list it for Bruce.
- The design source files are in `design-source/` next to this file. They are reference designs (HTML for a design canvas, not runnable on their own). Reuse their layout, colours, copy, demo data and the translation dictionary in `Main.dc.html`.
- Bruce's own reference pictures are next to this file: `ref-02-health-id-card-gradient.jpg` (the header card he likes), `ref-03-profile-form.jpg` (the profile form he wants), `ref-04-translate-this-part.jpg` (a part he asked to be translated). `ref-01-header-reference-REJECTED.jpg` is a dark olive header he tried and then rejected. Do not copy it.

---

## 1. What KHS is

1. KHS = **Kurdistan Health System**. DECIDED.
2. A national health app for the **Kurdistan Region of Iraq**, modelled loosely on the UK NHS app but **not connected to the NHS** and not using any NHS branding. DECIDED (country = Kurdistan; "Region of Iraq" is our reading).
3. It is a **government system**. All KHS data goes to and belongs to the government. DECIDED. PLAN: KRG Ministry of Health owns it (GUESS which body exactly).
4. Two audiences: **patients** and **clinicians** (doctors, nurses and other staff). DECIDED.
5. Core features first: **appointment booking, prescriptions, health records**. DECIDED.
6. **Phone app first, then a website.** DECIDED.
7. Bruce wants it to look **very polished and professional, "the best app in the world"**. DECIDED.

## 2. Branding and look (DECIDED unless marked)

1. Use the **Kurdistan flag**: red, white and green stripes with the gold sun. A flag emblem sits beside the "KHS" wordmark and "Kurdistan Health System".
2. A thin red, white and green stripe runs along the top of the apps.
3. Colours used in the designs:
   - Primary green `#0B6B3A` (hover/dark `#08502B`, deeper `#0A5530`)
   - Emergency red `#C8102E`
   - Flag red `#ED2024`, flag green `#278E43`, sun gold `#FEBD11` / `#FDB913`
   - Text dark `#17211E`, muted `#5B6662` / `#56625C`, borders `#E3E8E5` / `#E6EBE8`, light green tint `#E3F1E8` / `#E6F2EA`
   - Patient home header gradient: teal `#276F5C` to blue `#2C5BB8` (Bruce called it "the bluish nice colour")
4. Fonts: **Plus Jakarta Sans** (headings), **Inter** (body), **Noto Sans Arabic** for Sorani and Arabic (PLAN also mentions Noto Naskh Arabic).
5. White cards with soft shadows, clean type, the selected bottom tab highlighted with a pill.
6. **Patient home header (exactly as Bruce settled it):** ONE box (not two) with the teal-to-blue gradient, KHS logo and flag, the "BL" avatar circle, "Good morning", the patient's name large ("Barz Luqman"), and chips for blood group (O+), main allergy (Penicillin) and KHS ID (KH-100234). **No date in the header.** A faint gold sun can sit in the background.
7. Bruce **rejected** a dark olive full redesign of the header. Keep the gradient header above.
8. Livelier touches Bruce kept: sections slide up one after another when the home opens, buttons press in slightly when tapped, the emergency card button is a red gradient with a pulsing dot, the background is a soft green-to-blue tint instead of flat grey, the "Your health" tiles have bold coloured icons with a soft glow.
9. Bruce had the "Health at a glance" row (blood pressure, cholesterol, blood sugar, next vaccine cards with sparklines) **removed**. Do not add it back. (We are not 100% sure he didn't mean the six tiles, see Open questions.)
10. Note: using the official flag in a government service may need Ministry approval.

## 3. Languages (DECIDED)

1. Four languages: **English, Kurdish Sorani (کوردی سۆرانی), Kurdish Kurmanji/Badini (Kurdî Kurmancî), Arabic (العربية)**.
2. Sorani and Arabic are **right-to-left**: the whole layout flips. Kurmanji is written in Latin script, left-to-right.
3. **Everything switches language**: every label and button, and also names of people, dates, times, hospitals, cities, doctors, medicines, lab results, record entries, booking steps and fees. Bruce was explicit: "the name, the date, hour, hospitals and everything".
4. In Sorani and Arabic, numbers use **Eastern Arabic digits** (١٥ not 15).
5. Language is chosen on the welcome flow and can be changed any time from the BL menu → Language.
6. The design's translations (in `design-source/Main.dc.html`, a `DICT` object plus a `localize()` helper) were written by Claude and **need native-speaker review**.
7. In the design, only the patient app and the welcome flow are translated. Sign-in, sign-up and the clinician app are still English. **In the real app, translate all of them.**
8. PLAN: use i18next; store names in Kurdish, Arabic and Latin spellings.

## 4. App opening flow (welcome) (DECIDED)

1. When the app opens for the first time, an **animated Kurdish doctor** appears: white coat and stethoscope over traditional Kurdish clothes, a red and black **jamadani** headscarf and a striped sash. He rises onto the screen, smiles, blinks and **waves**, with a speech bubble "سڵاو! Hello!". The KHS sun turns slowly behind him.
2. After about 4 seconds, the **"Choose your language"** screen appears (English, کوردی سۆرانی, Kurdî Kurmancî, العربية), with the doctor's face beside the title. Order is: hello first, then languages (Bruce's order).
3. **No Skip button** on the hello screen or the language screen.
4. Then a **slideshow** in the chosen language, about **6 seconds per slide**, auto-advancing **once** and stopping on the last slide (no loop). Slides: booking at any hospital, your full health record, the emergency card. Dots let the user jump between slides. Skip appears only on the slideshow.
5. On the slides the doctor **explains** (arm out with an open hand toward a topic badge, gentle movement, mouth moving as if talking). He **waves only on the first hello screen**.
6. **No audio, no narration, no speaker button.** Bruce removed all of it.
7. "Get started" goes to the patient sign-in. "I am a doctor or nurse" goes to the clinician sign-in. Both sign-in screens slide in with a short entry animation.
8. The doctor in the design is a simple drawing. A professional illustrator or animation file (for example Lottie) can replace it.

## 5. Two separate logins (DECIDED)

1. **Patients and clinicians have two separate login screens and two separate account types.** One login can never be both; a doctor who is also a patient has a separate patient account.
2. Patient sign-in: national ID or phone number + SMS one-time code (PLAN; the design shows this). Device biometrics to unlock later. "Create an account" link goes to registration.
3. Clinician sign-in: licence number + password + authenticator/security code (PLAN). Accounts are created by the facility admin after checking the licence.
4. PLAN: OpenID Connect (for example self-hosted Keycloak), short sessions, refresh tokens in the device secure store.

## 6. Registration by ID or passport scan (DECIDED)

1. To create a patient account, the person **must scan their Iraqi national ID card or passport**. The profile is filled from the document, exactly as printed.
2. Design flow: (1) choose document type; (2) camera frame with a moving green scan line, "Looking for your document…", then "Hold still, reading details…" (auto-capture or "Take photo"); (3) check details: a card with name and document number.
3. Details from the document are **locked**: full name, date of birth, gender, ID/passport number, place of birth, expiry date. They change only by scanning again or a staff check.
4. The person then adds phone, blood group, address, allergies, chronic conditions, emergency contact and **occupation**.
5. PLAN extras: phone number + SMS code first; read the MRZ and, where supported, the document chip over NFC; a **selfie matched to the document photo**; KHS issues a **KHS ID** (format like KH-100234); if the scan or face match fails, staff verify in person. Use an on-device ID SDK (for example Regula or Microblink; GUESS they support Iraqi cards). ID images are stored encrypted and deleted after verification; only extracted details and the match result are kept.
6. Consent ticks at sign-up (see section 9) and choosing a subscription plan (section 15) happen before "Pay … and create my account".

## 7. Splash after sign-in and Peshmerga salute (DECIDED)

1. After sign-in, a **Kurdistan animation of about 10 seconds** plays before home (Bruce said 5 s was too fast):
   - Scene 1: flag stripes sweep in, the golden sun grows and spins, "KHS" appears.
   - Scene 2: mountains rise at sunrise, "Welcome back, Barz" (the user's first name).
   - Scene 3: **Erbil Citadel** with a Kurdistan flag, "Your health, your Kurdistan".
   - A gold progress bar along the bottom. Tap anywhere to skip. Text follows the chosen language.
2. **Occupation** is a field in Profile and Registration, from a fixed list that includes **Peshmerga**.
3. If occupation is Peshmerga, **every time the app opens**, right after the splash, a **salute animation** plays: a Peshmerga in olive uniform with a Kurdistan flag shoulder patch raises his hand to salute beside a waving Kurdistan flag, then the text: **"Thank you very much. We are here today because of you."** (Bruce's wording; the design adds the heading "To our heroes, the Peshmerga."). About 9 seconds, tap to skip, translated into all four languages (Sorani example: "زۆر سوپاس. ئێمە ئەمڕۆ لێرەین بەهۆی ئێوەوە.").
4. PLAN: show it only once Peshmerga service is verified (GUESS: Ministry of Peshmerga Affairs card scanned like the ID, or staff check), and add a setting to turn it off for privacy.

## 8. Patient app screens (as designed in `Main.dc.html`)

**Bottom tabs:** Home, Appointments, Prescriptions, Messages (with red unread badge), Record.

**Home (top to bottom):**
1. Gradient header (section 2.6) with the BL avatar.
2. A "managing" banner when a parent has switched to a child (section 11).
3. **Emergency row:** a large red **SOS "Call an ambulance"** button beside a smaller **Emergency card** button.
4. Next appointment card.
5. **"Your health"** 3×2 tiles, each with its own colour and icon: **Prescriptions, Appointments, Test results, Vaccinations, Health conditions, Documents**. Prescriptions and Appointments open their tabs; Test results, Vaccinations and Documents open those record sections; Health conditions opens Past medical history (current and past conditions).
6. Quick action tiles below (kept; Bruce has not asked to remove them).

**BL avatar menu:** header with the user's name and KHS ID; **Family** list (switch profile; Add a child); **Profile**; **Language**; **Subscription**; **Privacy and policies**; **Sign out**. Tapping outside closes it.

**Profile (editable form like `ref-03-profile-form.jpg`):** full name, date of birth, gender, phone, blood group, national/KHS ID, address, allergies, chronic conditions, emergency contact, occupation, Save. Name, date of birth and ID are locked (from the scanned document).

**Emergency card:** full name, KHS/national ID, blood type, allergies, conditions, current medicines, emergency contact, and a **QR code for paramedics**. PLAN: readable offline from the lock screen or QR even with no signal.

**Demo data used in the designs (all made up):**
- Patient Barz Luqman, KHS ID KH-100234, blood O+, allergy Penicillin, occupation Teacher by default. Their doctor: Dr Hemin Karim. Specialist: Dr Rebaz Omer, cardiology.
- Children: Lana Barz (daughter, 9, KH-100871), Aram Barz (son, 5, KH-101342).
- Clinician app doctor: Dr Barz Luqman, Ronaki Health Centre, Erbil.
- Medicines: Amlodipine 5mg, Atorvastatin 20mg, Salbutamol 100mcg inhaler; Vitamin D bought without prescription.
- Facilities (12): Public: Ronaki Health Centre (Erbil), Nishtiman Teaching Hospital (Erbil), Azmar General Hospital (Sulaymaniyah), Shar Polyclinic (specialist, Erbil), Zheen Family Clinic (Duhok), Roj Children's Clinic (Sulaymaniyah). Private: Kani Private Hospital (Erbil), Dilan Specialist Clinics (Duhok), Hawar Medical Centre (Sulaymaniyah), Ronahi Eye Clinic (Erbil), Bawan Dental Clinic (Erbil), Nazdar Women's Health Clinic (Duhok). Pharmacy: Shifa Pharmacy.

## 9. Privacy, cookies and consent (DECIDED: follow Iraqi and KRG law; a local lawyer must review)

1. **"Your privacy at KHS" sheet** on first open of the patient app: Essential (always on, locked), Preferences (off), Anonymous statistics (off); buttons "Accept all" and "Save my choices", plus a policy link. **It shows only once per device**; the choice is remembered. Choices can be changed later under BL menu → Privacy and policies → Cookie policy.
2. **Privacy and policies page** (BL menu), in all four languages, with sections: Privacy policy, Cookie policy, Health data consent, Terms of use, Your rights, Laws we follow. Includes "Download my data". **No "Close my account"** (removed, see 10).
3. Sign-up consent: the design has 3 required + 1 optional tick: (a) terms and privacy policy, including that the data is held by the government and the account is permanent; (b) hospitals, clinics and pharmacies treating me can see my record; (c) the details from my document are mine and correct; optional (d) anonymous use of data to improve services. PLAN version has five ticks: terms+privacy+permanent account (required), clinicians can see my record (required), ID and selfie scan (required), SMS/notification reminders (optional), anonymous analytics (optional). Ticks start empty; store each with date and policy version; optional ones can be withdrawn.
4. Laws cited: Iraqi Constitution Article 17 (privacy); Penal Code No. 111 of 1969, Articles 437–438 (professional secrets, private life; GUESS exact articles); KRG Law No. 6 of 2008 (misuse of communication devices, disclosing personal info/photos is a crime); Electronic Signature and Electronic Transactions Law No. 78 of 2012 (online consent is valid); Central Bank of Iraq E-Payment Services Regulation No. 2 of 2024 (payment providers); Consumer Protection Law No. 1 of 2010 (GUESS). Iraq has **no data protection law or cookie law in force**; a draft Personal Data Protection Law is in parliament. Use GDPR-level practice as the baseline.
5. PLAN: nine written policies: privacy; medical confidentiality and data sharing; patient terms; clinician/facility terms; ID verification notice; messaging and remote care terms ("not for emergencies, call 122"); payment and refund; cookie policy (website; phone app uses no tracking); data retention.

## 10. Government data and permanent accounts (DECIDED)

1. **All data goes to the government.** Policy text says KHS is run by the Kurdistan Regional Government and data is held by the Ministry of Health on government servers (KRG MoH is our reading).
2. **Patients cannot close or delete their account.** It is a permanent government health record. They can still view, download and correct their data.
3. PLAN: production hosting in a **government data centre in the Kurdistan Region**, with a second government site for backup. Public and private facilities record directly into KHS.
4. Lawyer points (PLAN): tell patients plainly before registering; let them see who opened their record; let them lock app sign-in (lost phone) without closing the record; still delete ID images after verification; compulsory registration is a Ministry decision.

## 11. Family accounts (DECIDED)

1. A parent links their children so they are saved in the parent's app.
2. BL menu → Family list (the parent and each child). Tapping a child switches the app: header shows the child's name, initials, blood group, allergies and KHS ID; a banner "You are managing Lana Barz's account" with "Switch back"; the next appointment shows the child's.
3. "Add a child": scan the child's national ID or birth certificate. Children are managed until **18**, then get their own login.
4. In the design, the record, prescriptions and emergency card still show the parent's data when a child is selected. **In the real app, each child has their own full record and emergency card.**
5. PLAN: KHS checks the parent's name against the father's/mother's name on the child's document; guardians and carers of elderly relatives are checked by staff; both parents can be linked; required tick "I confirm I am this child's parent or legal guardian"; each child has their own KHS ID and permanent record; access ends at 18.

## 12. Appointment booking (DECIDED: public AND private hospitals and clinics)

1. Step 1: **Public / Private** toggle, then **All / Hospitals / Clinics** filter, then pick the facility (shows type and city).
2. Step 2: service: General doctor, Specialist (no referral needed, GUESS), Lab test, Imaging, Video consultation (private).
3. Step 3: day and time. Week runs Sunday to Thursday (GUESS).
4. Confirm: shows the fee (`[FEE] IQD` placeholder) and **"How would you like to pay?"**: **Pay now by card** (saved Visa ending 4821, saved Mastercard ending 3307, "Add a Visa or Mastercard" goes to the bank's/gateway's secure page) or **Pay at reception**. Paying by card changes the button to "Pay [FEE] IQD and book" and the confirmation shows "Paid by card".
5. Cancel a booking with a confirm step.
6. Dates in day/month order; phone numbers +964.

## 13. Payments (DECIDED: any Visa or Mastercard in the app)

1. PLAN: use a **payment gateway licensed in Iraq** (candidates: **Areeba-Iraq**, **PayTabs** Iraq). The card form is the gateway's hosted page or SDK. **KHS never sees or stores card numbers**; keep only the gateway reference, card brand and last 4 digits (PCI SAQ A).
2. Money for appointments goes to each private facility's account. Refunds follow each facility's cancellation rules.
3. The design is a **mock only**: do not build a real card number form.

## 14. Prescriptions

1. Patient picks repeat medicines and sends a request; status moves to waiting for doctor approval (design).
2. Renewed by the doctor who prescribed it (GUESS), collected at the patient's chosen pharmacy (design: Erbil pharmacy).
3. Clinician app: prescription requests queue with Approve, Decline and Undo.
4. PLAN: medication list, repeat requests, approval queue, pharmacy nomination and status tracking; pharmacies use a simple KHS web screen at first.

## 15. Subscription (DECIDED: 500 IQD a month or 5,000 IQD a year)

1. Using the app requires a subscription: **500 IQD/month** or **5,000 IQD/year**.
2. Sign-up: a plan must be chosen before "Pay … and create my account".
3. BL menu → **Subscription**: current plan, renewal date (demo: renews 10/12/2027), switch plan, pay with saved Visa/Mastercard, payment history.
4. PLAN: auto-renew on the same card, reminder 3 days before, 7-day grace period, then limited mode. Subscription record: plan, start, renews_on, status (active, grace, lapsed, exempt).
5. GUESSES (not confirmed): SOS and the emergency card stay free without a subscription; children on a parent's account are covered by the parent's plan; yearly labelled "save 1,000 IQD / two months free".
6. Risks: card fees may eat a lot of 500 IQD; **Apple and Google may require their own in-app purchase** (15–30% fee) for a subscription that unlocks app features. Check before launch.

## 16. Messaging and clinician contact (DECIDED)

1. **Messages tab in both apps**, with an unread badge.
2. **Patients message the clinic, hospital or pharmacy, not an individual doctor.** Design chats: Ronaki Health Centre, Kani Private Hospital (heart clinic), Shifa Pharmacy, and KHS reminders (cannot reply). A notice says messages are not for emergencies, call 122.
3. Clinician replies go out **in the clinic's name** ("Sent as Ronaki Health Centre").
4. **Clinicians can contact patients**: on a patient's record, **Call**, **Message** (in-app + SMS, quick replies like "Your results are ready") and **Video** (sends a video call invite).
5. PLAN: each conversation lives in the facility's shared inbox; staff assign it to a department or person; replies show facility name and staff role; facilities may start conversations only with patients they treated or booked; push notifications say only "New message from [facility]", never content; messages are part of the record and audited.

## 17. Health record (DECIDED: patients see every section)

Must hold: **full name, ID, blood type, allergies, visits, emergency card, prescriptions, lab results, investigations, past diseases (past medical history), imaging, past surgical history, drug history, social history**. The design also has family history, vaccinations and documents/letters.

Design sections (patient and clinician see the same): profile (blood type and ID) + Visits, Past medical history, Past surgical history, Drug history (current, past, bought without prescription), Social history (work, home, smoking, hookah/nargila, alcohol, exercise), Family history, Allergies (with severity), Lab results, Investigations, Imaging, Vaccinations, Letters/Documents.

Clinicians: "Add entry" on every section and "Add a consultation note"; a notice says **patients can read every note**.

PLAN data model (FHIR R4 shaped, every table has id UUID, created_at, updated_at, created_by; record entries append-only, corrections supersede):
- User (account_type patient|clinician, phone, email, auth_provider_id, status)
- Patient (khs_id, full_name in Kurdish/Arabic/Latin, date_of_birth, sex, nationality [locked], blood_type, governorate, address, phone, preferred_language, photo, occupation, occupation_verified, peshmerga_greeting_on)
- IdentityDocument (type, number, issuing_country, issue/expiry dates, printed name and DOB, MRZ, chip data, encrypted scans, selfie match score, verification_status, verified_at/by)
- EmergencyCard (blood_type, severe allergies, chronic conditions, current medicines, emergency contacts, organ donor, QR, last_reviewed)
- FamilyLink (child patient_id, guardian_patient_id, relationship, proof_document, verification_status, scope, ends_at)
- Facility (name, type: public/private hospital/clinic, pharmacy, lab, imaging centre; sector; governorate; address; opening_hours; departments; payout account)
- Clinician (full_name, registration_number, specialty, role doctor/nurse/pharmacist/lab/radiology, languages) linked to many facilities
- AvailabilitySlot (clinician, facility, department, start, end, type in person/phone/video, fee IQD for private, status)
- Appointment (patient, slot, reason, status pending payment/booked/cancelled/attended/no-show, cancel_reason)
- Payment (patient, facility, purpose subscription/appointment/investigation/prescription, amount, currency IQD, provider_reference, card brand + last 4, status, paid_at, refund_reason)
- Subscription (plan, start, renews_on, status)
- Conversation (patient, facility, assigned department/staff, topic, linked visit/appointment, status, opened_by) and Message (sender, body, encrypted attachments, sent_at, read_at)
- Visit (facility, clinician, type outpatient/emergency/admission, date, complaint, examination, diagnosis, notes, outcome)
- PastMedicalHistory (condition, ICD-10 code, status, onset/resolved dates); PastSurgicalHistory (operation, date, facility, surgeon, complications); DrugHistory (medication, dose, frequency, dates, reason, source: KHS/elsewhere/OTC/herbal, still_taking); SocialHistory (smoking, alcohol, substances, occupation, marital status, living situation, exercise); Allergy (substance, reaction, severity)
- Medication (code mapped to WHO ATC, name_en, name_ar, form, strength); Prescription (prescriber, visit, items, status issued/dispensed/cancelled, pharmacy, repeats_left)
- InvestigationOrder (kind lab/imaging/other, test, priority, status); LabResult (LOINC code, value, unit, reference range, flag, report PDF); ImagingStudy (modality, body part, DICOM study UID, image count, size, archive location, viewable_in_3d, radiologist report)
- Immunisation, FamilyHistory, Document; AuditEvent (actor, action, resource, patient, ip, timestamp, reason) for every read and write.

## 18. Imaging, PACS and 3D (DECIDED: images stored to view in 3D; "a good PACS")

1. Design: Record → Imaging → "Open in PACS viewer": dark viewer with **Axial / Coronal / 3D volume** series, slice slider, **Soft tissue / Lung / Bone** window presets, zoom, measure ruler, radiology report, DICOM-style corner overlays. The design scans are drawn placeholders.
2. Bruce said **stop fetching outside "real" scan images**. Do not download or embed images from the web. Use your own placeholders or real DICOM from the PACS.
3. PLAN: store full **DICOM**, not just reports. 3D only for **CT, MRI, PET/PET-CT and cone-beam CT**; X-ray, mammogram and standard ultrasound are flat.
4. PLAN PACS: **dcm4chee Archive 5** as the central archive, a small **Orthanc** gateway at each hospital/imaging centre (buffers scans if the link drops), and the **OHIF** viewer (MIT) inside the app and website. All open source, vendor-neutral, no per-scan fees. Big studies render on the server and stream to phones. Rough storage: ~90 TB a year plus the same for backup (GUESS).
5. Check first whether the Ministry's May 2026 region-wide digital hospital system already includes a PACS.

## 19. Emergency SOS (DECIDED)

1. A red **SOS "Call an ambulance"** button on home, next to the Emergency card button.
2. Design flow: 5-second countdown with **Cancel / Send now** → "Help is on the way": map (demo: Ankawa, Erbil) with an ambulance moving from Nishtiman Teaching Hospital (3.2 km), ETA counting down, steps (location shared, hospital took the call, ambulance on the way, emergency card sent, emergency contact told by SMS), buttons **Call 122**, **Call the hospital**, and **"I am safe, cancel"** with a confirm.
3. PLAN: the alert goes to the **122 dispatch centre** (not straight to a hospital), which sends the nearest free ambulance and alerts the receiving hospital. Send GPS (updated every 30 s), name, KHS ID, phone and the emergency card. "For me" or "for a family member". Location permission asked the first time, "while using the app" is enough, shared only during an emergency. With no data: SMS with coordinates, then a normal call to 122. Cancel within 10 s; misuse handled by terms, never by blocking the button. **Always free.**
4. Needs agreement from the Ministry of Health and each governorate's emergency service. Erbil already runs 122 dispatch with one-tap GPS (launched November 2025).
5. Design is a mock. The real alert needs that agreement and a dispatch screen.

## 20. Clinician app (as designed in `Clinician.dc.html`)

1. Header: "KHS clinician app", flag, "Dr Barz Luqman · Ronaki Health Centre, Erbil".
2. **Clinic list** (today's schedule) with counts; search patients by name or date of birth.
3. **Patient record** with the same sections as the patient app, "Add entry" on each, consultation notes, and **Call / Message / Video**.
4. **My availability**: a week grid; tap a slot to open or block it; open slots can be booked by patients; "Add a clinic session".
5. **Prescription requests** to review: Approve, Decline, Undo.
6. **Messages** tab: patient messages; tapping opens the record with the reply box; sent as the clinic.
7. PLAN roles: patient, proxy, receptionist, doctor/nurse, pharmacist, lab/radiology, facility admin. Clinicians see a record only with a care relationship (appointment/visit) or patient permission; **break-glass** emergency access with a reason, patient notified; every read audited; Ministry staff see anonymised statistics only (GUESS). Clinician portal is web-first in the plan.

## 21. Recommended tech stack (PLAN, not confirmed by Bruce)

1. **One TypeScript codebase with Expo (React Native) + Expo Router** for iOS, Android and the website (Expo SDK 58+). Android first (GUESS). Over-the-air fixes with EAS Update.
2. **API: Node.js + NestJS**, REST + OpenAPI.
3. **Database: PostgreSQL** with row-level security, encryption at rest, audit tables.
4. Clinical data shaped as **FHIR R4** resources so KHS can later join the KRG Ministry of Health's planned unified health record (announced November 2026).
5. Auth: OpenID Connect (Keycloak), SMS OTP for patients, password + TOTP for clinicians, biometrics on device.
6. Files: object storage with per-file encryption and short-lived signed URLs; imaging in the PACS (section 18).
7. Notifications: Expo push + SMS through a local provider; no health detail in any notification, SMS, email, log or analytics.
8. Offline: cache appointments, medicines, recent records and the emergency card on the device, encrypted.
9. Security: TLS 1.2+, MFA, role + care-relationship checks in the API and again in the database, append-only audit log, dependency scanning in CI, penetration test before launch, WCAG 2.2 AA including RTL and large text.

## 22. Build phases (PLAN, about 9–12 months with 3–4 developers, GUESS)

1. **Foundations (6–8 weeks):** repo, CI, hosting, database, the two separate logins, ID/passport registration, four languages with RTL, core tables, roles, audit log; start legal review and Ministry contact.
2. **Booking, payments, messaging (8–10 weeks):** facility directory (public and private), search by specialty and city, availability and fees, book/cancel, Visa/Mastercard with refunds, subscription, patient-to-facility messaging with shared inbox, reminders, staff schedule view on web.
3. **Prescriptions (6–8 weeks).**
4. **Health records (10–12 weeks):** emergency card + QR, SOS linked to 122, all history sections, investigations, labs, imaging archive and 3D viewer, clinician/lab/radiology entry, patient view, family/proxy access.
5. **Website and hardening (6–8 weeks):** patient website from the same codebase, accessibility audit, penetration test, Ministry approval, pilot with one clinic in Erbil or Sulaymaniyah (GUESS).

**Suggested first milestone for Claude Code:** a working Expo app that reproduces the designed screens (welcome → language → slides → sign-in/registration → splash → Peshmerga salute → home with all tabs, BL menu, family, profile, privacy, subscription, SOS mock, PACS mock viewer, clinician app) in all four languages with RTL, backed by the NestJS API and Postgres with the demo data in section 8. Then replace mocks phase by phase.

## 23. GitHub → Railway setup (new; suggested)

**Important:** Railway is fine for development, demos and a pilot with **made-up data only**. Bruce decided all KHS data belongs to the government, and the plan puts real patient data in a **government data centre in the Kurdistan Region**. Do not put real patient data on Railway without Bruce and the Ministry agreeing.

**Repo layout (monorepo, pnpm workspaces or Turborepo):**
```
khs/
  apps/
    mobile/        Expo + Expo Router app (patient + clinician routes; also builds the website)
    api/           NestJS API (REST + OpenAPI), Prisma or TypeORM, migrations, seed with demo data
  packages/
    i18n/          en, ckb (Sorani), kmr (Kurmanji), ar dictionaries + digit/date/name localisers
    shared/        types, FHIR mappings, validation schemas, design tokens (colours, fonts)
    ui/            shared components (header, tiles, cards, flag emblem, animations)
  design-source/   the *.dc.html reference designs from this handoff
  docs/KHS-handoff.md
```

**Railway services:**
1. `api`: NestJS, root `apps/api`, start `node dist/main.js`, runs migrations on deploy, health check `/health`.
2. `web`: Expo web export of `apps/mobile` (`npx expo export --platform web`), served as a static site or with Expo's server output.
3. `postgres`: Railway PostgreSQL plugin.
4. `redis`: Railway Redis for OTP rate limits, queues (reminders, renewals) and sessions.
5. Optional `keycloak`: Docker image, if using Keycloak for OIDC (or start with auth inside NestJS and move later).
6. Optional `orthanc`: Docker image `orthancteam/orthanc` with DICOMweb on, for a dev PACS with test data; OHIF can be served from `web`.
7. File storage: a Railway storage bucket or any S3-compatible store for documents (encrypted, signed URLs).

**Environment variables (names are suggestions):**
- `DATABASE_URL`, `REDIS_URL`
- `JWT_SECRET`, `JWT_REFRESH_SECRET` (or `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`)
- `SMS_PROVIDER`, `SMS_API_KEY`, `SMS_SENDER_ID` (local Iraqi provider)
- `PAYMENT_GATEWAY` (areeba|paytabs), `PAYMENT_PROFILE_ID`, `PAYMENT_SERVER_KEY`, `PAYMENT_WEBHOOK_SECRET`, `PAYMENT_RETURN_URL`
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `FILE_ENCRYPTION_KEY`
- `DICOMWEB_URL`, `PACS_USERNAME`, `PACS_PASSWORD`
- `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_DEFAULT_LANGUAGE` (en), `EXPO_ACCESS_TOKEN` (for EAS)
- `SUBSCRIPTION_MONTHLY_IQD=500`, `SUBSCRIPTION_YEARLY_IQD=5000`, `SUBSCRIPTION_GRACE_DAYS=7`
- `EMERGENCY_NUMBER=122`, `DISPATCH_WEBHOOK_URL` (later)
- `CORS_ORIGINS`, `NODE_ENV`, `LOG_LEVEL`

**Phone app builds are separate from Railway.** Railway hosts the API, the website and services. The iOS and Android apps are built with **EAS Build** (Expo) and submitted to the App Store and Google Play with **EAS Submit**. That needs an Apple Developer account, a Google Play developer account and an Expo account. Test on phones earlier with Expo Go or EAS internal builds pointing at the Railway API URL.

## 24. Things Bruce changed his mind on (do not bring back)

1. Dark olive full-reference home header: rejected; keep the one gradient box.
2. Two boxes on the home header: merged into one.
3. Date in the header: removed.
4. Welcome narration/voice and speaker button: removed entirely.
5. Skip on the hello and language screens: removed.
6. Doctor waving on every slide: now explains; waves only on hello.
7. "Close my account": removed; accounts are permanent.
8. Patient chats with individual doctors: changed to chats with the clinic/hospital/pharmacy.
9. "Health at a glance" cards: removed.
10. Fetching real scan images from the web: stopped.

## 25. Open questions and unconfirmed assumptions (ask Bruce)

1. Kurdistan = Kurdistan Region of Iraq? (assumed)
2. Which body owns and runs the data and servers: KRG Ministry of Health, the KRG Department of IT, the federal Iraqi Ministry, or another? Must data stay inside Iraq? (Plan assumes a KRG government data centre.)
3. Which government staff, apart from treating clinicians, may see named records?
4. Language priority: which of the four comes first? Native-speaker review of all translations.
5. Pilot city and which hospitals/clinics.
6. **Subscription:** what still works when it lapses (recommended: emergency card, SOS, own record and facility messages stay free; decision card still unanswered); does one plan cover linked children; who is exempt (children, Peshmerga, elderly, welfare); can a compulsory government system charge; App Store / Google Play billing rules.
7. Does KHS take a fee or commission on appointment payments, or does all money go to the facility?
8. Which payment gateway (Areeba-Iraq or PayTabs)?
9. Peshmerga: what proof of service counts? Should the greeting be switchable off?
10. Family: should each child have their own record and emergency card in the app (we assume yes)? Can teenagers keep some visits private from parents? Separated parents and court orders?
11. Video consultations in the first version?
12. Did Bruce mean the "Health at a glance" cards or the six "Your health" tiles when he said "remove the health tiles"? (We removed Health at a glance.)
13. Booking assumptions: no referral needed; Sunday–Thursday week; real fees per facility.
14. Prescription renewal by the prescribing doctor only?
15. Login details: patient = national ID or phone + SMS; doctor = licence + password + authenticator. Confirm.
16. Does the Ministry's May 2026 digital hospital system already have a PACS?
17. 122 dispatch integration: Ministry and governorate agreement needed; Sulaymaniyah, Duhok and Halabja may differ.
18. Team size, budget, and a licensed doctor as clinical safety lead.
19. Legal: an Iraqi/Erbil lawyer must review every policy, consent wording, permanent accounts and charging for a government system. Ministry licence for booking and prescriptions. Approval to use the flag.
20. A professional illustrator/animator for the Kurdish doctor, splash and Peshmerga salute.

## 26. Source links (for reference)

- Clickable screen designs (canvas): https://claude.ai/artifact/QGK9foUKKPuNHRyMmHGHCC (source copied into `design-source/`)
- Technical plan doc: https://claude.ai/artifact/BLnJYMMRAGCB7yePpYqk2W (its content is folded into this file)
- Expo SDK 58: https://expo.dev/changelog/sdk-58.md
- OHIF viewer: https://github.com/OHIF/Viewers · dcm4chee: https://web.dcm4che.org/dcm4chee-arc-light
- Erbil 122 dispatch app: https://www.kurdistan24.net/en/story/874579
- KRG unified health record announcement: https://www.kurdistan24.net/en/story/954366
- KRG digital hospital system (May 2026): https://shafaq.com/en/Kurdistan/Kurdistan-unveils-first-Region-wide-digital-hospital-system
- KRG Law 6 of 2008: https://www.cjr.org/special_report/iraq-kurdistan-law-6.php
- CBI e-payment regulation 2024: https://www.iraqinews.com/iraq/iraq-new-fintech-regulation-2024-e-payment-law-analysis/
- Areeba via Byblos Bank Iraq: https://www.byblosbank.com/english/iraq/online-banking-iraq/online-payment-gateway · PayTabs Iraq: https://ai.paytabs.com/en/iraq-payment-gateway/
