export type LessonType = "video" | "reading" | "quiz" | "assignment" | "interactive" | "live";
export type ProgressStatus = "participated" | "submitted" | "completed";

export interface Course {
  id: number;
  slug: string;
  title: string;
  description: string;
  image_url?: string;
  instructor?: string;
  duration?: string;
  level?: string;
  category?: string;
  details?: string;
  enforce_order?: boolean;
  prerequisite_course_id?: number | null;
  published: boolean;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface CheckpointOption {
  text: string;
  isCorrect: boolean;
  misconception?: string;
  hint?: string;
}

export interface LessonCheckpoint {
  id: string;
  prompt: string;
  options: CheckpointOption[];
}

export interface PeerReviewCriterion {
  id: string;
  criterion: string;
  description: string;
  maxScore: number;
}

export interface PeerReviewConfig {
  enabled: boolean;
  requiredReviews: number;
  rubric: PeerReviewCriterion[];
}

export interface LessonContent {
  videoUrl?: string;
  notes?: string;
  markdown?: string;
  formUrl?: string;
  formId?: string;
  questions?: QuizQuestion[];
  instructions?: string;
  iframeUrl?: string;
  startTime?: string;
  durationMinutes?: number;
  meetUrl?: string;
  checkInCode?: string;
}

export interface CodeLabConfig {
  enabled: boolean;
  language: "python" | "r";
  title?: string;
  instructions?: string;
  starterCode: string;
  hiddenTests: string;
}

export interface Lesson {
  id: number;
  course_id: number;
  section_title: string;
  order_index: number;
  title: string;
  type: LessonType;
  require_previous?: boolean;
  content: LessonContent;
  checkpoints?: LessonCheckpoint[] | null;
  peer_review_config?: PeerReviewConfig | null;
  code_lab?: CodeLabConfig | null;
}

export interface QuizAnswerItem {
  question: string;
  answer: string;
  score?: number;
  maxPoints?: number;
}

export interface ProgressRow {
  id: number;
  user_id: string;
  lesson_id: number;
  status: ProgressStatus;
  score: number | null;
  max_score: number | null;
  submit_token: string | null;
  submission_note?: string | null;
  answers?: QuizAnswerItem[] | null;
  started_at: string;
  completed_at: string | null;
}
