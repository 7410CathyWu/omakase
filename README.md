# Omakase

A graduate application workspace for tracking requirements and writing drafts.

A checkmark can appear instantly even when saving takes time. How does an applicant know it is safe to close the window?

## Workspace boundaries

```mermaid
flowchart TD
  A[Checklist input] --> B[Pending change]
  B --> C[Write queue]
  C --> D[Application API]
  D -->|Saved| E[Refresh checklist]
  D -->|Failed| F[Keep error visible for retry]
  G[Rich text draft] --> H[HTML filter]
  H --> I[Clean copy of writing state]
```

The public modules cover the checklist client and the Python rich text filter. The tests replace the application API with simulated responses. The programme catalogue, server and applicant records stay private.

## Follow a change

[Checklist logic](src/application_checklist.js) keeps pending edits visible, serializes writes and checks the previous update time. Failed saves stay visible and prevent a silent exit. [Styles](src/application_checklist.css) cover the responsive checklist.

[Editor cleanup](src/rich_text_safety.py) filters stored rich text on a copy of the writing state, preserving supported formatting.

The checklist normally runs inside the application shell. The test supplies a small in-memory host with a synthetic programme and mocked network responses. School lists, application materials, personal preferences and databases stay private.

## Check the editor

Use Python 3.10 or later in a virtual environment.

```sh
python -m pip install -r requirements.txt
python -m unittest test_editor
```

## Run the tests

Use Node.js 24 or later. The JavaScript tests require no package installation.

```sh
node --test test.mjs
```

## Scope

Selected production modules from Omakase, with independent tests written for this public edition. This repository does not contain the complete application or its development history.
