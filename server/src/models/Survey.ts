export interface SurveyUrls {
  pre_survey?: string;
  survey_1?: string;
  survey_2?: string;
  survey_3?: string;
  survey_4?: string;
  post_survey?: string;
}

// Owner links point to the MS Forms "manage/edit" pages (not participant-facing).
// Keys match OWNER_LINK_FIELDS in SurveysTab.jsx. Defaults are defined there; entries
// here override them when set via PUT /config/owner-links.
export interface OwnerLinks {
  pre_experiment?: string;
  task_1?: string;
  task_2?: string;
  task_3?: string;
  task_4?: string;
  post_experiment?: string;
}

export interface IngestResult {
  key: string;
  xlsxName: string;
  status: "ok" | "missing" | "error";
  rowsIngested: number;
  error?: string;
}
