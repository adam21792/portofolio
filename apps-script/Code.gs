/**
 * Adam Haroon Education — Admissions API V2
 * Deploy as a Web App: Execute as Me; access Anyone.
 * The spreadsheet itself must remain private.
 */
const AHE_CONFIG = Object.freeze({
  SPREADSHEET_ID: "16Pkaj5Gzq9H_wAVZA2PDSPyusCA7t3f7Zho4kibyTmE",
  NOTIFICATION_EMAIL: "adam.adam.4e12@gmail.com",
  MINOR_AGE_THRESHOLD: 18,
  PRIVACY_NOTICE_VERSION: "AHE-PRIVACY-0.1-DRAFT",
  GUARDIAN_CONSENT_VERSION: "AHE-GUARDIAN-0.1-DRAFT",
  RESPONSE_CHANNEL: "AHE_ADMISSIONS_V2",
  MAX_AGE_FOR_INPUT_VALIDATION: 120
});

const AHE_PROGRAM_IDS = ["AHE-ENG-BEG", "AHE-ENG-INT", "AHE-ENG-GRAM"];

function validateAheSetup() {
  const ss = SpreadsheetApp.openById(AHE_CONFIG.SPREADSHEET_ID);
  const required = {
    "Programs": ["ProgramID", "ProgramName", "ProgramStatus"],
    "Applications": ["ApplicationID", "SubmittedAt", "ProgramID", "LearnerID", "ApplicantType", "ApplicationStatus", "ClientRequestID", "PreferredSchedule", "DeliveryMode", "PrivacyNoticeVersion", "PrivacyAcknowledgedAt"],
    "Learners": ["LearnerID", "FirstName", "AgeAtApplication", "AgeGroup", "CreatedAt", "UpdatedAt"],
    "Guardians": ["GuardianID", "FullName", "Email", "Phone", "RelationshipToLearner"],
    "Consent Records": ["ConsentID", "ApplicationID", "GuardianID", "ConsentType", "PolicyVersion", "ConsentStatus", "AcceptedAt", "VerificationStatus"],
    "Communications": ["CommunicationID", "ApplicationID", "Timestamp", "Channel", "Direction", "Recipient", "Subject", "MessageType", "DeliveryStatus"]
  };
  const report = [];
  Object.keys(required).forEach(name => {
    const sheet = requiredSheet_(ss, name);
    const existing = headers_(sheet);
    const missing = required[name].filter(h => existing.indexOf(h) === -1);
    report.push({ sheet: name, ok: missing.length === 0, missing: missing });
  });
  const failed = report.filter(x => !x.ok);
  Logger.log(JSON.stringify(report));
  if (failed.length) throw new Error("AHE database setup incomplete: " + JSON.stringify(failed));
  return report;
}

function authorizeAheMail() {
  const quota = MailApp.getRemainingDailyQuota();
  Logger.log("Mail authorization completed. Remaining daily recipient quota: " + quota);
  return quota;
}

function doGet() {
  return HtmlService.createHtmlOutput(
    "<!doctype html><html><head><meta charset='utf-8'><title>Adam Haroon Education</title></head>" +
    "<body style='font-family:Arial,sans-serif;padding:32px'><h2>Adam Haroon Education Admissions</h2>" +
    "<p>The admissions endpoint is available. Submit applications through adamharoon.com.</p></body></html>"
  );
}

function doPost(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const requestId = cleanText_(params.clientRequestId, 100);
  let result;
  try {
    result = saveApplication_(params);
  } catch (error) {
    console.error("AHE admissions error: " + (error && error.stack ? error.stack : error));
    result = {
      ok: false,
      code: "APPLICATION_REJECTED",
      message: safePublicError_(error)
    };
  }
  return postMessageResponse_(requestId, result);
}

