const LOG_SHEET_NAME = 'Match_Log';
const STATS_SHEET_NAME = 'Daily_Stats';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('4-Player Court Rotator')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Ensures the required tabs exist in the Google Sheet.
 */
function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let logSheet = ss.getSheetByName(LOG_SHEET_NAME);
  if (!logSheet) {
    logSheet = ss.insertSheet(LOG_SHEET_NAME);
    logSheet.appendRow(['Timestamp', 'Date', 'Game #', 'Team 1', 'Team 2', 'Family Teammates Allowed?']);
    logSheet.getRange('A1:F1').setFontWeight('bold').setBackground('#e8f0fe');
    logSheet.setFrozenRows(1);
  }

  let statsSheet = ss.getSheetByName(STATS_SHEET_NAME);
  if (!statsSheet) {
    statsSheet = ss.insertSheet(STATS_SHEET_NAME);
    statsSheet.appendRow(['Date', 'Player Name', 'Family ID', 'Games Played']);
    statsSheet.getRange('A1:D1').setFontWeight('bold').setBackground('#e6f4ea');
    statsSheet.setFrozenRows(1);
  }

  return { logSheet: logSheet, statsSheet: statsSheet };
}

function normalizeDateKey(val, timeZone) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, timeZone, 'yyyy-MM-dd');
  }
  return String(val || '').trim();
}

/**
 * Records a confirmed game to Match_Log and safely updates Daily_Stats
 * using a document lock and per-player accumulation for today.
 */
function recordGameToSheet(gameData) {
  const lock = LockService.getDocumentLock();
  lock.waitLock(10000);

  try {
    const sheets = initSheets();
    const logSheet = sheets.logSheet;
    const statsSheet = sheets.statsSheet;
    const tz = Session.getScriptTimeZone();
    const now = new Date();
    const dateStr = Utilities.formatDate(now, tz, 'yyyy-MM-dd');

    const team1Str = gameData.team1[0].name + ' & ' + gameData.team1[1].name;
    const team2Str = gameData.team2[0].name + ' & ' + gameData.team2[1].name;

    // Assign a global sequential game number for today in Match_Log
    const logData = logSheet.getDataRange().getValues();
    let todayGameCount = 0;
    for (let r = 1; r < logData.length; r++) {
      if (normalizeDateKey(logData[r][1], tz) === dateStr) {
        todayGameCount++;
      }
    }
    const recordedGameNumber = todayGameCount + 1;

    logSheet.appendRow([
      now,
      dateStr,
      recordedGameNumber,
      team1Str,
      team2Str,
      gameData.allowFamily ? 'Yes' : 'No'
    ]);

    // Identify the 4 players who played in this specific match
    const playedNamesLower = {};
    const matchPlayers = [].concat(gameData.team1 || [], gameData.team2 || []);
    for (let m = 0; m < matchPlayers.length; m++) {
      if (matchPlayers[m] && matchPlayers[m].name) {
        playedNamesLower[String(matchPlayers[m].name).trim().toLowerCase()] = true;
      }
    }

    // Read existing stats and merge today's counts so concurrent users don't clobber each other
    const existingData = statsSheet.getDataRange().getValues();
    const headerRow = existingData.length > 0
      ? existingData[0]
      : ['Date', 'Player Name', 'Family ID', 'Games Played'];

    const otherDayRows = [];
    const todayMap = {}; // lowerCaseName -> { date, name, familyId, gamesPlayed }

    for (let i = 1; i < existingData.length; i++) {
      const row = existingData[i];
      if (!row || row.length < 2 || !row[1]) continue;
      const rowDate = normalizeDateKey(row[0], tz);
      if (rowDate !== dateStr) {
        otherDayRows.push(row);
      } else {
        const pName = String(row[1]).trim();
        const key = pName.toLowerCase();
        todayMap[key] = {
          date: dateStr,
          name: pName,
          familyId: row[2] || 'Solo',
          gamesPlayed: Number(row[3]) || 0
        };
      }
    }

    // Ensure all roster players from this session exist in today's map
    const roster = gameData.allPlayers || [];
    for (let j = 0; j < roster.length; j++) {
      const p = roster[j];
      if (!p || !p.name) continue;
      const pName = String(p.name).trim();
      const key = pName.toLowerCase();
      if (!todayMap[key]) {
        todayMap[key] = {
          date: dateStr,
          name: pName,
          familyId: p.familyId || 'Solo',
          gamesPlayed: 0
        };
      } else if (p.familyId) {
        todayMap[key].familyId = p.familyId;
      }
    }

    // Increment games played by 1 for each of the 4 players in this game
    for (const key in todayMap) {
      if (todayMap.hasOwnProperty(key) && playedNamesLower[key]) {
        todayMap[key].gamesPlayed += 1;
      }
    }

    const updatedTodayRows = [];
    for (const key in todayMap) {
      if (todayMap.hasOwnProperty(key)) {
        const item = todayMap[key];
        updatedTodayRows.push([item.date, item.name, item.familyId, item.gamesPlayed]);
      }
    }

    updatedTodayRows.sort(function(a, b) {
      return String(a[1]).localeCompare(String(b[1]));
    });

    const finalRows = [headerRow].concat(otherDayRows, updatedTodayRows);

    statsSheet.clearContents();
    statsSheet.getRange(1, 1, finalRows.length, 4).setValues(finalRows);
    statsSheet.getRange('A1:D1').setFontWeight('bold').setBackground('#e6f4ea');
    SpreadsheetApp.flush();

    return {
      success: true,
      gameNumber: recordedGameNumber,
      savedAt: Utilities.formatDate(now, tz, 'hh:mm:ss a')
    };
  } finally {
    lock.releaseLock();
  }
}
