4-PLAYER COURT ROTATOR (GOOGLE APPS SCRIPT WEB APP)
OVERVIEW
--------
A lightweight web app built with Google Apps Script and HTML/CSS/JavaScript
connected to a Google Sheet. Designed for 4-player court sports (such as
pickleball), it selects 4 players, forms two teams of 2, enforces family/couple
pairing rules, tracks daily court time for fair rotation, and logs games to
Google Sheets.

KEY FEATURES
------------
- Household & Family Input: Enter one household per line using `X, Y` for a
  family/couple (up to 2 people) or `X` for a solo player.
- Family Teammate Toggle (Default: No): Allows family members to play on the
  same court as opponents while avoiding pairing them on the same team unless
  set to "Yes".
- Equal Court-Time Rotation: Tracks total games played during the day and
  prioritizes players with the fewest games played, breaking ties randomly.
- Re-shuffle Support: Re-rolls the current game matchup and adjusts the
  session game count before drawing again.
- Built-in "How to Use" Guide: Accessible directly from the app header.
- Google Sheet Logging & Conflict Protection: Automatically creates and updates
  `Match_Log` and `Daily_Stats` tabs using `LockService.getDocumentLock()` and
  per-player daily accumulation so multiple users logging games on the same
  day do not overwrite each other's counts.

FILES IN THIS REPOSITORY
------------------------
- Code.gs    : Server-side Google Apps Script (`doGet`, sheet setup, locking,
               and `Match_Log` / `Daily_Stats` updates).
- Index.html : Web app UI, roster parser, rotation/pairing logic, modal help,
               centered header, and footer.

SETUP & DEPLOYMENT (GOOGLE SHEETS + APPS SCRIPT)
------------------------------------------------
1. Open a Google Sheet and go to Extensions > Apps Script.
2. Paste the contents of `Code.gs` into the script file in the editor.
3. Click + > HTML, name the file `Index` (do not type `.html` in the name
   field), and paste the contents of `Index.html`.
4. Save the project (Ctrl+S or Cmd+S).
5. Click Deploy > New deployment, choose Web app, set "Execute as" to Me and
   "Who has access" as needed, then click Deploy and authorize permissions.
6. After making future code edits and saving, go to Deploy > Manage
   deployments, click Edit (pencil icon), choose New version, and click Deploy
   to update the live `/exec` URL.

HOW TO USE THE APP
------------------
1. Enter one household per line in the roster box (e.g., `John, Jane` for a
   family/couple of 2; `Alex` for a solo player). At least 4 players are
   required.
2. Leave "Allow family members as teammates?" on "No (Default)" or switch to
   "Yes".
3. Click "Generate Next Game" to pick 4 players and form two teams of 2.
4. After a match finishes, click "Next Game" for the next rotation, or click
   "Re-shuffle This Game" to draw a different matchup for the current game.
5. Click "Reset Day" to reset session counts in the UI for a fresh run.
