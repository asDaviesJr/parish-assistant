# Parish assistant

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
  C --> S
  V[Visitor question] --> G{Safety rules<br>lib/guard.js}
  G -- crisis, pastoral, payment --> F[Fixed reply]
  G -- booking or price --> I[Inquiry form] --> O[Office review]
  G -- question --> S[Keyword search<br>lib/search.js]
  S -- weak match --> U[I do not know + office contact]
  S -- good match --> M[Optional AI wording<br>lib/model.js]
  M -- new number or link found --> Q[Approved text as written]
  M -- facts match --> A[Answer + source link]
```

The pages and the assistant read the same content file, so they cannot disagree. Safety rules run before search, and safety replies never reach a model.

## Is there an AI model in it?

There is an optional wording step that calls Cloudflare Workers AI when `CF_ACCOUNT_ID` and `CF_API_TOKEN` are set. **It has been tested only with a stand-in model.** Without those settings the assistant quotes the approved text, and no AI model is used.

## Results, without a model

I wrote two sets of 40 new questions and scored each one before changing anything in response to it.

| Question set | Correct on the first run |
|---|---|
| First 40 | 30 of 40 |
| Second 40, after fixing the first set's misses | 30 of 40 |

The fixes did not carry over to new questions, which is the limit of keyword search. Two misses in the second set were messages from a person in crisis. Those patterns were widened, and every "I do not know" reply now also shows 911 and 988, because a pattern list will always miss some wording.

After those fixes `npm run score` prints a higher number for the second set. That number is not a fair test, since the rules were changed after seeing the questions.

Known misses: "My dad uses a walker, can he get in easily?" and "We just got engaged, what is the first step?" both get "I do not know". Loosening the match fixed the first one but made the assistant answer unrelated questions, so I kept the stricter rule.

## Limits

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
