const express = require("express");

const app = express();
const directory = process.env["NOTES_DIR"];

app.get("/notes", (req, res) => res.json({ directory }));
app.post("/notes", (req, res) => res.status(201).end());
app.patch("/notes/:id", (req, res) => res.end());
app.listen(3000);
