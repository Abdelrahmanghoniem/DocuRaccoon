# Notes API

Start with `npm start`. Run `npm run lint` before pushing.

Set `NOTES_DIR` in your environment to choose where notes are stored, and `NOTES_TTL_DAYS` to expire them.

| Method | Path | Result |
|---|---|---|
| GET | /notes | All notes |
| PUT | /notes/:id | Replaces a note |
| POST | /notes | Creates a note |
