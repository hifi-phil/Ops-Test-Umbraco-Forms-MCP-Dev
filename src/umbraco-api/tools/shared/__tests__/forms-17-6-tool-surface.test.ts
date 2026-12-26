/**
 * The tool surface around the endpoints and parameters added partway through each Forms major
 * (every feature in FORMS_FEATURE_MIN_VERSIONS).
 *
 * Each tool for a mid-line endpoint must be wrapped in withFormsFeature with
 * the right feature, so older releases get a message naming the version they
 * need instead of a bare 404 - forget it on one tool and nothing else fails.
 * And the new query parameters older releases silently ignore stay out of the
 * tools' inputs.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { FORMS_FEATURE_MIN_VERSIONS, type FormsFeature } from "../forms-version.js";
import listFormsTool from "../../form/get/list-forms.js";
import searchRecordsTool from "../../record/get/search-records.js";
import getRecordMetadataTool from "../../record/get/get-record-metadata.js";
import getRecordPageNumberTool from "../../record/get/get-record-page-number.js";

const TOOLS_DIR = path.resolve(process.cwd(), "src/umbraco-api/tools");

const GATED_TOOLS: Record<string, FormsFeature> = {
  "recycle-bin/get/get-recycle-bin-root.ts": "recycleBin",
  "recycle-bin/get/get-recycle-bin-children.ts": "recycleBin",
  "recycle-bin/get/get-form-restore-destination.ts": "recycleBin",
  "recycle-bin/get/get-folder-restore-destination.ts": "recycleBin",
  "recycle-bin/put/restore-form.ts": "recycleBin",
  "recycle-bin/put/restore-folder.ts": "recycleBin",
  "recycle-bin/delete/delete-form-permanently.ts": "recycleBin",
  "recycle-bin/delete/delete-folder-permanently.ts": "recycleBin",
  "recycle-bin/delete/empty-recycle-bin.ts": "recycleBin",
  "form/get/list-form-versions.ts": "formVersions",
  "form/get/get-form-version.ts": "formVersions",
  "form/post/rollback-form-version.ts": "formVersions",
  "form/put/set-form-version-prevent-cleanup.ts": "formVersions",
  "form/get/get-form-audit-log.ts": "formAuditLog",
  "record/post/create-record.ts": "recordWrite",
  "record/delete/delete-record.ts": "recordWrite",
  "form/get/list-forms.ts": "formCollection",
  "form/get/search-forms.ts": "formSearch",
  "form/get/get-forms-are-referenced.ts": "formReferences",
  "form/get/get-form-referenced-by.ts": "formReferences",
  "form/get/get-form-referenced-descendants.ts": "formReferences",
  "form/get/get-form-tree-ancestors.ts": "treeAncestors",
  "data-source/get/get-data-source-ancestors.ts": "treeAncestors",
  "prevalue-source/get/get-prevalue-source-ancestors.ts": "treeAncestors",
  "prevalue-source/get/get-prevalue-source-text-file.ts": "prevalueSourceTextFile",
  "member/get/get-member-form-summaries.ts": "memberForms",
  "member/get/get-member-linkable-properties.ts": "memberForms",
  "analytics/post/query-analytics-origins-overview.ts": "analytics",
  "analytics/post/query-analytics-origins.ts": "analytics",
  "analytics/post/query-analytics-overview.ts": "analytics",
  "analytics/post/query-analytics-submissions-hourly.ts": "analytics",
  "analytics/post/query-analytics-submissions.ts": "analytics",
  "analytics/post/query-analytics-workflows.ts": "analytics",
};

describe("Forms 17.6 / 18.2 tool surface", () => {
  it.each(Object.entries(GATED_TOOLS))("%s is gated on %s", (file, feature) => {
    const source = readFileSync(path.join(TOOLS_DIR, file), "utf8");
    // The feature string may sit on the line after `withFormsFeature(`.
    expect(source).toMatch(new RegExp(`withFormsFeature\\(\\s*"${feature}"\\s*,`));
  });

  it("uses every FORMS_FEATURE_MIN_VERSIONS key on at least one tool", () => {
    const used = new Set<string>(Object.values(GATED_TOOLS));
    const unused = Object.keys(FORMS_FEATURE_MIN_VERSIONS).filter((feature) => !used.has(feature));
    expect(unused).toEqual([]);
  });

  it("gates the new features at 17.6.0 and 18.2.0 (and 19.0.0 on the 19 line)", () => {
    for (const feature of ["recycleBin", "formVersions", "formAuditLog", "recordWrite"] as const) {
      expect(FORMS_FEATURE_MIN_VERSIONS[feature]).toEqual({ 17: "17.6.0", 18: "18.2.0", 19: "19.0.0" });
    }
  });

  it("keeps list-forms' name filter out of its input (older releases ignore it)", () => {
    const keys = Object.keys(listFormsTool.inputSchema ?? {});
    expect(keys).toContain("cursor");
    expect(keys).not.toContain("filter");
  });

  it.each([
    ["search-records", searchRecordsTool],
    ["get-record-metadata", getRecordMetadataTool],
    ["get-record-page-number", getRecordPageNumberTool],
  ])("keeps IncludeAdditionalData and localTimeOffset out of %s", (_name, tool) => {
    const keys = Object.keys((tool as { inputSchema?: object }).inputSchema ?? {});
    expect(keys).toContain("formId");
    expect(keys).not.toContain("IncludeAdditionalData");
    expect(keys).not.toContain("localTimeOffset");
  });
});
