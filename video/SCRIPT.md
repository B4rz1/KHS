# KHS presentation video: script for approval

**Audience:** ministers and health officials (not technical)
**Format:** 1920×1080, 30 fps, Sorani narration and Sorani captions, app screens in Sorani
**Length:** about **2:15** when read calmly (under the 2:30 limit)
**Look:** KHS logo colours (Zagros Green `#0F7B42`, Deep Forest `#0B4A2B`, Roj Gold `#FDB913` for the sun only, Mist `#F3F7F4`), Noto Kufi Arabic for Sorani, a quiet background-music track I write myself, smooth zooms on the part of the screen being described
**Label:** every app scene carries a "داتای نموونە · Demo data" badge. The demo citizen is **Bawar Luqman** (renamed in my local copy only); the demo doctor is **Dr Barz Luqman**.
**Not used:** the KRG eagle and the Ministry of Health emblem.

Every fact below comes from the KHS code or from you. The source is noted under each scene.

---

## Scene 1 · Opening (about 0:00–0:06)

**On screen:** the KHS vertical logo fades in on a Mist background, with a thin red-white-green stripe at the top (as in the app). Below it: "تەندروستی تۆ، کوردستانی تۆ".

**Part 1**
> KHS، سیستەمی تەندروستی کوردستان. تەندروستی تۆ، کوردستانی تۆ.

*KHS, the Kurdistan Health System. Your health, your Kurdistan.*

Source: the slogan is the app's own (`brand.slogan`).

---

## Scene 2 · The problem (about 0:06–0:17)

**On screen:** a headline, and four separate cards (hospital, clinic, pharmacy, lab) that don't connect. No numbers.

**Part 2**
> ئەمڕۆ زۆرجار زانیاریی نەخۆش لە نێوان نەخۆشخانە و کلینیک و دەرمانخانەکاندا پەرش و بڵاوە، و لەوانەیە پزیشک مێژووی تەندروستیی تەواوی نەخۆش نەبینێت.

*Today, patient information is often scattered across hospitals, clinics and pharmacies, and a doctor may not see the patient's full health history.*

Source: your wording. It states the problem KHS is built to solve ("joins every part of the health service on one shared record", README), not a measured figure.

---

## Scene 3 · What KHS is (about 0:17–0:33)

**On screen:** the four cards join to the KHS sun in the middle. Chips: نەخۆشخانەی گشتی · نەخۆشخانەی تایبەت · کلینیک · دەرمانخانە · تاقیگە · تیشک. Below them: مۆبایل · کۆمپیوتەر · کوردی · العربية · English.

**Part 3**
> KHS یەک سیستەمە بۆ نەخۆشخانە گشتی و تایبەتەکان و کلینیکەکان، لە سەرتاسەری هەرێمی کوردستان.

*KHS is one system for public and private hospitals and clinics, across the Kurdistan Region.*

**Part 4**
> بە KHS هەر هاووڵاتییەک یەک تۆماری تەندروستیی دەبێت، لە مۆبایل و کۆمپیوتەر، بە کوردی، عەرەبی و ئینگلیزی.

*With KHS, every citizen will have one health record, on phone and computer, in Kurdish, Arabic and English.*

Source: README (public and private facilities, pharmacies, labs, imaging; phones, tablets, web; three languages).

---

## Scene 4 · Citizen (about 0:33–0:44)

**On screen:** the real patient app in a phone frame, signed in as Bawar Luqman. Eyebrow "هاووڵاتی". Zooms: the home screen, then booking (public / private choice), then the health record, then the emergency card.

**Part 5**
> ئەوەی دەیبینن داتای نموونەیە. بەوار لە مۆبایلەکەیەوە کات دەگرێت، ڕەچەتە و ئەنجامی پشکنینەکانی دەبینێت، و کارتی فریاکەوتنی هەمیشە ئامادەیە.

*What you see is demo data. From the phone, Bawar books appointments, sees prescriptions and test results, and the emergency card is always ready.*

Source: patient app screens `/patient`, `/patient/book`, `/patient/record`, `/patient/emergency-card`.

---

## Scene 5 · Doctor (about 0:44–0:55)

**On screen:** the clinician portal in a browser frame, signed in as Dr Barz Luqman (Ronaki Health Centre). Eyebrow "پزیشک". The doctor opens Bawar's record; zoom on the red penicillin allergy alert; then the prescription and test-request forms.

