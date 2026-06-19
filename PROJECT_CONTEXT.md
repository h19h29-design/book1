# Project Context

## Goal

Build and maintain a local-first reading community MVP with React + Vite + JavaScript.

## Current Features

- Mobile-friendly reading community UI
- Reading / finished book lists
- Add and delete books
- Progress display
- Search by title or author
- `localStorage` persistence
- Open Library search integration

## External API

- Open Library search API: `https://openlibrary.org/search.json?q=SEARCH&limit=10`
- Cover image pattern: `https://covers.openlibrary.org/b/id/{cover_i}-M.jpg`

## Constraints

- No Supabase yet
- No Kakao login yet
- No `.env.local`
- No extra libraries unless absolutely necessary
- Keep the current design mostly intact when adding features

## Security Notes

- Do not commit local secrets
- Keep `.env.local`, `node_modules`, and `dist` out of git

