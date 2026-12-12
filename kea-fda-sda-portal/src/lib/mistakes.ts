import {supabase} from "./supabase";
export async function recordMistake(userId:string,questionId:string,isCorrect:boolean){
 if(!supabase) throw new Error("Supabase is not configured");
 const {data:old}=await supabase.from("user_mistakes").select("*").eq("user_id",userId).eq("question_id",questionId).maybeSingle();
 // A correct first-time answer is not a mistake. Only track wrong answers or questions already in revision.
 if(isCorrect&&!old)return;
 const consecutive=isCorrect?Math.min(2,(old?.consecutive_correct??0)+1):0;
 const row={user_id:userId,question_id:questionId,consecutive_correct:consecutive,last_result:isCorrect?"correct":"wrong",is_mastered:consecutive>=2,last_attempted_at:new Date().toISOString()};
 const {error}=await supabase.from("user_mistakes").upsert(row,{onConflict:"user_id,question_id"});
 if(error) throw error;
 // Offline-friendly mirror; Supabase remains source of truth across devices.
 const key=`kea-mistakes-${userId}`; const local=JSON.parse(localStorage.getItem(key)||"{}");
 local[questionId]=row; localStorage.setItem(key,JSON.stringify(local));
}
