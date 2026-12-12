export type Lang="en"|"kn";
export type Paper={id:string;exam_id:string;title:string;paper_type:"PYQ"|"MOCK"|"SECTIONAL";year:number|null;subject:string|null;duration_minutes:number;total_marks:number;negative_marking:number;question_count:number;is_published:boolean};
// Student-facing question data deliberately contains no answer key or explanation.
export type Question={id:string;paper_id:string;question_number:number;subject:string;topic:string|null;question_en:string;question_kn:string;options_en:string[];options_kn:string[];difficulty:string};
export type AnswerReview=Question & {selected_option_index:number|null;correct_option_index:number;explanation_en:string|null;explanation_kn:string|null;official_key_note:string|null};
