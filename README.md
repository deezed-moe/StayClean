# Laporan Disiplin Asrama — SMSTJ

Standalone room-cleanliness reporting website styled to match the orange and brown SMSTJ OPR site. Choose ASPURA or ASPURI at the top, then add one or more rooms per report. Every room needs a name, a selected cleanliness status and one evidence image. Room names are automatically converted to uppercase; the example is `Q2-B9`.

Both submission buttons generate an OPR PDF with up to two rooms on each page, save the PDF to Google Drive, and record the room results in Google Sheets. **JANA OPR** also downloads a copy to the device. **HANTAR TANPA MUAT TURUN OPR** skips the device download. Both options let users download the PDF later from the report history. Older reports submitted without a PDF remain visible without a download button.

## Google setup

Use a separate Apps Script project for this website so it does not replace the meeting OPR backend. The website archive spreadsheet has separate `ASPURA` and `ASPURI` tabs. The site also writes a per-room tracking row to a second spreadsheet for human review and later demerit tracking.

1. Create a Drive folder for reports, a Google Sheet for the website submission log, and a **separate Google spreadsheet** for human room tracking. The Apps Script account needs edit access to both spreadsheets and the Drive folder.
2. Create a standalone Apps Script project, replace its editor contents with `Code.gs`, and save.
3. In **Project Settings → Script Properties**, set:
   - `ROOT_FOLDER_ID`: the Drive folder ID
   - `SPREADSHEET_ID`: the website submission log spreadsheet ID
   - `TRACKING_SPREADSHEET_ID`: the separate human tracking spreadsheet ID
   - `SHARED_TOKEN`: a new random secret
   - `SHEET_NAME`: optional legacy combined-tab name used to find older records; defaults to `Dorm Reports`
   - `TRACKING_SHEET_NAME`: optional; defaults to `Room Tracking`
4. Deploy as a **Web app**, executing as your account, with access that allows Netlify requests without a Google sign-in. Copy the deployed URL ending in `/exec`.

The script creates the `ASPURA` and `ASPURI` tabs in the website archive spreadsheet and the `Room Tracking` tab in the separate human tracking spreadsheet. The tracking tab gets one row per kamar, with report/date/asrama/name/status, evidence and OPR links, a `Demerit Selesai?` checkbox (initially unchecked), and a notes column. If the archive spreadsheet already has the previous combined `Dorm Reports` tab, the script moves categorized rows into the new tabs and renames the old tab `Dorm Reports - Previous Combined`, preserving older rows whose asrama was not recorded. If you already deployed the previous package version, replace `Code.gs` and deploy a new version; it also adds the `PDF Generated` and `Evidence Folder ID` columns to the archive.

## Netlify and GitHub

1. Extract this package and upload its contents to the root of the GitHub repository connected to the Netlify site. Keep `netlify.toml` at the repository root. The build accepts the school logo in either `assets/logo-smstj.png` or at the repository root as `logo-smstj.png`.
2. Leave the Netlify Base directory blank.
3. Add `APPS_SCRIPT_URL` and `APPS_SCRIPT_SHARED_TOKEN` in Netlify’s environment settings with Functions access. Use the `/exec` URL and the same secret as the Apps Script `SHARED_TOKEN`.
4. Deploy or redeploy the site.

The archive is visible to anyone who can access the site URL, as requested. Do not include student names or other private details in room names or images. Each photo accepts JPG, PNG or WebP up to 12 MB. The site compresses the photos and embeds them in the OPR PDF. PDFs above 4.4 MB are too large for the Drive archive endpoint, but **JANA OPR** can still download a local copy.
