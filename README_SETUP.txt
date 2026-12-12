KEA FDA / SDA SUPABASE CONNECTED PORTAL
=======================================

Files:
- index.html : Single-page portal. Supabase URL and publishable key are configured.
- README_SETUP.txt : Deployment and testing steps.

DEPLOYMENT
1. Download and extract this ZIP.
2. Open your GitHub repository: https://github.com/sathish27121995-gif/kea-mock-portal
3. Replace the repository's index.html with this package's index.html.
4. Commit the change. GitHub Pages will redeploy automatically.
5. Open https://sathish27121995-gif.github.io/kea-mock-portal/

TESTING
1. Sign in with the administrator email/password you created in Supabase.
2. Create a draft test.
3. Add questions using the JSON format shown in the admin panel.
4. Publish the test.
5. Sign out and sign in as the student to attempt it.
6. Submit the test and check the result.
7. Sign back in as admin to see the attempt summary.

QUESTION JSON FORMAT
[
  {
    "subject": "General Knowledge",
    "question_en": "Question in English?",
    "question_kn": "ಕನ್ನಡದಲ್ಲಿ ಪ್ರಶ್ನೆ?",
    "options_en": {"A":"Option A","B":"Option B","C":"Option C","D":"Option D"},
    "options_kn": {"A":"ಆಯ್ಕೆ A","B":"ಆಯ್ಕೆ B","C":"ಆಯ್ಕೆ C","D":"ಆಯ್ಕೆ D"},
    "correct_option": "B",
    "explanation_en": "Explanation in English.",
    "explanation_kn": "ಕನ್ನಡದಲ್ಲಿ ವಿವರಣೆ."
  }
]

SECURITY AND LIMITATIONS
- The browser uses only the Supabase publishable key. Never put a secret/service_role key in this website.
- Answer keys are not queried by the student interface. The submit_mock_test database function scores attempts.
- The portal assumes one mark per correct answer and no negative marking. This is a practice default, not a verified official KEA marking rule.
- This first version displays aggregate results; it does not yet show per-question explanations to students.
- Test time is enforced in the browser for this first version. For high-stakes or tamper-resistant timing, add server-side deadline enforcement.
- Admin bulk question import is a simple JSON textarea. Add questions in manageable batches.
- Ensure all questions have answer_keys before publishing. The scoring function refuses submission if any answer key is missing.
- The current RLS policies and database function must remain enabled.
- Supabase Free plan quotas and inactivity pausing can change. This is not a guarantee of uninterrupted free hosting.
- Do not share passwords, secret keys, or service_role keys.

If login works but data access fails, check the browser console and Supabase RLS policies. The portal requires the existing tables/columns and policies configured during setup.
