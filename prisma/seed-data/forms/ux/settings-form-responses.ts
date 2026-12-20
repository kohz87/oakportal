// Made-up responses for "ZZ UX TEST Settings and signature". The signature answer is a mark the seed replaces with a drawn PNG.
import type { UxResponse } from "./ux-form-types";
import { UX_SIGNATURE_MARK } from "./ux-form-types";

export const SETTINGS_RESPONSES: UxResponse[] = [
  {
    name: "Test Person One", email: "test.person.one@example.com", daysAgo: 7, reviewStatus: "new", locale: "en", tags: ["signed", "urgent"],
    answers: { signed_name: "Test Person One", agree_terms: "Yes", notes: "Made-up notes one.", signature: UX_SIGNATURE_MARK },
    metadata: { companyIncorporation: {
        templateKey: "zz-ux-test", templateVersion: 1, profileVersion: 4, definitionHash: "zz", evaluatedAt: "2026-12-01T09:00:00.000Z",
        issues: [], ownershipTotal: "100", companyType: "Made-up type", nameSuffix: null, shareCount: "1000",
        partyRows: [
          {
            partyRowId: "party_zz_one", rowIndex: 0, kind: "Individual", name: "Test Person One", roles: ["Director", "Shareholder"],
            ownershipPercent: "100", shares: "1000", resident: true, nomineeShareholder: false, nomineeDirector: false,
            shareholderNominator: null, directorNominator: null,
          },
        ],
        ssic: { catalogue: "Made-up list", primary: null, secondary: null },
        definitionSnapshot: [],
      } },
  },
  {
    name: "Test Person Two", email: "test.person.two@example.com", daysAgo: 12, reviewStatus: "reviewed", locale: "en",
    answers: { signed_name: "Test Person Two", agree_terms: "Yes", signature: UX_SIGNATURE_MARK },
  },
  {
    name: "Test Person Three", email: "test.person.three@example.com", daysAgo: 20, reviewStatus: "needs_follow_up", locale: "en",
    answers: { signed_name: "Test Person Three", agree_terms: "No", notes: "Made-up notes three.", signature: UX_SIGNATURE_MARK },
    aiReview: "warning",
  },
  {
    name: "Test Person Four", email: "test.person.four@example.com", daysAgo: 29, reviewStatus: "archived", locale: "zh",
    answers: { signed_name: "Test Person Four", agree_terms: "Yes", notes: "Made-up notes four.", signature: UX_SIGNATURE_MARK },
    aiReview: "resolved",
  },
  {
    name: "Test Person Five", email: "test.person.five@example.com", daysAgo: 39, reviewStatus: "new", locale: "en",
    answers: { signed_name: "Test Person Five", agree_terms: "Yes", signature: UX_SIGNATURE_MARK },
    aiReview: "clear",
  },
  {
    name: "Test Person Six", email: "test.person.six@example.com", daysAgo: 55, reviewStatus: "reviewed", locale: "en",
    answers: { signed_name: "Test Person Six", agree_terms: "Yes", notes: "Made-up notes six.", signature: UX_SIGNATURE_MARK },
  },
];