**Part 6**
> د. بەرز تۆماری نەخۆشەکە دەکاتەوە و هەستیاریی پەنسلین یەکسەر دەبینێت. ڕەچەتەی ئەلیکترۆنی دەنووسێت، داوای پشکنین دەکات و نەخۆش ڕەوانە دەکات.

*Dr Barz opens the patient's record and sees the penicillin allergy at once. The doctor writes an electronic prescription, orders tests and refers the patient.*

Source: clinician patient page (allergy alert, action tiles), orders module (prescriptions, lab requests, referrals).

---

## Scene 6 · Hospital (about 0:55–1:05)

**On screen:** Rizgary hospital's emergency department board in a browser frame. Eyebrow "نەخۆشخانە". Zoom on the triage column, then the wards-and-beds map.

**Part 7**
> لە نەخۆشخانەدا، بەشی فریاکەوتن نەخۆشەکان بە پێنج ئاست پۆلێن دەکات، و هۆڵ و جێگاکان لە یەک شاشەدان.

*In hospital, the emergency department sorts patients on five levels, and wards and beds are on one screen.*

Source: README ("5-level triage"; "wards and beds: bed map, admissions, bed moves").

---

## Scene 7 · Ministry (about 1:05–1:16)

**On screen:** the Ministry portal in a browser frame. Eyebrow "وەزارەتی تەندروستی". The overview, then the governorate tabs (هەولێر is tapped), then the medicine register with a recalled batch.

**Part 8**
> وەزارەتی تەندروستی وێنەیەکی زیندووی هەموو هەرێم و هەر پارێزگایەک دەبینێت. ئەگەر وەجبەیەکی دەرمان بکشێنرێتەوە، لە دەرمانخانەکاندا یەکسەر نیشان دەکرێت.

*The Ministry of Health sees a live picture of the whole region and each governorate. If a batch of medicine is recalled, it is flagged in pharmacies at once.*

Source: README (Ministry overview per governorate; "recalled batches flagged at once"), `ministry.service.ts` (recalls show in pharmacy stock at once).

Note: the dashboard figures are demo numbers next to real public hospital names, so the badge says "Demo data" and the narration quotes no figures.

---

## Scene 8 · How patient data is protected (about 1:16–1:37)

**On screen:** the patient's "who can see my record" page in the phone frame. On the right, cards appear one by one:
- چوونەژوورەوە: هاووڵاتی بە ژمارەی ناسنامە و کۆدی SMS · کارمەند بە مۆڵەت، وشەی نهێنی و کۆدی ئەپی ناسینەوە
- پەیوەندیی چارەسەری: تەنها پزیشک و پەرستاری چارەسەرکار
- دەستگەیشتنی فریاکەوتن: هۆکار پێویستە · ٢٤ کاتژمێر · نەخۆش دەیبینێت
- هەموو کردنەوەیەک دەنووسرێتەوە · وەزارەت تۆماری نەخۆش ناکاتەوە

**Part 9**
> تەنها ئەو پزیشک و پەرستارانەی نەخۆشەکە چارەسەر دەکەن، دەتوانن تۆمارەکەی بکەنەوە.

*Only the doctors and nurses treating the patient can open the record.*

**Part 10**
> لە باری فریاکەوتندا دەبێت هۆکار بنووسن، و دەستگەیشتنەکە تەنها ٢٤ کاتژمێر دەخایەنێت.

*In an emergency they must write a reason, and the access lasts only 24 hours.*

**Part 11**
> هەموو کردنەوەیەکی تۆمار دەنووسرێتەوە، و هاووڵاتی دەبینێت کێ تۆمارەکەی کردۆتەوە. وەزارەت ناتوانێت تۆماری تەندروستیی نەخۆش بکاتەوە.

*Every opening of a record is logged, and the citizen sees who opened it. The Ministry cannot open patients' health records.*

Source: `access.policy.ts` (emergency access 24 hours; patients see openings for 365 days), `staff-role.guard.ts` (only doctors and nurses open records), `clinician.dto.ts` (a reason is required), `audit.service.ts` (every access logged), `auth.service.ts` (SMS code; licence, password and authenticator code).

