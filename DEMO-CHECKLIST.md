# FlashLearn demo checklist

Run the app: backend "npm run dev", frontend "npm run dev", open http://localhost:5173

## Before the demo
- [ ] Atlas password changed and backend/.env updated (see Phase 1 notes)
- [ ] "npm run check:db" shows database flashlearn (correct)
- [ ] Demo account created fresh, with 2 decks and at least 5 flashcards each
- [ ] Browser zoom checked at 100%, 125% and 150%
- [ ] Dark mode checked on Dashboard, Statistics, Study and Quiz

## Demo flow (about 5 minutes)
1. Log in, show the Dashboard (stats, study actions chart, progress donut).
2. My Decks: create a deck, search it, filter by category.
3. Deck Details: add a flashcard, edit it, show the card total stays correct while searching.
4. Study: flip cards, mark known or needs review, show progress is saved.
5. Quiz: start a quiz, answer one question, click Exit, show the Resume banner, resume and finish.
6. Statistics: show the charts and quiz history.
7. Settings: switch to dark mode, refresh the page, show it stays dark.

## If something goes wrong
- Blank page: check the browser console; the error screen should show a message instead.
- "Cannot reach the server": confirm the backend terminal says "MongoDB connected" and the database is flashlearn.
- Database error: the app shows a friendly message; check Atlas is not paused and your IP is allowed.
