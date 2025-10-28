-- Migration: Add playbook_data to analysis_reports
-- This stores the adaptive playbook for each analysis

ALTER TABLE public.analysis_reports
ADD COLUMN IF NOT EXISTS playbook_data JSONB DEFAULT NULL;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_analysis_reports_playbook_data 
ON public.analysis_reports USING GIN (playbook_data);

-- Comment for documentation
COMMENT ON COLUMN public.analysis_reports.playbook_data IS 
'Stores adaptive playbook data generated from analysis results. JSONB format with phases, steps, metrics, and check-ins.';