function saveApplication_(p) {
  const honeypot = cleanText_(p.website, 200);
  if (honeypot) throw new Error("The application could not be accepted. Please refresh the page and try again.");

  const requestId = cleanText_(p.clientRequestId, 100);
  if (!/^[A-Za-z0-9-]{16,100}$/.test(requestId)) {
    throw new Error("The application session is invalid. Please refresh the page and try again.");
  }

  const learnerFirstName = requiredText_(p.learnerFirstName, "Learner first name", 80);
  const learnerLastName = cleanText_(p.learnerLastName, 80);
  const age = Number(p.learnerAge);
  if (!Number.isInteger(age) || age < 1 || age > AHE_CONFIG.MAX_AGE_FOR_INPUT_VALIDATION) {
    throw new Error("Enter a valid age in whole years.");
  }
  const isMinor = age < AHE_CONFIG.MINOR_AGE_THRESHOLD;
  const applicantType = isMinor ? "Minor" : "Adult";
  const programId = requiredText_(p.programId, "Program", 40);
  if (AHE_PROGRAM_IDS.indexOf(programId) === -1) throw new Error("Please select a valid English program.");

  const englishLevel = requiredText_(p.englishLevel, "Current English level", 100);
  const allowedLevels = [
    "Complete beginner", "Knows some words and phrases",
    "Can understand and use simple sentences", "Can communicate in everyday situations",
    "Intermediate", "Advanced", "Not sure — please assess"
  ];
  if (allowedLevels.indexOf(englishLevel) === -1) throw new Error("Please select a valid English level.");

  const privacyAcknowledged = String(p.privacyAcknowledged || "").toLowerCase() === "yes";
  if (!privacyAcknowledged) throw new Error("Please acknowledge the Privacy Notice before submitting.");

  let guardian = null;
  let learnerEmail = "";
  let learnerPhone = "";
  if (isMinor) {
    const guardianName = requiredText_(p.guardianName, "Parent or legal guardian name", 120);
    const guardianEmail = requiredText_(p.guardianEmail, "Parent or legal guardian email", 160).toLowerCase();
    const guardianPhone = requiredText_(p.guardianPhone, "Parent or legal guardian phone", 40);
    const relationship = requiredText_(p.guardianRelationship, "Relationship to learner", 30);
    if (!isValidEmail_(guardianEmail)) throw new Error("Enter a valid parent or legal guardian email address.");
    if (["Parent", "Legal guardian"].indexOf(relationship) === -1) throw new Error("Select Parent or Legal guardian.");
    if (String(p.guardianConsent || "").toLowerCase() !== "yes") {
      throw new Error("A parent or legal guardian must provide consent for every applicant under 18.");
    }
    guardian = { name: guardianName, email: guardianEmail, phone: guardianPhone, relationship: relationship };
  } else {
    learnerEmail = requiredText_(p.learnerEmail, "Applicant email", 160).toLowerCase();
    learnerPhone = cleanText_(p.learnerPhone, 40);
    if (!isValidEmail_(learnerEmail)) throw new Error("Enter a valid email address.");
  }

  const learnerCountry = cleanText_(p.learnerCountry, 80);
  const preferredLanguage = cleanText_(p.preferredLanguage, 30) || "English";
  const timeZone = cleanText_(p.timeZone, 80);
  const preferredSchedule = cleanText_(p.preferredSchedule, 160);
  const learningGoals = cleanText_(p.learningGoals, 800);
  const notes = cleanText_(p.notes, 1000);
  const deliveryMode = "Online";
  const now = new Date();

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let saved;
  try {
    const ss = SpreadsheetApp.openById(AHE_CONFIG.SPREADSHEET_ID);
    const programsSheet = requiredSheet_(ss, "Programs");
    ensureProgramAvailable_(programsSheet, programId);

    const applicationsSheet = requiredSheet_(ss, "Applications");
    const learnersSheet = requiredSheet_(ss, "Learners");
    const guardiansSheet = requiredSheet_(ss, "Guardians");
    const consentSheet = requiredSheet_(ss, "Consent Records");
    const communicationsSheet = requiredSheet_(ss, "Communications");
    assertHeaders_(applicationsSheet, ["ApplicationID", "SubmittedAt", "ProgramID", "LearnerID", "GuardianID", "ApplicantType", "ApplicationStatus", "ClientRequestID", "PreferredSchedule", "DeliveryMode", "PrivacyNoticeVersion", "PrivacyAcknowledgedAt"]);
    assertHeaders_(learnersSheet, ["LearnerID", "FirstName", "AgeAtApplication", "AgeGroup", "CreatedAt", "UpdatedAt"]);
    assertHeaders_(guardiansSheet, ["GuardianID", "FullName", "Email", "Phone", "RelationshipToLearner", "CreatedAt", "UpdatedAt"]);
    assertHeaders_(consentSheet, ["ConsentID", "ApplicationID", "GuardianID", "ConsentType", "PolicyVersion", "ConsentStatus", "AcceptedAt", "EvidenceSource", "VerificationStatus"]);
    assertHeaders_(communicationsSheet, ["CommunicationID", "ApplicationID", "Timestamp", "Channel", "Direction", "Recipient", "Subject", "MessageType", "DeliveryStatus"]);
    const applicationsHeaders = headers_(applicationsSheet);
    const requestIdCol = applicationsHeaders.indexOf("ClientRequestID") + 1;
    const applicationIdCol = applicationsHeaders.indexOf("ApplicationID") + 1;
    if (!requestIdCol || !applicationIdCol) {
      throw new Error("The Applications worksheet needs the V2 columns. Please ask the administrator to complete the database setup.");
    }

    const existing = findRequest_(applicationsSheet, requestIdCol, applicationIdCol, requestId);
    if (existing) {
      saved = { ok: true, duplicate: true, applicationId: existing, message: "This application has already been received." };
    } else {
      const learnerId = newId_("AHE-LRN");
      const guardianId = isMinor ? newId_("AHE-GDN") : "";
      const applicationId = newId_("AHE-APP");

      appendObject_(learnersSheet, {
        LearnerID: learnerId,
        FirstName: learnerFirstName,
        LastName: learnerLastName,
        AgeAtApplication: age,
        AgeGroup: isMinor ? "Minor" : "Adult",
        Country: learnerCountry,
        PreferredLanguage: preferredLanguage,
        SelfReportedEnglishLevel: englishLevel,
        Email: learnerEmail,
        Phone: learnerPhone,
        CreatedAt: now,
        UpdatedAt: now
      });

      if (isMinor) {
        appendObject_(guardiansSheet, {
          GuardianID: guardianId,
          FullName: guardian.name,
          Email: guardian.email,
          Phone: guardian.phone,
          RelationshipToLearner: guardian.relationship,
          Country: learnerCountry,
          PreferredContactMethod: "Email",
          CreatedAt: now,
          UpdatedAt: now
        });
      }

      appendObject_(applicationsSheet, {
        ApplicationID: applicationId,
        SubmittedAt: now,
        ProgramID: programId,
        TrackID: "",
        SessionID: "",
        LearnerID: learnerId,
        GuardianID: guardianId,
        ApplicantType: applicantType,
        SelfReportedEnglishLevel: englishLevel,
        LearningGoals: learningGoals,
        PreferredLanguage: preferredLanguage,
        TimeZone: timeZone,
        ApplicationStatus: "Pending",
        AdminNotes: "",
        DecisionAt: "",
        Source: "Website",
        PreferredSchedule: preferredSchedule,
        DeliveryMode: deliveryMode,
        PrivacyNoticeVersion: AHE_CONFIG.PRIVACY_NOTICE_VERSION,
        PrivacyAcknowledgedAt: now,
        ClientRequestID: requestId
      });

      if (isMinor) {
        appendObject_(consentSheet, {
          ConsentID: newId_("AHE-CNS"),
          ApplicationID: applicationId,
          GuardianID: guardianId,
          ConsentType: "Guardian application and contact consent",
          PolicyVersion: AHE_CONFIG.GUARDIAN_CONSENT_VERSION,
          ConsentStatus: "Granted",
          AcceptedAt: now,
          EvidenceSource: "Website form",
          Notes: "Self-attested by the submitting guardian; identity and legal authority have not been independently verified. Administrator verification is required before admission approval.",
          VerificationStatus: "Pending Verification"
        });
      }

      saved = {
        ok: true,
        duplicate: false,
        applicationId: applicationId,
        learnerId: learnerId,
        guardianId: guardianId,
        programId: programId,
        applicantType: applicantType,
        notificationRecipient: isMinor ? guardian.email : learnerEmail,
        learnerFirstName: learnerFirstName,
        learnerAge: age
      };
    }
  } finally {
    lock.releaseLock();
  }

  if (saved.duplicate) return saved;

  const recipient = saved.notificationRecipient;
  const adminSubject = "New Adam Haroon Education application — " + saved.applicationId;
  const adminBody = [
    "NEW APPLICATION — ADAM HAROON EDUCATION",
    "Application reference: " + saved.applicationId,
    "Program ID: " + saved.programId,
    "Learner: " + saved.learnerFirstName,
    "Age: " + saved.learnerAge,
    "Applicant type: " + saved.applicantType,
    "Delivery: Online",
    "Applicant contact: " + recipient,
    "Status: Pending",
    "",
    "Please review the application in the private Google Sheets database. Admission has not been approved automatically."
  ].join("\n");

  let adminDeliveryStatus = "Sent";
  try {
    MailApp.sendEmail({
      to: AHE_CONFIG.NOTIFICATION_EMAIL,
      subject: adminSubject,
      body: adminBody,
      name: "Adam Haroon Education"
    });
  } catch (mailError) {
    adminDeliveryStatus = "Failed";
    console.error("AHE admin notification failed: " + mailError);
  }
  logCommunication_(saved.applicationId, AHE_CONFIG.NOTIFICATION_EMAIL, adminSubject,
    "New application admin notification", adminDeliveryStatus);

  const applicantSubject = "We received your Adam Haroon Education application — " + saved.applicationId;
  const applicantBody = [
    "Thank you for applying to Adam Haroon Education.",
    "",
    "Application reference: " + saved.applicationId,
    "Learner: " + saved.learnerFirstName,
    "Program: " + saved.programId,
    "Status: Pending review",
    "",
    "This message confirms receipt only. It does not confirm admission or reserve a class place.",
    "Our team will review the application and contact you about the next steps.",
    "",
    "Adam Haroon Education"
  ].join("\n");
  let applicantDeliveryStatus = "Sent";
  try {
    MailApp.sendEmail({
      to: recipient,
      subject: applicantSubject,
      body: applicantBody,
      name: "Adam Haroon Education"
    });
  } catch (mailError) {
    applicantDeliveryStatus = "Failed";
    console.error("AHE applicant acknowledgement failed: " + mailError);
  }
  logCommunication_(saved.applicationId, recipient, applicantSubject,
    "Application receipt acknowledgement", applicantDeliveryStatus);

  return {
    ok: true,
    applicationId: saved.applicationId,
    message: "Application received. Admission is not confirmed; the team will contact the applicant after review."
  };
}

