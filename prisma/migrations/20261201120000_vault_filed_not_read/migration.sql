-- A vault document a person filed without a financial reading: it leaves "Pending review". Additive: one enum value, no row changes.
ALTER TYPE "PipelineStatus" ADD VALUE 'FILED_NOT_READ';
