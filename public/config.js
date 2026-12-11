// ===================================================================
//  TA Day-in-Life — optional Google Form connection
//  Edit this file only. Leave FORM_URL empty ("") to turn sending off.
//  See README.md → "Google Form setup" for step-by-step instructions.
// ===================================================================
window.TA_DAY_CONFIG = {
  // Example: "https://docs.google.com/forms/d/e/1FAIpQLSxxxxxxxx/formResponse"
  FORM_URL: "",

  // Paste the entry IDs from your form's pre-filled link, e.g. "entry.123456789".
  // Leave any field "" to skip it. "all_data" receives the whole row as JSON.
  ENTRY: {
    tester_code: "",
    started_at: "",
    time_spent_min: "",
    pre_answers: "",
    pre_score: "",
    post_answers: "",
    post_score: "",
    usefulness: "",
    intention: "",
    comment: "",
    all_data: "",
  },
};
