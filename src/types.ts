export interface Goal {
  id: string;
  outcome: string;
  purpose: string;
  plan: string;
  time: string;
  duration: string;
  done: boolean;
}

export interface JournalEntry {
  id: string; // date string YYYY-MM-DD
  date: string;
  quote: string;
  
  // Morning
  gratefulFor: string;
  affirmations: string;
  
  // Goals
  goals: Goal[];
  
  // Notes
  otherNotes: string;
  
  // Evening
  lessonsLearned: string;
  wins: string[];
  bestQuestionsDone: boolean;
  
  createdAt: number;
  updatedAt: number;
}

export interface AppState {
  isLocked: boolean;
  masterKey: string | null;
}
