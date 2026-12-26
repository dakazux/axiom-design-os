# Security

Report a weakness privately through **Security > Report a vulnerability** on GitHub, not in
a public issue. Please include the version, the command and the smallest page or skill that
shows it.

Worth reporting: a page or a skill that makes a script here write outside its folder, run
code, send data anywhere, or lets a changed skill pass `skills check`.

Known limits, not weaknesses: audits open the page you name in Chromium and run its
scripts, so do not point them at pages you would not open yourself. `vitals --field` sends
the public address to Google. The skill check is a static scan and a lock file.

Only the newest version gets fixes.
