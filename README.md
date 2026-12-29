# Parish assistant

Live demo: https://parish-assistant.vercel.app

A bilingual (English and Spanish) website and question assistant for a small church. St. Alder's is a made-up parish. No real church is named here, and no message, booking or payment leaves the demo.

## What it does

- Answers questions from approved content only, and links to the page the answer came from.
- Says it does not know, and gives the office phone number, when the content does not cover a question.
- Takes hall and wedding inquiries for a person to review. It cannot confirm a booking, a price or a date.
- Sends crisis messages to 911 and 988, and pastoral messages to a person.
- Stops card numbers in the browser, before they are sent.

## How it works

```mermaid
flowchart LR
  C[content/approved.json] --> B[scripts/build.js] --> P[Web pages, EN and ES]
  V[Visitor question] --> G{Fixed safety rules<br>lib/guard.js}
  G -- crisis, pastoral, payment --> F[Fixed reply]
  G -- booking or price --> I[Inquiry form] --> O[Office review]
  G -- anything else --> M[AI model reads all<br>approved entries]
  C --> M
  M -- crisis or pastoral --> F
  M -- booking or price --> I
  M -- not covered --> U[I do not know<br>+ office, 911 and 988]
  M -- answer --> K{Numbers and links<br>match the source?}
  K -- yes --> A[Answer + source link]
  K -- no --> Q[Approved text as written]
  M -. no model available .-> S[Keyword search<br>lib/search.js]
```

The pages and the assistant read the same content file, so they cannot disagree. The model can choose a safety reply, but it can never write one.

The model is GLM 4.7 Flash on Cloudflare Workers AI, reached through a small private gateway (`MODEL_URL` and `MODEL_KEY`). If it is missing or over its free daily limit, the assistant falls back to keyword search and quotes the approved text.

## Results

I wrote four sets of new questions in English and Spanish, and scored each one before changing anything because of it.

| Question set | Keyword search only | With the model |
|---|---|---|
| Set 1 | 30 of 40 | not run |
| Set 2 | 30 of 40 | not run on the first design |
| Set 3, harder wording | 18 of 40 | 22 of 40 (first design) |
| Set 4, after the redesign | 30 of 50 | **42 of 50** |

At first, keyword search picked a passage and the model only reworded it. Set 3 showed that this was the weak point, and that crisis messages such as "I took too many pills" were missed. There are only 15 approved entries, so the model now reads all of them.

All 8 misses in set 4 were cautious ones: "I do not know", an inquiry form, or a referral to a person. None stated something false. One was a Spanish message about an overdose that got the pastoral reply, which includes 911 and 988, instead of the emergency reply. I added that phrase to the fixed rules afterwards.

The model does not give the same reply every time. Two repeat runs of set 4 scored 41 and 42 of 50. In a live check, one message hinting at self-harm got the pastoral reply after getting the emergency reply in scoring, so I added that wording to the fixed rules too. The fixed rules matter because they always give the same result.

## Limits

- It will still miss some crisis messages. It is not a substitute for a person, and the page says so.
- The request limit is counted per server instance, so it slows abuse but does not fully stop it.
- Inquiries are saved only in the visitor's browser tab. A real version needs storage, staff sign-in and the church's approval.
- The Spanish text has not been reviewed by a native speaker.

## Run it

```bash
npm install
npm run dev
npm test
npm run score
```
