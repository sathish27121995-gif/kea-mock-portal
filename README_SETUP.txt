KEA FDA / SDA Free Mock Test Portal

FILES
- index.html: student portal and browser-side admin editor
- questions.json: question bank

FREE HOSTING
1. Create a free account at https://github.com/
2. Create a public repository named kea-mock-portal.
3. Upload index.html and questions.json to the repository root.
4. In the repository, open Settings -> Pages.
5. Under Build and deployment, choose Deploy from a branch.
6. Select branch main and folder /(root), then Save.
7. Wait for GitHub Pages to publish. Your permanent URL will be:
   https://YOUR-GITHUB-USERNAME.github.io/kea-mock-portal/

UPDATING QUESTIONS
1. Open the published site and choose Admin / Update questions.
2. Edit the JSON and click Download questions.json.
3. In GitHub, open the repository and upload the downloaded questions.json,
   replacing the old one; commit the change.
4. The public site updates after GitHub Pages deploys the change.

IMPORTANT LIMITATIONS
- This is a free static version. It has no secure server-side admin login.
- Test history is stored in the browser used by the student (localStorage);
  it will not sync across devices or browsers.
- The demo includes only a few sample questions. Replace them with verified,
  original practice questions before real exam preparation.
- Paper structure in the sample is not a complete 200-question paper yet.
  Add the full 100 + 35 + 35 + 30 questions to questions.json.
- Negative marking is set to zero in the demo and should be set only after
  checking the current official KEA notification.
- Do not put passwords, private data, or paid question-bank scans in this repo.
