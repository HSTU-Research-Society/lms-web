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

export interface Lesson {
  id: number;
  course_id: number;
  section_title: string;
  order_index: number;
  title: string;
  type: LessonType;
  content: LessonContent;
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