Correction to my earlier summary: the Ministry's disease-report screen does show named patients for notifiable diseases. So the narration says the Ministry **cannot open health records** rather than "sees statistics only", and that screen is not shown.

---

## Scene 9 · Proposed rollout and our request (about 1:37–2:10)

**On screen:** "پلانی پێشنیارکراو" (Proposed plan). A line of five phases; phase 1 is marked "تاقیکردنەوە · هەولێر" with "بەروار: پێکەوە دیاری دەکرێت" (date to be agreed). Phases 2–5 show numbers only (no agreed names). Beside it: "نزیکەی ٩–١٢ مانگ · ٣–٤ گەشەپێدەر". Then three request cards, numbered ١ ٢ ٣. Then two smaller lines for hosting and budget.

**Part 12**
> پلانی پێشنیارکراومان پێنج قۆناغە، بۆ نزیکەی ٩ تا ١٢ مانگ، بە ٣ تا ٤ گەشەپێدەر. بە تاقیکردنەوەیەک لە یەک کلینیک یان نەخۆشخانە لە هەولێر دەست پێدەکەین، و بەروارەکەی پێکەوە دیاری دەکەین.

*Our proposed plan has five phases over about 9 to 12 months, with 3 to 4 developers. We start with a pilot at one clinic or hospital in Erbil, on a date we agree together.*

**Part 13**
> داوامان لە حکومەت سێ شتە: ڕەزامەندی بۆ تاقیکردنەوەکە، کەسێکی دیاریکراو بۆ پەیوەندی، و ڕێککەوتنێک بۆ پاراستنی داتا.

*We ask the government for three things: approval for the pilot, a named contact person, and a data-protection agreement.*

**Part 14**
> شوێنی هەڵگرتنی داتا لەگەڵ حکومەت ڕێک دەخرێت، و بودجە دوای تاقیکردنەوەکە گفتوگۆی لەسەر دەکرێت.

*Where the data is hosted will be agreed with the government, and the budget will be discussed after the pilot.*

Source: you.

---

## Scene 10 · Closing (about 2:10–2:16)

**On screen:** the KHS horizontal logo, the slogan, and the contact block:
**[name] · [title] · [email] · [phone] · [website]**  ← waiting for your details; filled in before the final render

**Part 15**
> KHS. تەندروستی تۆ، کوردستانی تۆ. سوپاس.

*KHS. Your health, your Kurdistan. Thank you.*

---

## Timing estimate

| Scene | Parts | Words | Estimate |
|---|---|---|---|
| 1 Opening | 1 | 8 | 0:06 |
| 2 Problem | 2 | 20 | 0:11 |
| 3 What KHS is | 3–4 | 29 | 0:16 |
| 4 Citizen | 5 | 19 | 0:11 |
| 5 Doctor | 6 | 20 | 0:11 |
| 6 Hospital | 7 | 17 | 0:10 |
| 7 Ministry | 8 | 19 | 0:11 |
| 8 Data protection | 9–11 | 39 | 0:21 |
| 9 Plan and request | 12–14 | 62 | 0:33 |
| 10 Closing | 15 | 6 | 0:06 |
| **Total** | 15 | 239 | **about 2:16** |

Estimated at a calm Sorani pace of about 2 words a second, plus short pauses between scenes. The final timing follows your recordings: each scene is cut to its audio.

## How to record the 15 parts

- One audio file per part, named `01`, `02` … `15` (any format: phone voice memo, .m4a, .mp3 or .wav).
- A quiet room, phone about a hand's width from your mouth, a calm pace.
- Leave about one second of silence before and after each part. I trim it.
- If you change any wording while reading, send me the new text too, so the captions match your voice exactly.

## Recording plan for the app (for me)

- Local copy of KHS in demo mode, made-up data only, app language set to Sorani.
- Citizen and data-protection scenes: phone size (390×844) in a phone frame. Doctor, hospital and Ministry scenes: desktop size (1280×800) in a browser frame.
- Each scene signs in with its own demo account: patient `KH-100234` (Bawar Luqman), doctor `KRG-MD-20417` (Dr Barz Luqman), hospital doctor `KRG-MD-30115` (Rizgary emergency and wards), Ministry `KRG-MOH-00001`.
- Before release I check still frames for cut-off text, timing, anything that looks like real personal data, and music level.
