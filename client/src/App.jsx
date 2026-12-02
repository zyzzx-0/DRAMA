import React, { useEffect, useMemo, useState } from "react";
import { Search, Play, Plus, Info, Film, X, Clapperboard, Bookmark, LogIn, LogOut, Trash2, User, Sparkles, Menu, UploadCloud, ShieldCheck } from "lucide-react";

const API = "https://mujudrama-api.onrender.com/api";
const media = p => p?.startsWith("http") ? p : p ? `https://mujudrama-api.onrender.com${p}` : "";
const genres = ["Бүгд", "Адал явдал", "Драм", "Инээдэм", "Триллер", "Аймшиг", "Уран зөгнөлт", "Баримтат"];
const demo = [
  { id:"demo-1", title:"Шөнийн дохио", genre:"Триллер", year:2025, description:"Шөнийн радио хөтлөгч хачирхалтай дохио хүлээн авч, болох үйл явдлыг урьдчилан мэдэж эхэлнэ.", posterUrl:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900&q=85", hasVideo:false },
  { id:"demo-2", title:"Хязгааргүй аялал", genre:"Адал явдал", year:2024, description:"Нууцлаг ертөнцөөр аялах залуусын мартагдашгүй адал явдал.", posterUrl:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=700&q=85" },
  { id:"demo-3", title:"Неон мөрөөдөл", genre:"Уран зөгнөлт", year:2025, description:"Ирээдүйн хотод нэгэн нээлт бүхнийг өөрчилнө.", posterUrl:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=700&q=85" },
  { id:"demo-4", title:"Сүүлчийн зун", genre:"Драм", year:2023, description:"Олон жилийн дараа уулзсан найзуудын тухай дулаахан түүх.", posterUrl:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=700&q=85" },
  { id:"demo-5", title:"Зэрлэг хязгаар", genre:"Адал явдал", year:2024, description:"Алслагдсан онгон байгальд нуугдсан нууц.", posterUrl:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=700&q=85" },
  { id:"demo-6", title:"Хөх цаг", genre:"Драм", year:2022, description:"Гэр бүл, өөрчлөлт, гэртээ харих замын тухай өгүүлэмж.", posterUrl:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=700&q=85" }
];

export default function App() {
  const [movies,setMovies]=useState(demo), [query,setQuery]=useState(""), [genre,setGenre]=useState("Бүгд");
  const [selected,setSelected]=useState(null), [saved,setSaved]=useState([]), [user,setUser]=useState(null), [token,setToken]=useState(localStorage.getItem("fc_token")||"");
  const [authOpen,setAuthOpen]=useState(false), [adminOpen,setAdminOpen]=useState(false), [authMode,setAuthMode]=useState("login");
  const [notice,setNotice]=useState(""), [busy,setBusy]=useState(false), [menu,setMenu]=useState(false);
  const [form,setForm]=useState({name:"",email:"",password:""}), [movieForm,setMovieForm]=useState({title:"",genre:"Драм",year:String(new Date().getFullYear()),description:""});
  const [poster,setPoster]=useState(null), [video,setVideo]=useState(null), [playing,setPlaying]=useState(false);
const [proSearchId, setProSearchId] = useState("");
const [proUser, setProUser] = useState(null);
const [proMonths, setProMonths] = useState("1");
  async function request(path, options={}) {
    const headers={...(options.headers||{})};
    if(token) headers.Authorization=`Bearer ${token}`;
    if(options.body && !(options.body instanceof FormData)) headers["Content-Type"]="application/json";
    const response=await fetch(`${API}${path}`,{...options,headers});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.message||"Алдаа гарлаа.");
    return data;
  }
  async function refreshMovies() {
    try { const list=await request("/movies"); if(list.length) setMovies(list); else setMovies([]); }
    catch { setNotice("Сервер холбогдоогүй байна. Демо кинонуудыг харуулж байна."); }
  }
  useEffect(()=>{ refreshMovies(); },[]);
  useEffect(()=>{
    if(!token) return;
    request("/auth/me").then(u=>{setUser(u);setSaved(u.favorites||[]);}).catch(()=>{localStorage.removeItem("fc_token");setToken("");setUser(null);});
  },[token]);

  const featured=movies[0]||demo[0];
  const filtered=useMemo(()=>movies.filter(m=>(genre==="Бүгд"||m.genre===genre)&&m.title.toLowerCase().includes(query.toLowerCase())),[movies,genre,query]);
  const favoriteMovies=movies.filter(m=>saved.includes(m.id));

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true);
    try {
      const data=await request(`/auth/${authMode}`,{method:"POST",body:JSON.stringify(form)});
      localStorage.setItem("fc_token",data.token);setToken(data.token);setUser(data.user);setSaved(data.user.favorites||[]);
      setAuthOpen(false);setForm({name:"",email:"",password:""});setNotice("Амжилттай нэвтэрлээ!");
    } catch(err){setNotice(err.message);} finally{setBusy(false);}
  }
  function logout(){localStorage.removeItem("fc_token");setToken("");setUser(null);setSaved([]);setNotice("Системээс гарлаа.");}
  async function toggleSaved(id) {
    if(!token){setNotice("Дуртай кино хадгалахын тулд эхлээд нэвтэрнэ үү.");setAuthOpen(true);return;}
    try {const data=await request(`/favorites/${id}`,{method:"POST"});setSaved(data.favorites);}
    catch(err){setNotice(err.message);}
  }
  async function addMovie(e) {
    e.preventDefault(); if(!token)return;
    const data=new FormData(); Object.entries(movieForm).forEach(([k,v])=>data.append(k,v));
    if(poster)data.append("poster",poster); if(video)data.append("video",video);
    setBusy(true);
    try {
      const created=await request("/admin/movies",{method:"POST",body:data});
      setMovies(old=>[created,...old]);setAdminOpen(false);setMovieForm({title:"",genre:"Драм",year:String(new Date().getFullYear()),description:""});setPoster(null);setVideo(null);setNotice("Кино амжилттай нэмэгдлээ!");
    } catch(err){setNotice(err.message);} finally{setBusy(false);}
  }
  async function deleteMovie(id) {
    if(!window.confirm("Энэ киног устгах уу?"))return;
    try{await request(`/admin/movies/${id}`,{method:"DELETE"});setMovies(old=>old.filter(m=>m.id!==id));setSelected(null);setNotice("Кино устгагдлаа.");}
    catch(err){setNotice(err.message);}
  }
  async function searchProUser() {
  if (!proSearchId.trim()) {
    setNotice("Хэрэглэгчийн MUJ-ID оруулна уу.");
    return;
  }

  try {
    const data = await request(
      `/admin/users/${encodeURIComponent(proSearchId.trim())}`
    );
    setProUser(data);
  } catch (err) {
    setProUser(null);
    setNotice(err.message);
  }
}

async function activatePro() {
  if (!proUser) return;

  setBusy(true);
  try {
    const data = await request(
      `/admin/users/${encodeURIComponent(proUser.accountId)}/pro`,
      {
        method: "POST",
        body: JSON.stringify({ months: Number(proMonths) })
      }
    );

    setProUser({
      ...proUser,
      proExpiresAt: data.proExpiresAt,
      isPro: true
    });

    setNotice("PRO эрх амжилттай нээгдлээ!");
  } catch (err) {
    setNotice(err.message);
  } finally {
    setBusy(false);
  }
}
  const isAdmin=user?.role==="admin";

  return <div className="app">
    <header className="topbar">
      <a className="brand" href="#home"><span className="brand-mark"><Clapperboard size={19}/></span> MUJU<b>drama</b></a>
      <nav className={menu?"nav open":"nav"}><a href="#home">Нүүр</a><a href="#browse">Кино сан</a><a href="#favorites">Миний жагсаалт</a></nav>
      <div className="top-actions">
        <label className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Кино хайх..."/></label>
        {isAdmin&&<button className="admin-btn" onClick={()=>setAdminOpen(true)}><Plus size={16}/> Кино нэмэх</button>}
        {user?<button className="user-pill" onClick={logout}><User size={15}/>{user.name}<LogOut size={14}/></button>:<button className="admin-btn" onClick={()=>setAuthOpen(true)}><LogIn size={16}/> Нэвтрэх</button>}
        <button className="mobile-toggle" onClick={()=>setMenu(!menu)} aria-label="Цэс"><Menu/></button>
      </div>
    </header>

    <main>
      <section className="hero" id="home" style={{backgroundImage:`linear-gradient(90deg,#08090d 2%,rgba(8,9,13,.86) 38%,rgba(8,9,13,.12) 100%),linear-gradient(0deg,#08090d 0%,transparent 48%),url(${media(featured.posterUrl||featured.posterPath)})`}}>
        <div className="hero-content"><div className="eyebrow"><span className="live-dot"/> ТАНЫ КИНО ЕРТӨНЦ</div>
          <h1>{featured.title}</h1><div className="meta"><span>{featured.year}</span><i/><span>{featured.genre}</span><i/><span className="rating">HD</span></div>
          <p>{featured.description}</p><div className="hero-buttons"><button className="primary" onClick={()=>{setSelected(featured);setPlaying(false)}}><Play size={18} fill="currentColor"/> Кино үзэх</button><button className="secondary" onClick={()=>setSelected(featured)}><Info size={18}/> Дэлгэрэнгүй</button></div>
        </div><div className="hero-tag">ОНЦЛОХ КИНО <span>✦</span></div>
      </section>

      <section className="content-section" id="browse"><div className="section-heading"><div><span className="eyebrow">ӨӨРИЙНХӨӨ ДУРТАЙГ ОЛ</span><h2>Кино сан</h2></div><span className="count">{filtered.length} КИНО</span></div>
        <div className="filters">{genres.map(g=><button key={g} className={genre===g?"chip selected":"chip"} onClick={()=>setGenre(g)}>{g}</button>)}</div>
        {filtered.length?<div className="movie-grid">{filtered.map(m=><article className="movie-card" key={m.id} onClick={()=>{setSelected(m);setPlaying(false);}}>
          <div className="poster-wrap"><img src={media(m.posterUrl||m.posterPath)||"https://images.unsplash.com/photo-1489599849927-2ee91c1aee5f?w=700"} alt={m.title}/><div className="poster-overlay"><span className="play-circle"><Play fill="currentColor" size={19}/></span></div><button className={saved.includes(m.id)?"save saved":"save"} aria-label="Хадгалах" onClick={e=>{e.stopPropagation();toggleSaved(m.id)}}><Bookmark size={17} fill={saved.includes(m.id)?"currentColor":"none"}/></button></div>
          <div className="movie-info"><div><h3>{m.title}</h3><p>{m.year} <span>•</span> {m.genre}</p></div>{m.hasVideo&&<span className="video-badge">ВИДЕО</span>}</div>
        </article>)}</div>:<div className="empty"><Film size={30}/><h3>Кино олдсонгүй</h3><p>Өөр нэр эсвэл төрлөөр хайж үзээрэй.</p></div>}
      </section>

      <section className="content-section saved-section" id="favorites"><div className="section-heading"><div><span className="eyebrow">ТАНЫ СОНГОЛТ</span><h2>Миний жагсаалт</h2></div></div>
        {favoriteMovies.length?<div className="saved-line">{favoriteMovies.map(m=><button key={m.id} onClick={()=>setSelected(m)}>{m.title} ↗</button>)}</div>:<p className="muted">Дуртай кинондоо хадгалах тэмдэг дээр дарж нэмээрэй.</p>}
      </section>
    </main>
    <footer><a className="brand small" href="#"><span className="brand-mark"><Clapperboard size={15}/></span> MUJU<b>drama</b></a><span>Таны кино ертөнц · 2026</span><span className="footer-note"><ShieldCheck size={13}/> Зөвшөөрөлтэй контент байршуулна уу</span></footer>

    {notice&&<div className="toast" onClick={()=>setNotice("")}>{notice}<button><X size={14}/></button></div>}

    {selected&&<div className="modal-backdrop" onClick={()=>{setSelected(null);setPlaying(false);}}><div className="detail-modal" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>{setSelected(null);setPlaying(false);}}><X/></button>
      {playing?<div className="video-box">{selected.videoUrl?<video controls autoPlay src={media(selected.videoUrl)}/>:<div className="video-placeholder"><Film size={42}/><h3>Видео холбогдоогүй байна</h3><p>Энэ кинонд видео файл нэмээгүй байна.</p></div>}</div>:<div className="detail-image" style={{backgroundImage:`linear-gradient(0deg,#111 0%,transparent 70%),url(${media(selected.posterUrl||selected.posterPath)})`}}/>}
      <div className="detail-copy"><span className="eyebrow">{selected.genre} · {selected.year}</span><h2>{selected.title}</h2><p>{selected.description}</p><div className="detail-actions"><button className="primary" onClick={()=>setPlaying(true)}><Play fill="currentColor" size={17}/> Тоглуулах</button><button className="secondary" onClick={()=>toggleSaved(selected.id)}><Bookmark size={17}/> {saved.includes(selected.id)?"Хадгалсан":"Жагсаалтад нэмэх"}</button>{isAdmin&&<button className="danger" onClick={()=>deleteMovie(selected.id)}><Trash2 size={16}/> Устгах</button>}</div></div>
    </div></div>}

    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="form-modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setAuthOpen(false)}><X/></button><span className="eyebrow">MUJUdrama БҮРТГЭЛ</span><h2>{authMode==="login"?"Нэвтрэх":"Бүртгүүлэх"}</h2><p className="muted">Киноны жагсаалтаа хадгалахын тулд бүртгэлээрээ нэвтэрнэ үү.</p>
      <form onSubmit={submitAuth}>{authMode==="register"&&<label>Нэр<input required minLength="2" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Таны нэр"/></label>}<label>Имэйл<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="name@example.com"/></label><label>Нууц үг<input type="password" required minLength="8" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Хамгийн багадаа 8 тэмдэгт"/></label><button className="primary submit" disabled={busy}>{busy?"Түр хүлээнэ үү...":authMode==="login"?"Нэвтрэх":"Бүртгэл үүсгэх"}</button></form>
      <p className="switch-auth">{authMode==="login"?"Бүртгэлгүй юу?":"Бүртгэлтэй юу?"} <button onClick={()=>setAuthMode(authMode==="login"?"register":"login")}>{authMode==="login"?"Бүртгүүлэх":"Нэвтрэх"}</button></p>
    </div></div>}

    {adminOpen&&<div className="modal-backdrop" onClick={()=>setAdminOpen(false)}><div className="form-modal wide" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setAdminOpen(false)}><X/></button><span className="eyebrow">АДМИН УДИРДЛАГА</span><h2>Кино нэмэх</h2>
    <div className="pro-admin">
  <h3>PRO эрх удирдах</h3>
  <p className="muted">Хэрэглэгчийн MUJ-ID-аар хайж эрх нээнэ.</p>

  <div className="form-row">
    <input
      value={proSearchId}
      onChange={e => setProSearchId(e.target.value)}
      placeholder="MUJ-XXXXXXXX"
    />
    <button type="button" className="secondary" onClick={searchProUser}>
      Хайх
    </button>
  </div>

  {proUser && (
    <div className="pro-result">
      <h3>{proUser.name}</h3>
      <p>MUJ-ID: {proUser.accountId}</p>
      <p>Имэйл: {proUser.email}</p>
      <p>
        PRO төлөв: {proUser.isPro ? "Идэвхтэй" : "Идэвхгүй"}
      </p>
      <p>
        Дуусах хугацаа: {proUser.proExpiresAt
          ? new Date(proUser.proExpiresAt).toLocaleDateString("mn-MN")
          : "Байхгүй"}
      </p>

      <label>PRO багц сонгох</label>
      <select
        value={proMonths}
        onChange={e => setProMonths(e.target.value)}
      >
        <option value="1">1 сар — 13,000₮</option>
        <option value="2">2 сар — 20,000₮</option>
        <option value="6">6 сар — 45,000₮</option>
      </select>

      <button
        type="button"
        className="primary submit"
        disabled={busy}
        onClick={activatePro}
      >
        {busy ? "Түр хүлээнэ үү..." : "PRO эрх нээх"}
      </button>
    </div>
  )}
</div>
    <p className="muted">Киноны мэдээлэл, постер болон видео файлаа оруулна уу.</p>
      <form onSubmit={addMovie}><label>Киноны нэр<input required value={movieForm.title} onChange={e=>setMovieForm({...movieForm,title:e.target.value})} placeholder="Киноны нэр"/></label><div className="form-row"><label>Төрөл<select value={movieForm.genre} onChange={e=>setMovieForm({...movieForm,genre:e.target.value})}>{genres.filter(g=>g!=="Бүгд").map(g=><option key={g}>{g}</option>)}</select></label><label>Он<input type="number" value={movieForm.year} onChange={e=>setMovieForm({...movieForm,year:e.target.value})}/></label></div><label>Тайлбар<textarea value={movieForm.description} onChange={e=>setMovieForm({...movieForm,description:e.target.value})} placeholder="Киноны товч тайлбар"/></label>
      <label className="file-label"><UploadCloud size={17}/> Постер зураг (JPG, PNG, WebP · 5MB хүртэл)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPoster(e.target.files?.[0]||null)}/><small>{poster?.name||"Файл сонгоогүй"}</small></label>
      <label className="file-label"><Film size={17}/> Видео файл (MP4, WebM, Ogg · 1GB хүртэл)<input type="file" accept="video/mp4,video/webm,video/ogg" onChange={e=>setVideo(e.target.files?.[0]||null)}/><small>{video?.name||"Файл сонгоогүй"}</small></label>
      <button className="primary submit" disabled={busy}>{busy?"Байршуулж байна...":"Кино нэмэх"}</button></form>
    </div></div>}
  </div>;
}