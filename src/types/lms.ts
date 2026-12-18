export type LessonType = "video" | "reading" | "quiz" | "assignment" | "interactive";
export type ProgressStatus = "participated" | "submitted" | "completed";

export interface Course {
  id: number;
  slug: string;
  title: string;
  description: string;
  published: boolean;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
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
}

export interface Lesson {
  id: number;
  course_id: number;
  section_title: string;
  order_index: number;
  title: string;
  type: LessonType;
  content: LessonContent;
}

export interface ProgressRow {
  id: number;
  user_id: string;
  lesson_id: number;
  status: ProgressStatus;
  score: number | null;
  max_score: number | null;
  submit_token: string | null;
  started_at: string;
  completed_at: string | null;
}
