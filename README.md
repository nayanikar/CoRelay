# CoRelay

Maya Chen's auto claims desk. There is no sign-in. The page opens as her desk on 3 Dec 2026.

The claim file, rule cards, decision policy, and answer key live in `docs/`. Code reads the claims and rule cards, sorts today's 11 tasks, and does not look up the answer key.

## Run

```bash
npm install
npm test
npm run dev
```

Open http://localhost:3000. Q-111 starts selected: the draft says the estimate is $9,200 and the file says $8,200, so the task stays in the attention pile.

Approve and Send back only change a label in the browser. Nothing is sent.

## Chat

`POST /api/chat` with `{ "message": "What pile is Q-111?" }`.

The reply always includes:

- Pile
- Reason
- Rule card IDs
- Due date
- Next step

Claim and task questions run the same checks as the desk. Rule questions cite the card ID. Requests to decide coverage, payment, denial, or settlement, or to give legal advice, are refused.

After a public https deploy, the PRISM link is `https://<host>/api/chat`. Upload the files in `docs/` to the PRISM Knowledge Base.
