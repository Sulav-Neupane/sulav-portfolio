# Install the portfolio update

1. Stop the local portfolio with Ctrl+C. Make a backup copy of the project folder if you have changed its code.
2. Extract this ZIP into the existing folder containing package.json. Merge src and dist and replace the matching files. This update contains the changed source and built frontend. Your .env, data and content folders are separate.
3. Run npm.cmd start in PowerShell (npm start on macOS/Linux). Open http://localhost:3000/admin/ and refresh the page.
4. Under Project cards, choose Edit. Change the title, repository link, description, details, tags or category. Choose a PNG, JPEG or WebP file up to 2 MB, describe it, and select Save changes. The same fields appear when publishing a new project.
5. Under Social links, choose Add link. Enter the platform name and full HTTPS profile address, then Save social links. These appear under About Me.
6. If you host a separate deployment, commit the updated code and redeploy it. Upload images and configure links in the hosted admin page. These settings are stored in that deployment’s SQLite database.

If you have customized the included source files, merge the changes into your copies, then run npm.cmd run build before starting the server. Changes to featured cards in admin override the corresponding values in content/projects.json.
