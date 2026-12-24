# Limits

Every client can send 100 requests per minute. Requests above the limit are rejected with status 429.

Attachments up to 5 MB are accepted. Only PNG and JPEG images are allowed.

Failed email deliveries are retried three times with exponential backoff.
