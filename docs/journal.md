# Process diary

One entry for each day I worked on the project. The commits for each day are listed underneath so I can see what changed. The rest of each entry is mine to write.

## Thursday 12 November 2026

**Commits that day:**

- Change the game to finding a hidden curve by drawing it
- Redraw the graph as a fixed square grid with freehand strokes and feedback
- Draw, check and redraw: five goes to find the curve
- Give the page a hand-drawn look around a clean graph
- Mark drawings on five levels and count the pieces of a curve
- Mark a go the moment the pen is lifted, with the score over the graph
- Make the line follow the pen instantly and the score fade away
- Measure how far a drawing is from the curve in any direction
- Count a stroke by how far the pen travelled, not how wide it is
- Store three curves a day: easy, medium and hard
- Mark free-form drawings and build three curves for each day
- Three curves a day on tabs, with a pen that can draw any shape
- Fix long drawings crashing the server with a size limit error
- Make the revealed curve and its asymptotes look hand-drawn
- Give cubics a clear hill and dip
- Fade the player's last go when the real curve is revealed
- Spread the layout out, bundle a handwriting font, add a crayon loop

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Friday 13 November 2026

**Commits that day:**

- Add direction nudges and starting clues to the marking rules
- Show clue dots, edge arrows from the start, and nudge arrows after a go
- Make clue dots a hint that costs a star
- Add a hint button under the graph
- Score each curve out of 1000 instead of in stars
- Show the score out of 1000 with its working out
- Show the day's score as a running total with no maximum
- Play the three curves in order, with a counting score and an end screen
- Fix the pen getting stuck down
- Limit how much line one go can contain
- Add an ink meter that drains as you draw
- Add tables for accounts and saved attempts
- Add sign up, log in and log out, and save attempts for logged-in players
- Add the account page and pick up a saved day after a refresh
- Offer to save a guest's score at the end instead of prompting at the start
- Add routes for a player's history and stats
- Add the History and Stats pages
- Look back at each curve after finishing a run
- Let a curve be a mix of two kinds in the database
- Generate mixed curves for the medium and hard slots
- Only use curves that cross at least half the graph
- Replace the square root with a cube root, and write formulas as LaTeX
- Draw formulas as maths using KaTeX

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Sunday 15 November 2026

**Commits that day:**

- Rewording
- Speed up graph drawing
- accept drawings that are the right shape but a bit off
- show 'close enough' on the result screen
- reload the page when a new day starts
- no more wave ripples on mixed curves
- add endless mode
- curves run all the way to the edge now
- fix steep curves getting cut in half
- dont let the browser cache api answers
- stop marking drawings against the wrong side of an asymptote
- same fix for the close enough check

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Monday 16 November 2026

**Commits that day:**

- mark the go when ur out of ink instead of getting stuck on too short
- make the wording less stiff
- make the wording flow better
- call goes attempts
- cut down the comments
- add a how to play popup, move how it works under the graph, wobblier scale
- shorten the key and put it back on the right
- add a hand drawn scroll bar
- fix the random numbers so curves dont repeat in a pattern
- add past days and dark mode
- add a browser test that plays the game
- show lines that cross an asymptote as grey dots
- make the marking more forgiving
- add a button to switch between light and dark mode
- make the theme switch look like a button
- fix double hints, guests losing progress on reload, and stuck second tabs
- add bell curves, s-curves, quartics, inverse squares and tangents
- add side arrows, side grey bars, shape hints, and loops in endless
- add more loops and turns: diamonds, rounded squares, sideways vs and two kinds of hyperbola
- tighten the marking a bit
- fix the loops browser check for the new shapes
- only let close enough count on the last attempt
- point arrows on a drawn loop at the matching part of the real loop
- colour and score drawn loops against the matching part of the real loop

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Tuesday 17 November 2026

**Commits that day:**

- only look 1 unit sideways when checking how close a line is to the curve
- a line cutting across a slope no longer counts as covering it
- limit wrong passwords, log ins and marking requests
- add the graph tile logo and icons
- move the curve maths into a file the browser can use too, and keep daily curves secret
- make it an installable app and let endless work offline
- use my own logo, and add npm run icons to build the icons from it
- make the logo wobble sideways and up and down separately
- count steep parts of a curve as much as flat parts, and mark faster
- put loops and turns into the daily hard curve without losing saved games
- get ready for hosting: proxy setting, https-only login cookie and a guide
- take out the hosting setup since it only runs locally
- dash the off and way off parts of a line so they don't rely on red and green
- add the dark logo and an ink spreading switch between light and dark
- stop the screen flashing dark at the end of switching to light
- fix switching to dark a second time going all dark, and make the switch snappier
- brighter drawing line in dark mode, and deeper yellow and light green in light mode
- use nunito for body text
- give each kind of panel its own paper look instead of the same box everywhere
- line the words in today's result up with the notebook lines

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Wednesday 18 November 2026

**Commits that day:**

- Logo edit
- dark logo

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Sunday 22 November 2026

**Commits that day:**

- name it close enough
- manifest.json instead of webmanifest

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Monday 23 November 2026

**Commits that day:**

- queries file, fix structure lists, drop ds_store
- demo clip in how to play, fix its wording and lines
- right shape has to actually be the right shape
- wording fixes from the reviews
- server fixes from the code review
- layout and accessibility fixes
- use my own how to play video, make it bigger and the how to play button easier to find
- how to play video just loops, no controls
- upgrade the database in place, tidy stats and past days, hide axis numbers under arrows
- make the wording sound less robotic

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Tuesday 24 November 2026

**Commits that day:**

- free starting dot for loops with no arrows, tidy rate limit comment

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Wednesday 25 November 2026

**Commits that day:**

- use the same words in the code and database as on the site
- last bits of wording from the second review
- tidy up comments in db and sql files

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---

## Thursday 26 November 2026

**Commits that day:**

- simpler comments and how to play text
- vary the hand drawn corners, bigger notes for points and streak, pressed and disabled buttons
- colours from a maths book and a blackboard
- paper coloured page again, clearer yellow notes in dark mode
- cool paper colour for the page
- found instead of cracked, heading depends on how close you got

**What I worked on:**


**Problems and how I fixed them:**


**Decisions I made and why:**


**Next steps:**


---
