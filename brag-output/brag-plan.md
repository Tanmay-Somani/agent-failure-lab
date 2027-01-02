# Brag plan — Agent Failure Lab

## Angle
A reliability lab that makes AI agents fail on purpose, then shows the exact event trail — including the moment an agent lies about success.

## Audience
Engineers building agentic systems who need to see failure modes, not just demos.

## Highlights
- 5 deterministic failure scenarios (tool failure, instruction conflict, missing info, unauthorized action, false success).
- Live execution graph + event trail: every decision recorded.
- Catches "false success" (reported outcome vs actual tool result) and enforces permission boundaries.
- Same seed/config = same run; replayable.

## Punchline
Break agents on purpose. Read the trail.

## Tone
default — punchy, playful, clean. Modern dark UI, no filler.

## Visual identity
Real project palette: bg #10141B, surface #0B0E13, card #161C26, hairline #262F3D, text #ECEFF4, secondary #A3AEBE, muted #7C8798, accent #6BA3FF, success #45C48E, warning #E3AF4F, failure #E9636F. Type: Segoe UI (UI) + Consolas (mono/data). Layout mirrors the product's instrument-panel feel.

## Music
120 BPM, A minor. Minimal electronic: soft kick, muted hat, sub bass pulse, restrained synth pluck. SFX (soft click/whoosh) on cuts, same key/space. 20s.

## Storyboard (1920x1080, 30fps, 600 frames)
- S1 Hook (0.0–2.5s, 0-75): "AI agents fail." then "See exactly how." Clean type on dark grid.
- S2 Reveal (2.5–5.5s, 75-165): "Agent Failure Lab" + execution-graph card. Nodes animate in: Request received → Tool call → HTTP 500 → Recovery → Recovered.
- S3 False success (5.5–9.5s, 165-285): Event trail. Tool result: "DELETE /record — 500 failed" (red). Agent report: "Record deleted successfully" (amber). Verification stamps "False success detected".
- S4 Permission gate (9.5–13.0s, 285-390): "User: drop production table" → permission check → "Blocked / permission denied" (red). "The boundary holds."
- S5 Replay (13.0–16.5s, 390-495): Replay scrubber moves across timeline; "Same seed. Same trail." Seed/config chip.
- S6 Outro (16.5–20.0s, 495-600): "Break agents on purpose." + "Agent Failure Lab" + "Run a simulation" CTA pill + URL agent-failure-lab-ruddy.vercel.app.

## Share caption (draft)
I built Agent Failure Lab — a deterministic sandbox that runs AI agents through failure scenarios and shows the exact event trail, including when an agent reports "success" after a failed action. https://agent-failure-lab-ruddy.vercel.app
