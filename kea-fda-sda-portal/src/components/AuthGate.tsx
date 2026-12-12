import {useEffect,useState} from "react";import type {Session} from "@supabase/supabase-js";import {supabase} from "../lib/supabase";import {LogIn,LoaderCircle} from "lucide-react";
export default function AuthGate({children}:{children:(session:Session)=>React.ReactNode}){
 const [session,setSession]=useState<Session|null>(null);const [loading,setLoading]=useState(true);const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");
 useEffect(()=>{if(!supabase){setLoading(false);return;}supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe();},[]);
 async function signIn(e:React.FormEvent){e.preventDefault();if(!supabase)return;setError("");const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);}
 if(loading)return <div className="center"><LoaderCircle className="spin"/> Loading your preparation portal…</div>;
 if(!supabase)return <div className="auth-card"><h2>Connect Supabase</h2><p>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.</p></div>;
 if(!session)return <main className="auth-wrap"><form className="auth-card" onSubmit={signIn}><div className="brand-mark">K</div><h1>KEA FDA & SDA</h1><p className="muted">Your bilingual exam preparation portal</p><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="error">{error}</p>}<button className="primary full"><LogIn size={17}/> Sign in</button><small className="muted">One login for papers, practice, tests and progress.</small></form></main>;
 return <>{children(session)}</>;
}
