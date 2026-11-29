---
title: "React Full-Stack Mini App"
summary: "A librarian's web app for the SD-02 Library API: sign in, then manage books, members and loans."
---

## Problem

The [SD-02 Library API](sd-02-library-api.html) holds a library's books, members and loans, but a librarian can only reach it through its OpenAPI page. The aim of this project was a web app on top of that API: sign in once, then find, add, change and delete books and members, lend books and take them back. The app had to work against the real API, not a copy of it. It also had to stay usable when a request fails, the session ends, or the network is slow. Version 1.1.0 adds an admin, who sees every librarian's change, can undo it, and manages the librarians, while SD-02 stays as it is.

## Approach

- **One place for the signed-in user.** A reducer behind a React context holds the token, the username and when the session ends. Every change to the session (sign in, sign out, time out, token refused) goes through that one function, which is easy to test. The librarian and the admin each have their own session.
- **A typed client for the API.** Every SD-02 endpoint has a typed function. Each failure becomes a readable message, and validation errors are shown next to the field they belong to.
- **A short, safe session.** The token is kept in memory and in `sessionStorage`: a reload keeps the librarian signed in, closing the tab signs them out. The app signs out 20 minutes after sign-in, before the token's own 30 minutes run out.
- **Screens that keep their place.** Each list has paging, search and a filter kept in the address, so a reload, a shared link or the Back button keeps them. Deleting and returning ask first, because neither can be undone.
- **An admin service in front of SD-02.** A small Node service passes every request on to SD-02 unchanged, records each librarian's change with the row before and after, and answers the admin's own requests: the history, Revert, and the librarians. SD-02's published image needs no change.
- **One command to run.** Docker Compose starts PostgreSQL, the published SD-02 image, the demo data, the admin service and the app. nginx serves the app and passes `/api/` on to the admin service, so the browser talks to one address and no API needs CORS settings.

## Execution instructions

There is no live demo. The app, the API and the database run on your own machine with Docker:

```bash
git clone https://github.com/VinceVSCode/sd-03-react-fullstack.git
cd sd-03-react-fullstack
docker compose up
```

Then open **http://localhost:8080** and sign in as `librarian` with the password `local-only-demo-password`. The demo data (12 books, 4 members, 4 loans) is loaded on the first run. The API's own page is at http://localhost:8000/docs.

**These sign-in values are for a local run only.** They come from `.env.example`; to change them, copy it to `.env` and edit the copy. `docker compose down` stops everything, and `docker compose down --volumes` also deletes the data.

**The admin** is off until it has a username and password. Put them in a file named `.env` in the project folder (git ignores it), run `docker compose up` again and open http://localhost:8080/admin:

```bash
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose-a-password-of-12-or-more-characters
```

## Tech stack

- **React 19** and **TypeScript 7**, built with **Vite**, with **React Router** for the pages.
- **React Context with a reducer** for the signed-in user; no state library.
- The **admin service**: **Node 24** running TypeScript directly, with no framework; `pg` for PostgreSQL and `jose` for the tokens.
- **Vitest** and **React Testing Library**, against a small fake API. The admin service is tested against a fake SD-02 with an in-memory database that keeps SD-02's rules.
- **oxlint** with the React hooks rules, and `tsc` for the types.
- **nginx** (unprivileged) in **Docker Compose**, with a strict content security policy, and **GitHub Actions** that runs the checks of the app and the admin service, then the whole stack.
- The **SD-02 API** from its published image, `ghcr.io/vincevscode/sd-02-library-api:1.0.1`.

## Challenges and solutions

- **Lending a book that is already out.** A book can only be on one open loan. The book list offers Lend only for books on the shelf, and the lend form searches only those. A book chosen through the address is tagged Available (green) or Loaned (orange); a loaned one cannot be lent, and the form links to its loan. If two librarians lend the same book at the same moment, SD-02 refuses the second loan and the form shows its message.
- **Loans that are only numbers.** SD-02 answers a loan with a book id and a member id, which mean nothing to a librarian. The loans page fetches each book and member once and remembers them while the page is open, so the list shows titles and names. If one cannot be loaded, its number is shown instead.
- **Form errors next to the right field.** Each form checks what it can before sending: required fields, lengths, a year from 1450 to 2100, a loan of 1 to 60 days. SD-02 checks again, and also what only it can, such as the ISBN's check digit. Its answer names the field of each problem, and the app shows each message under its field. A clash with other data, such as an ISBN or email already taken, is shown above the form in SD-02's own words.
- **Lists that keep their place.** The search, the filter and the page are kept in the address, so a reload, a shared link or the Back button keeps them. Deleting the only book on the last page used to leave "Page 2 of 1" with "There are no books yet". A page past the end now moves to the last page, and a search with no results says "No books match."
- **Slow answers arriving late.** When a librarian moves quickly between pages or searches, an older answer can arrive after a newer one. Each screen loads its data through one hook that cancels requests no longer needed, so an old answer never replaces a newer one.
- **A session that ends.** A session lasts 20 minutes. A timer signs the librarian out, and because a sleeping laptop pauses timers, the time is also checked when the tab is shown again. If the API refuses the token, the app signs out and says why. After signing in again, the librarian returns to the page they were on.
- **Addresses that name nothing.** An address such as `/books/abc/edit` used to show "Please correct: book_id." with a Try again button that could not help. It now says the book was not found, with a button back to the books. Try again appears only when trying again can help: when the network or the API failed.
- **A history SD-02 does not keep.** The admin needs to see every librarian's change, but SD-02 stores no history, and its published image was not to change. A small admin service now sits between the app and SD-02. For each change it reads the row before, passes the request on, then reads the row after, and adds both to its history.
- **Undoing a change safely.** The admin's Revert writes the old values back to the database, but only if the item is still exactly as that change left it. Otherwise it is refused and says what changed since. The database's rules still apply: a deleted book cannot come back if another book now has its ISBN, and the admin is told so.
- **Disabling a librarian.** SD-02 has no way to stop one user, and a token keeps working for 30 minutes. The admin service refuses a disabled librarian at sign-in, and also refuses the token they already hold.
- **Keeping the admin's data.** The history is kept in memory. It is saved to a file after every change and when Docker stops the service, and loaded when it starts. Each save writes a new file and then renames it over the old one, so a crash never leaves half a file.

## Results

The loans, with open, overdue and returned loans, each with its book and member:

![The Loans page: four loans with book, member, lent and due dates, and the status Returned, Overdue or Out, with a Return button on each open loan.](../assets/img/projects/sd-03/demo.png)

Lending a book: the book and the member are chosen by searching, and the due date is shown before lending.

![The Lend a book form: Frankenstein and the member Giorgos Demo chosen, a loan of 14 days, due on Dec 10, 2026.](../assets/img/projects/sd-03/lend.png)

| Check | Result |
|---|---|
| Sign-in to sign-out against the real API | works in the browser, through nginx and in development |
| App tests | 128 pass: the API clients, the sessions, every screen's loading, error and empty states, and the admin pages |
| Admin service tests | 44 pass: recording, reverting, the database's rules, librarians, and saving the data |
| Whole stack | `docker compose up` passes all 15 outside checks, locally and in CI, including an admin who creates a librarian, sees their change and reverts it |
| Lint and types | oxlint and `tsc` with no warnings, in the app and the admin service |

## What I learned

Learned how to connect an API to a web application. Communication between the two. About TypeScript and its functionality. The difference of service provider and router functions. The importance of Hooks and states. Testing CI/CD remains much the same in every application. The only vital change is what is considered a smoke test and what a generic one. Still much more to learn about front-end applications.
