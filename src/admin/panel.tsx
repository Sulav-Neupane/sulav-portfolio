import {useEffect,useRef,useState} from "react";
import type {Project, Social} from "../project";

async function request(path:string, method:string, body?:unknown){
  const res=await fetch(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const result=await res.json();
  if(!res.ok) throw Error(result.error||"Could not save.");
  return result;
}

async function readPicture(file:File){
  if(!file.size)return undefined;
  if(file.size>2*1024*1024)throw Error("Choose an image under 2 MB.");
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}

export default function Admin(){
  const [cards,setCards]=useState<Project[]>([]),[links,setLinks]=useState<Social[]>([]);
  const [editing,edit]=useState<Project|null>(null),[busy,working]=useState(false),[msg,say]=useState("");
  const formRef=useRef<HTMLFormElement>(null);
  async function refresh(withLinks=false){const r=await request("/api/portfolio","GET");setCards(r.cards);if(withLinks)setLinks(r.socials);}
  useEffect(()=>{refresh(true).catch(e=>say(e.message));},[]);
  async function run(fn:()=>Promise<void>){working(true);say("");try{await fn();}catch(e){say(e instanceof Error?e.message:"Could not save.");}finally{working(false);}}
  return <>
    <h2>{editing?"Edit card":"Add a project"}</h2>
    <form ref={formRef} key={editing?.id||"new"} onSubmit={e=>{
      e.preventDefault();const form=e.currentTarget;const data=new FormData(form);
      run(async()=>{
        const picture=data.get("picture") as File;
        const body={...Object.fromEntries(data),picture:undefined,image:await readPicture(picture),removeImage:data.has("removeImage")};
        await request(editing?"/admin/projects?id="+encodeURIComponent(editing.id!):"/admin/projects",editing?"PUT":"POST",body);
        await refresh();say(editing?"Card updated.":"Project published.");edit(null);form.reset();
      });
    }}>
      <label>GitHub repository<input type="url" name="url" required={!editing} defaultValue={editing?.url} placeholder="https://github.com/owner/repository"/></label>
      <label>Category<select name="category" defaultValue={editing?.category||"FPGA"}><option>FPGA</option><option>Data Science</option><option>Other</option></select></label>
      <label>Project title<input name="title" defaultValue={editing?.title} required={!!editing} maxLength={100} placeholder="Defaults to repository name"/></label>
      <label>Card description<textarea name="description" defaultValue={editing?.description} maxLength={500} placeholder="Defaults to the GitHub description"/></label>
      <label>Project details<textarea name="detail" defaultValue={editing?.detail} maxLength={5000}/></label>
      <label>Tags (comma separated)<input name="tags" defaultValue={editing?.tags?.join(", ")} placeholder="Python, Pandas"/></label>
      {editing?.image&&<img className="currentCover" src={editing.image} alt="Current project cover"/>}
      <label>Card picture (PNG, JPG, or WebP, up to 2 MB)<input type="file" name="picture" accept="image/png,image/jpeg,image/webp"/></label>
      <label>Picture description<input name="imageAlt" defaultValue={editing?.imageAlt} maxLength={200} placeholder="Describe what the picture shows"/></label>
      {editing?.image&&<label><span><input className="inlineCheck" type="checkbox" name="removeImage"/> Restore the default illustration</span></label>}
      <button disabled={busy}>{editing?"Save changes":"Publish project"}</button>
      {editing&&<button type="button" disabled={busy} onClick={()=>edit(null)}>Cancel editing</button>}
    </form>
    <p role="status">{msg}</p>
    <h2>Project cards</h2>
    {cards.map(p=><div className="manage" key={p.id}><span>{p.title}</span><div><button disabled={busy} onClick={()=>{edit(p);say("");formRef.current?.scrollIntoView({block:"start"});}}>Edit</button>
      {p.id?.startsWith("repo:")&&<button disabled={busy} onClick={()=>{if(confirm("Remove this project?"))run(async()=>{await request("/admin/projects?url="+encodeURIComponent(p.id!.slice(5)),"DELETE");if(editing?.id===p.id)edit(null);await refresh();say("Project removed.");});}}>Remove</button>}</div></div>)}
    <h2>Social links</h2>
    <p>These appear in About Me. Enter the full HTTPS address of each profile.</p>
    <form onSubmit={e=>{e.preventDefault();run(async()=>{await request("/admin/socials","PUT",{links});say("Social links saved.");});}}>
      {links.map((link,i)=><fieldset key={i}><legend>Link {i+1}</legend>{(["label","url"] as const).map(field=><label key={field}>{field==="label"?"Display name":"Profile URL"}<input required type={field==="url"?"url":"text"} maxLength={field==="url"?2000:50} value={link[field]} onChange={e=>setLinks(links.map((l,j)=>j===i?{...l,[field]:e.target.value}:l))}/></label>)}<button type="button" onClick={()=>setLinks(links.filter((_,j)=>j!==i))}>Remove link</button></fieldset>)}
      <button type="button" disabled={links.length>=12} onClick={()=>setLinks([...links,{label:"",url:""}])}>Add link</button>
      <button disabled={busy}>Save social links</button>
    </form>
  </>;
}
