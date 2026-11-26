// Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column).
// Regenerate when the Oakcloud schema changes; the migrator never reads that schema at run time.
export const SOURCE_FORMS_MORE = {
  FormUrlHealth: { table: "form_url_health", cols: {"id":"id","tenantId":"tenant_id","formId":"form_id","fieldKey":"field_key","checkedUrl":"checked_url","urlFingerprint":"url_fingerprint","classification":"classification","lastHttpStatus":"last_http_status","lastErrorCode":"last_error_code","lastErrorMessage":"last_error_message","consecutiveFailures":"consecutive_failures","lastCheckedAt":"last_checked_at","lastSucceededAt":"last_succeeded_at","warningActivatedAt":"warning_activated_at","createdAt":"created_at","updatedAt":"updated_at"} },
} as const;
