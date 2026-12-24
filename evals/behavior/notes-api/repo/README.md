# Notes API

A small service for private notes.

## Sessions

Sessions expire after 30 minutes without activity. A user is locked out for 15 minutes after five
failed sign-ins.

- Passwords are hashed with bcrypt before they are stored.
- Session cookies are never readable from JavaScript.

## Notes

Deleting a note moves it to the trash, where it stays for 30 days. A note can hold at most 10,000
characters. The list returns the newest notes first, 50 per page.

Read [the limits](docs/limits.md) before you import data.
