# Connect the website forms to a Google Sheet

Takes about 5 minutes, once. Use a computer.

1. Open [sheets.new](https://sheets.new) and name the sheet **Brand Set Go leads**.
2. Click **Extensions > Apps Script**.
3. Delete everything in the editor. Paste in all of [`Code.gs`](Code.gs) and press **Save**.
4. In the toolbar choose the function **setup** and click **Run**. Google asks for permission: choose your account and allow it. If you see "Google hasn't verified this app", click **Advanced**, then **Go to (project name)**. The app is the script you just pasted. You should get a test email.
5. Click **Deploy > New deployment**. Click the gear and pick **Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**.
6. Copy the **Web app URL**. It ends in `/exec`. Put it in `site.settings.json` as `sheetUrl`.

If "Anyone" is missing, your Google Workspace admin has blocked it. Do the same steps with a personal Gmail account and set `ALERT_EMAIL` at the top of the script to your work email.

If you change the script later, use **Deploy > Manage deployments > Edit > New version**. The URL stays the same.

Keep the three tab names and the column order as they are. Add your own columns after **Notes**.