function logCommunication_(applicationId, recipient, subject, messageType, deliveryStatus) {
  try {
    const ss = SpreadsheetApp.openById(AHE_CONFIG.SPREADSHEET_ID);
    appendObject_(requiredSheet_(ss, "Communications"), {
      CommunicationID: newId_("AHE-COM"),
      ApplicationID: applicationId,
      Timestamp: new Date(),
      Channel: "Email",
      Direction: "Outbound",
      Recipient: recipient,
      Subject: subject,
      MessageType: messageType,
      DeliveryStatus: deliveryStatus,
      ProviderReference: "",
      AdminUser: "System"
    });
  } catch (logError) {
    console.error("AHE communication log failed: " + logError);
  }
}

function ensureProgramAvailable_(sheet, programId) {
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) throw new Error("No programs are configured. Please contact the academy.");
  const heads = data[0].map(String);
  const idIndex = heads.indexOf("ProgramID");
  const statusIndex = heads.indexOf("ProgramStatus");
  if (idIndex < 0 || statusIndex < 0) throw new Error("The Programs worksheet is missing required columns.");
  const row = data.slice(1).find(r => String(r[idIndex]) === programId);
  if (!row) throw new Error("Please select a valid English program.");
  const state = String(row[statusIndex] || "");
  if (state === "Closed" || state === "Archived") throw new Error("This program is not currently accepting applications.");
}

