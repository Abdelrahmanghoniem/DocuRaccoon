const day = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

/** In UTC, so the server and the browser agree. */
export const onDay = (date: Date) => day.format(date);
