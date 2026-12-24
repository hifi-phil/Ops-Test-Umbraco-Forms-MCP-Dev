# API Endpoints Analysis

**Last Updated**: 24-12-2026

## Summary

| Collection | Tool Count |
|------------|------------|
| acceptance-tests | 1 |
| analytics | 6 |
| chained | 1 |
| config | 1 |
| data-source | 10 |
| data-source-type | 2 |
| email-template | 2 |
| export | 3 |
| field-type | 4 |
| folder | 7 |
| form | 33 |
| form-submission | 2 |
| form-template | 1 |
| licensing | 1 |
| media | 1 |
| member | 2 |
| picker | 4 |
| prevalue-source | 10 |
| prevalue-source-type | 2 |
| record | 11 |
| recycle-bin | 9 |
| theme | 1 |
| umbraco-server | 1 |
| updates | 1 |
| workflow-type | 2 |

**Total MCP Tools**: 118 in 25 collections

## Tools by Collection

### acceptance-tests (1)

- `get-acceptance-tests-system-info`

### analytics (6)

- `query-analytics-origins`
- `query-analytics-origins-overview`
- `query-analytics-overview`
- `query-analytics-submissions`
- `query-analytics-submissions-hourly`
- `query-analytics-workflows`

### chained (1)

- `get-chained-info`

### config (1)

- `get-forms-config`

### data-source (10)

- `create-data-source`
- `create-form-from-data-source`
- `delete-data-source`
- `get-data-source`
- `get-data-source-ancestors`
- `get-data-source-scaffold`
- `get-data-source-tree-root`
- `get-data-source-wizard-scaffold`
- `list-data-sources`
- `update-data-source`

### data-source-type (2)

- `get-data-source-type-by-id`
- `list-data-source-types`

### email-template (2)

- `get-email-template-tree-children`
- `get-email-template-tree-root`

### export (3)

- `download-export-file`
- `generate-form-export`
- `list-export-types`

### field-type (4)

- `get-field-type-by-id`
- `get-field-type-richtext-datatype`
- `list-field-type-validation-patterns`
- `list-field-types`

### folder (7)

- `create-folder`
- `delete-folder`
- `get-folder-by-id`
- `get-item-folder`
- `is-folder-empty`
- `move-folder`
- `update-folder`

### form (33)

- `add-form-fields`
- `copy-form`
- `copy-form-workflows`
- `create-form`
- `create-simple-form`
- `delete-form`
- `delete-form-field`
- `export-form`
- `get-form-audit-log`
- `get-form-by-id`
- `get-form-has-relations`
- `get-form-items-by-ids`
- `get-form-referenced-by`
- `get-form-referenced-descendants`
- `get-form-relations`
- `get-form-scaffold`
- `get-form-scaffold-by-template`
- `get-form-tree-ancestors`
- `get-form-tree-children`
- `get-form-tree-root`
- `get-form-version`
- `get-forms-are-referenced`
- `import-form`
- `list-all-forms`
- `list-form-versions`
- `list-forms`
- `move-form`
- `rollback-form-version`
- `search-forms`
- `set-form-version-prevent-cleanup`
- `update-form`
- `validate-form-field-settings`
- `validate-form-workflow-settings`

### form-submission (2)

- `get-form-definition`
- `submit-form-entry`

### form-template (1)

- `list-form-templates`

### licensing (1)

- `get-licensing-status`

### media (1)

- `get-media-by-path`

### member (2)

- `get-member-form-summaries`
- `get-member-linkable-properties`

### picker (4)

- `get-picker-document-type-properties`
- `list-picker-data-types`
- `list-picker-document-types`
- `refresh-picker-document-type-mappings`

### prevalue-source (10)

- `create-prevalue-source`
- `delete-prevalue-source`
- `get-prevalue-source`
- `get-prevalue-source-ancestors`
- `get-prevalue-source-scaffold`
- `get-prevalue-source-text-file`
- `get-prevalue-source-tree-root`
- `get-prevalue-source-values`
- `list-prevalue-sources`
- `update-prevalue-source`

### prevalue-source-type (2)

- `get-prevalue-source-type-by-id`
- `list-prevalue-source-types`

### record (11)

- `create-record`
- `delete-record`
- `execute-record-action`
- `get-record-audit-trail`
- `get-record-metadata`
- `get-record-page-number`
- `get-record-set-actions`
- `get-record-workflow-audit-trail`
- `retry-record-workflow`
- `search-records`
- `update-record`

### recycle-bin (9)

- `delete-folder-permanently`
- `delete-form-permanently`
- `empty-recycle-bin`
- `get-folder-restore-destination`
- `get-form-restore-destination`
- `get-recycle-bin-children`
- `get-recycle-bin-root`
- `restore-folder`
- `restore-form`

### theme (1)

- `list-themes`

### umbraco-server (1)

- `get-server-info`

### updates (1)

- `get-updates-version`

### workflow-type (2)

- `get-workflow-type-by-id`
- `list-workflow-types`

## Notes

- Counts and names are derived from the code: every non-test file under `src/umbraco-api/tools/<collection>/` (excluding `index.ts`, `shared/` helpers and `__tests__/`) that defines a `ToolDefinition` wrapped in `withStandardDecorators` or `withBodyDecorators`; the tool name is its `name` field.
- `chained` and `umbraco-server` are not Forms Management collections; `form-submission` is the Delivery API pair (see README).
- Endpoints deliberately left unimplemented are listed in `IGNORED_ENDPOINTS.md`.