function assertHeaders_(sheet, required) {
  const existing = headers_(sheet);
  const missing = required.filter(name => existing.indexOf(name) === -1);
  if (missing.length) {
    throw new Error("The " + sheet.getName() + " worksheet is missing required columns: " + missing.join(", "));
  }
}

function appendObject_(sheet, record) {
  const heads = headers_(sheet);
  const missing = Object.keys(record).filter(k => heads.indexOf(k) === -1);
  if (missing.length) throw new Error("The " + sheet.getName() + " worksheet is missing columns: " + missing.join(", "));
  const row = heads.map(h => Object.prototype.hasOwnProperty.call(record, h) ? safeCellValue_(record[h]) : "");
  sheet.appendRow(row);
}

function headers_(sheet) {
  const lastColumn = sheet.getLastColumn();
  if (lastColumn < 1) throw new Error("The " + sheet.getName() + " worksheet has no header row.");
  return sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(h => String(h).trim());
}

function requiredSheet_(ss, name) {
  const sheet = ss.getSheetByName(name);
  if (!sheet) throw new Error("Required worksheet not found: " + name);
  return sheet;
}

function findRequest_(sheet, requestIdCol, applicationIdCol, requestId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return "";
  const found = sheet.getRange(2, requestIdCol, lastRow - 1, 1)
    .createTextFinder(requestId).matchEntireCell(true).findNext();
  if (!found) return "";
  return String(sheet.getRange(found.getRow(), applicationIdCol).getDisplayValue() || "");
}

