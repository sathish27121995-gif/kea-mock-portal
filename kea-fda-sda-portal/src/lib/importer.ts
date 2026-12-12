import {supabase} from "./supabase";
export type ImportQuestion={question_number:number;subject:string;topic?:string|null;question_en:string;question_kn:string;options_en:string[];options_kn:string[];correct_option_index:number;explanation_en?:string|null;explanation_kn?:string|null;official_key_note?:string|null;difficulty?:"easy"|"moderate"|"difficult"|"tricky"};
export function validateImport(value:unknown): asserts value is ImportQuestion[]{
 if(!Array.isArray(value)||value.length===0) throw new Error("Paste a non-empty JSON array.");
 value.forEach((q,i)=>{const n=i+1;if(!q||typeof q!=="object")throw new Error(`Row ${n}: invalid object.`);
 const x=q as Record<string,unknown>;
 for(const k of ["question_number","subject","question_en","question_kn"]){if(x[k]===undefined||x[k]===null||x[k]==="")throw new Error(`Row ${n}: ${k} is required.`);}
 for(const k of ["options_en","options_kn"]){if(!Array.isArray(x[k])||x[k].length!==4||(x[k] as unknown[]).some(v=>typeof v!=="string"||!v.trim()))throw new Error(`Row ${n}: ${k} must contain four strings.`);}
 if(!Number.isInteger(x.correct_option_index)||Number(x.correct_option_index)<0||Number(x.correct_option_index)>3)throw new Error(`Row ${n}: correct_option_index must be 0, 1, 2 or 3.`);
 if(!Number.isInteger(x.question_number)||Number(x.question_number)<1)throw new Error(`Row ${n}: question_number must be positive.`);
 });
}
export async function importPaper(examCode:"FDA"|"SDA",paperType:"PYQ"|"MOCK"|"SECTIONAL",title:string,year:number|null,subject:string|null,questions:ImportQuestion[],duration:number,negative:number){
 if(!supabase) throw new Error("Supabase is not configured");
 const {data:exam,error:ee}=await supabase.from("exams").select("id").eq("code",examCode).single();if(ee)throw ee;
 const {data:paper,error:pe}=await supabase.from("papers").insert({exam_id:exam.id,title,paper_type:paperType,year,subject,duration_minutes:duration,negative_marking:negative,question_count:questions.length,total_marks:questions.length,is_published:false}).select().single();if(pe)throw pe;
 const rows=questions.map(q=>({...q,paper_id:paper.id,topic:q.topic??null,explanation_en:q.explanation_en??null,explanation_kn:q.explanation_kn??null,official_key_note:q.official_key_note??null,difficulty:q.difficulty??"moderate"}));
 const {error:qe}=await supabase.from("questions").insert(rows);
 if(qe){await supabase.from("papers").delete().eq("id",paper.id);throw qe;}
 return paper.id;
}
