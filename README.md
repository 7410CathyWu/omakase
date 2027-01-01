# Omakase

A graduate application workspace for tracking requirements and writing drafts.

A checkmark can appear instantly even when saving takes time. How does an applicant know it is safe to close the window?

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
