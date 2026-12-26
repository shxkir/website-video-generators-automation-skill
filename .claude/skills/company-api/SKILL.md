---
name: company-api
description: Design and verify backend contracts, authorized event ingestion and reliable frontend submissions, including changes to this project's local drafting or speech adapters.
---

# Trace a request end to end

Find the caller, validation, transport, response parser and write boundary. This repository has outbound adapters in scripts/brief.py and creative-automation/voice.mjs. It ships a static website. For server work, locate the requested backend in the target project before proposing server changes.

- Document required and optional fields, trusted identity source, maximum sizes, error responses and duplicate behavior. Keep secret keys server-side or in the CLI environment. A client-supplied user ID cannot establish identity.
- For event delivery, verify provider signatures on the original bytes before parsing. Scope intake to allowed sources. Enqueue before acknowledging and enforce a unique source and event ID. Verify a replay leaves one result.
- For a feedback form, exercise empty, whitespace-only, rating-only, tag-only and mixed input against the actual endpoint contract. Use a test database. Check both the write response and what the authenticated reader receives.
- For local AI drafts, stub valid JSON, invalid JSON, an overlong title, timeout and an existing output file. Check that unsupported claims get flagged for review. For speech, start with `node creative-automation/voice.mjs examples/brief.json preview`. A preview must not make a paid request or create audio.
- Use the target backend's tests. Here `npm test` covers browser behavior only. Report missing server coverage separately. Keep ambiguous paid writes or irreversible operations out of automatic retry loops.