function requiredText_(value, label, maxLength) {
  const text = cleanText_(value, maxLength);
  if (!text) throw new Error(label + " is required.");
  return text;
}

function cleanText_(value, maxLength) {
  return String(value == null ? "" : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, maxLength || 1000);
}

function safeCellValue_(value) {
  if (value instanceof Date || typeof value === "number" || value === "") return value;
  if (typeof value === "boolean") return value;
  const text = String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ""));
}

function newId_(prefix) {
  return prefix + "-" + Utilities.getUuid().replace(/-/g, "").slice(0, 12).toUpperCase();
}

function safePublicError_(error) {
  const message = cleanText_(error && error.message ? error.message : "The application could not be processed.", 240);
  return message || "The application could not be processed. Please try again later.";
}

function postMessageResponse_(requestId, result) {
  const payload = {
    channel: AHE_CONFIG.RESPONSE_CHANNEL,
    requestId: requestId,
    ok: Boolean(result && result.ok),
    applicationId: result && result.applicationId ? result.applicationId : "",
    message: result && result.message ? result.message : "",
    code: result && result.code ? result.code : ""
  };
  const json = JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const html = "<!doctype html><html><head><meta charset='utf-8'></head><body>" +
    "<script>(function(){var message=" + json + ";try{window.top.postMessage(message,'*');}catch(e){}})();</script>" +
    "<p>Application response processed.</p></body></html>";
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
