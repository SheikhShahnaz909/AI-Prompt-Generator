import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { id:"content",    label:"Content Writing", icon:"✍️", color:"#7c3aed" },
  { id:"image",      label:"Image Gen",       icon:"🎨", color:"#a855f7" },
  { id:"coding",     label:"Coding & Dev",    icon:"💻", color:"#6366f1" },
  { id:"marketing",  label:"Marketing",       icon:"📣", color:"#8b5cf6" },
  { id:"business",   label:"Business",        icon:"💡", color:"#7c3aed" },
  { id:"brainstorm", label:"Brainstorm",      icon:"🧠", color:"#a78bfa" },
];

const PROMPT_TYPES = {
  content:    ["Blog Post","Article","Newsletter","Social Media","Product Description"],
  image:      ["Portrait","Landscape","Abstract","Concept Art","Logo Design"],
  coding:     ["Function","API Endpoint","React Component","Algorithm","Bug Fix"],
  marketing:  ["Ad Copy","Email Campaign","Landing Page","Tagline","Sales Script"],
  business:   ["Startup Idea","Business Plan","Pitch Deck","Market Analysis","Revenue Model"],
  brainstorm: ["Mind Map","Problem Solving","Creative Ideas","Decision Framework","SWOT Analysis"],
};

const TONES   = ["Professional","Casual","Friendly","Persuasive","Humorous","Formal","Inspirational"];
const LENGTHS = [
  { id:"short",    label:"Short",    sub:"~4 sentences",   rule:"3-4 sentences MAXIMUM. Be sharp and concise." },
  { id:"medium",   label:"Medium",   sub:"2-3 paragraphs", rule:"2-3 short paragraphs." },
  { id:"long",     label:"Long",     sub:"4-6 paragraphs", rule:"4-6 detailed paragraphs." },
  { id:"detailed", label:"Detailed", sub:"Comprehensive",  rule:"Full comprehensive coverage with examples." },
];

function OrbCanvas({ dark }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current, ctx = c.getContext("2d");
    let W = c.width = window.innerWidth, H = c.height = window.innerHeight;
    const orbs = [
      { x:W*0.15, y:H*0.25, r:320, vx:0.18, vy:0.12, hue:270 },
      { x:W*0.80, y:H*0.55, r:280, vx:-0.14, vy:0.18, hue:250 },
      { x:W*0.50, y:H*0.80, r:240, vx:0.10, vy:-0.16, hue:290 },
    ];
    let raf;
    const draw = () => {
      ctx.clearRect(0,0,W,H);
      orbs.forEach(o => {
        o.x+=o.vx; o.y+=o.vy;
        if(o.x<-o.r||o.x>W+o.r) o.vx*=-1;
        if(o.y<-o.r||o.y>H+o.r) o.vy*=-1;
        const alpha = dark ? 0.13 : 0.07;
        const g = ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r);
        g.addColorStop(0,`hsla(${o.hue},80%,55%,${alpha})`);
        g.addColorStop(1,`hsla(${o.hue},80%,40%,0)`);
        ctx.fillStyle=g;
        ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,Math.PI*2); ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    const resize = () => { W=c.width=window.innerWidth; H=c.height=window.innerHeight; };
    window.addEventListener("resize",resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize",resize); };
  },[dark]);
  return <canvas ref={ref} style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0}}/>;
}

export default function App() {
  const [dark,        setDark]        = useState(true);
  const [cat,         setCat]         = useState("content");
  const [ptype,       setPtype]       = useState("Blog Post");
  const [tone,        setTone]        = useState("Professional");
  const [length,      setLength]      = useState("short");
  const [topic,       setTopic]       = useState("");
  const [loading,     setLoading]     = useState(false);
  const [result,      setResult]      = useState("");
  const [error,       setError]       = useState("");
  const [copied,      setCopied]      = useState(false);
  const [history,     setHistory]     = useState([]);
  const [favorites,   setFavorites]   = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showFavs,    setShowFavs]    = useState(false);
  const [toast,       setToast]       = useState("");
  const [isFaved,     setIsFaved]     = useState(false);

  const activeCat = CATEGORIES.find(c=>c.id===cat);
  const activeLen = LENGTHS.find(l=>l.id===length);
  const wordCount = result ? result.trim().split(/\s+/).filter(Boolean).length : 0;
  const d = dark ? D : L; // theme object

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(""),2500); };
  const handleCat = id => { setCat(id); setPtype(PROMPT_TYPES[id][0]); setResult(""); setError(""); setIsFaved(false); };
  const clear = () => { setTopic(""); setResult(""); setError(""); setIsFaved(false); showToast("🧹 Cleared!"); };

  const generate = async () => {
    if (!topic.trim()) { setError("Enter a topic to generate a prompt."); return; }
    setLoading(true); setError(""); setResult(""); setIsFaved(false);
    try {
      const res = await fetch("http://localhost:5000/api/generate", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ category:activeCat?.label, promptType:ptype, tone, length, topic, lengthInstruction:activeLen?.rule }),
      });
      
      const contentType = res.headers.get("Content-Type");
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        if (data.error) throw new Error(data.error);
      }

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let generated = "";
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        generated += decoder.decode(value, { stream: true });
        setResult(generated);
      }
      
      const entry = { id:Date.now(), prompt:generated, topic, category:activeCat?.label, icon:activeCat?.icon, tone, length, time:new Date().toLocaleTimeString() };
      setHistory(prev=>[entry,...prev].slice(0,10));
      showToast("✨ Prompt generated!");
    } catch (err) { setError(err.message || "Cannot connect to backend. Run 'node server.js' first."); }
    finally { setLoading(false); }
  };

  const copy = () => { navigator.clipboard.writeText(result).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2000); showToast("📋 Copied!"); }); };

  const download = () => {
    const blob = new Blob([result],{type:"text/plain"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href=url; a.download=`prompt-${Date.now()}.txt`; a.click();
    URL.revokeObjectURL(url); showToast("💾 Downloaded!");
  };

  const toggleFavorite = () => {
    if (!result) return;
    if (isFaved) {
      setFavorites(prev=>prev.filter(f=>f.prompt!==result));
      setIsFaved(false); showToast("💔 Removed!");
    } else {
      const fav = { id:Date.now(), prompt:result, topic, category:activeCat?.label, icon:activeCat?.icon, time:new Date().toLocaleTimeString() };
      setFavorites(prev=>[fav,...prev].slice(0,20));
      setIsFaved(true); showToast("⭐ Saved to favorites!");
    }
  };

  const loadPrompt = (entry) => {
    setResult(entry.prompt); setTopic(entry.topic);
    if(entry.tone) setTone(entry.tone);
    if(entry.length) setLength(entry.length);
    setShowHistory(false); setShowFavs(false);
    showToast("📜 Prompt loaded!");
  };

  return (
    <>
      <style>{CSS(dark)}</style>
      <OrbCanvas dark={dark}/>

      {/* dot grid - only in dark mode */}
      {dark && <div style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none",backgroundImage:`radial-gradient(circle,rgba(139,92,246,0.18) 1px,transparent 1px)`,backgroundSize:"40px 40px",maskImage:"radial-gradient(ellipse 80% 80% at 50% 50%,black 40%,transparent 100%)"}}/>}

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}

      <div className="page">

        {/* NAV */}
        <nav className="nav">
          <div className="nav-logo">
            <div className="logo-mark">✦</div>
            <span className="logo-text">PromptAI</span>
          </div>
          <div className="nav-actions">
            <button className={`nav-btn ${showHistory?"nav-btn-on":""}`} onClick={()=>{setShowHistory(v=>!v);setShowFavs(false);}}>
              📜 History {history.length>0&&<span className="nav-badge">{history.length}</span>}
            </button>
            <button className={`nav-btn ${showFavs?"nav-btn-on":""}`} onClick={()=>{setShowFavs(v=>!v);setShowHistory(false);}}>
              ⭐ Favorites {favorites.length>0&&<span className="nav-badge">{favorites.length}</span>}
            </button>

            {/* DARK / LIGHT TOGGLE */}
            <button className="theme-toggle" onClick={()=>setDark(v=>!v)} title="Toggle theme">
              <div className={`toggle-track ${dark?"toggle-dark":"toggle-light"}`}>
                <div className="toggle-thumb">{dark?"🌙":"☀️"}</div>
              </div>
            </button>
          </div>
        </nav>

        {/* HISTORY PANEL */}
        {showHistory && (
          <div className="panel">
            <div className="panel-header">
              <span>📜 Recent Prompts</span>
              <button className="panel-close" onClick={()=>setShowHistory(false)}>✕</button>
            </div>
            {history.length===0
              ? <p className="panel-empty">No history yet. Generate a prompt!</p>
              : history.map(h=>(
                <div key={h.id} className="panel-item" onClick={()=>loadPrompt(h)}>
                  <div className="panel-item-top"><span>{h.icon} {h.category}</span><span className="panel-time">{h.time}</span></div>
                  <p className="panel-item-text">{h.prompt.slice(0,100)}...</p>
                </div>
              ))
            }
          </div>
        )}

        {/* FAVORITES PANEL */}
        {showFavs && (
          <div className="panel">
            <div className="panel-header">
              <span>⭐ Favorites</span>
              <button className="panel-close" onClick={()=>setShowFavs(false)}>✕</button>
            </div>
            {favorites.length===0
              ? <p className="panel-empty">No favorites yet. Star a prompt!</p>
              : favorites.map(f=>(
                <div key={f.id} className="panel-item">
                  <div className="panel-item-top">
                    <span onClick={()=>loadPrompt(f)} style={{cursor:"pointer",flex:1}}>{f.icon} {f.category} · {f.time}</span>
                    <button className="panel-remove" onClick={()=>setFavorites(p=>p.filter(x=>x.id!==f.id))}>✕</button>
                  </div>
                  <p className="panel-item-text" onClick={()=>loadPrompt(f)} style={{cursor:"pointer"}}>{f.prompt.slice(0,100)}...</p>
                </div>
              ))
            }
          </div>
        )}

        {/* HERO */}
        <section className="hero">
          <div className="hero-center">
            <h1 className="hero-title">Generate<br/><span className="gradient-text">Without Limits</span></h1>
            <p className="hero-sub">Craft perfectly structured AI prompts for any use case.<br/>Powerful. Instant. Completely free.</p>
            <div className="stats">
              <div className="stat"><span className="stat-icon">⚡</span><span className="stat-num">Instant</span><span className="stat-lbl">Generation</span></div>
              <div className="stat-div"/>
              <div className="stat"><span className="stat-icon">🔒</span><span className="stat-num">Private</span><span className="stat-lbl">Runs Locally</span></div>
              <div className="stat-div"/>
              <div className="stat"><span className="stat-icon">∞</span><span className="stat-num">Unlimited</span><span className="stat-lbl">Prompts</span></div>
            </div>
            <div className="scroll-cue"><div className="scroll-dot"/></div>
          </div>
        </section>

        {/* FORM */}
        <div className="form-wrap">
          <aside className="cat-sidebar">
            <p className="sidebar-label">Category</p>
            {CATEGORIES.map(c=>(
              <button key={c.id} className={`cat-card ${cat===c.id?"cat-active":""}`}
                onClick={()=>handleCat(c.id)}
                style={cat===c.id?{borderColor:`${c.color}70`,boxShadow:`0 0 28px ${c.color}25`,background:dark?`${c.color}18`:`${c.color}12`}:{}}
              >
                <span className="cat-card-icon">{c.icon}</span>
                <span className="cat-card-label">{c.label}</span>
                {cat===c.id&&<div className="cat-active-bar" style={{background:c.color}}/>}
              </button>
            ))}
          </aside>

          <div className="form-panel">
            <div className="field">
              <label className="field-label">Prompt Type</label>
              <div className="sel-wrap">
                <select className="sel" value={ptype} onChange={e=>setPtype(e.target.value)}>
                  {PROMPT_TYPES[cat].map(p=><option key={p}>{p}</option>)}
                </select>
                <span className="sel-icon">⌄</span>
              </div>
            </div>

            <div className="field">
              <label className="field-label">Tone</label>
              <div className="chips">
                {TONES.map(t=>(
                  <button key={t} className={`chip ${tone===t?"chip-on":""}`} onClick={()=>setTone(t)}>{t}</button>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="field-label">Length</label>
              <div className="len-row">
                {LENGTHS.map(l=>(
                  <button key={l.id} className={`len-card ${length===l.id?"len-on":""}`} onClick={()=>setLength(l.id)}>
                    <span className="len-name">{l.label}</span>
                    <span className="len-sub">{l.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                <label className="field-label" style={{marginBottom:0}}>Topic / Context</label>
                {topic && <button className="clear-btn" onClick={clear}>🧹 Clear</button>}
              </div>
              <div className="textarea-wrap">
                <textarea className="ta" placeholder={`Describe your ${activeCat?.label.toLowerCase()} topic...`} value={topic} onChange={e=>setTopic(e.target.value)} rows={4}/>
                <div className="ta-count">{topic.length} chars</div>
              </div>
            </div>

            <button className="cta-btn" onClick={generate} disabled={loading}>
              <div className="cta-glow"/>
              <span className="cta-inner">
                {loading?<><div className="spin"/>Generating...</>:<>✦ Generate Prompt</>}
              </span>
            </button>

            {error && <div className="err-box">⚠ {error}</div>}
          </div>
        </div>

        {/* RESULT */}
        {result && (
          <div className="result-wrap">
            <div className="result-topline"/>
            <div className="result-card">
              <div className="result-header">
                <div className="result-badge"><div className="live-dot"/>Prompt Ready</div>
                <div className="result-stats-row">
                  <span className="result-stat">{wordCount} words</span>
                  <span className="result-stat">{result.length} chars</span>
                  <span className="result-stat">{activeCat?.icon} {activeCat?.label}</span>
                  <span className="result-stat">{activeLen?.label}</span>
                </div>
              </div>
              <pre className="result-body">{result}</pre>
              <div className="result-actions">
                <button className={`btn-copy ${copied?"btn-copied":""}`} onClick={copy}>{copied?"✅ Copied!":"📋 Copy"}</button>
                <button className="btn-action" onClick={generate}>↻ Regenerate</button>
                <button className="btn-action" onClick={download}>💾 Download</button>
                <button className={`btn-action ${isFaved?"btn-faved":""}`} onClick={toggleFavorite}>{isFaved?"⭐ Saved":"☆ Favorite"}</button>
                <button className="btn-action btn-danger" onClick={()=>{setResult("");setIsFaved(false);}}>🗑 Discard</button>
              </div>
            </div>
          </div>
        )}

        
      </div>
    </>
  );
}

/* ═══════ THEME TOKENS ═══════ */
const D = {
  pageBg:       "#05030f",
  navBg:        "rgba(5,3,15,0.8)",
  navBorder:    "rgba(139,92,246,0.12)",
  text:         "#e2e8f0",
  textMuted:    "#64748b",
  textFaint:    "#334155",
  panelBg:      "rgba(124,58,237,0.08)",
  panelBorder:  "rgba(124,58,237,0.2)",
  cardBg:       "rgba(255,255,255,0.025)",
  cardBorder:   "rgba(255,255,255,0.07)",
  inputBg:      "rgba(255,255,255,0.03)",
  inputBorder:  "rgba(255,255,255,0.08)",
  chipBg:       "rgba(255,255,255,0.03)",
  chipBorder:   "rgba(255,255,255,0.08)",
  statsBg:      "rgba(255,255,255,0.03)",
  statsBorder:  "rgba(255,255,255,0.07)",
  resultBg:     "rgba(255,255,255,0.025)",
  resultBorder: "rgba(139,92,246,0.2)",
  resultBody:   "#cbd5e1",
  resultStatBg: "rgba(255,255,255,0.05)",
  sidebarLabel: "#334155",
  fieldLabel:   "#334155",
  selOption:    "#0f0921",
  toggleBg:     "rgba(124,58,237,0.3)",
  footerColor:  "#1e293b",
  shadow:       "0 40px 80px rgba(0,0,0,0.4)",
};

const L = {
  pageBg:       "linear-gradient(135deg,#fdf4ff 0%,#f0f4ff 40%,#faf0ff 100%)",
  navBg:        "rgba(255,255,255,0.85)",
  navBorder:    "rgba(168,85,247,0.2)",
  text:         "#1e1030",
  textMuted:    "#7c5cbf",
  textFaint:    "#b39ddb",
  panelBg:      "rgba(168,85,247,0.07)",
  panelBorder:  "rgba(168,85,247,0.25)",
  cardBg:       "rgba(255,255,255,0.75)",
  cardBorder:   "rgba(168,85,247,0.18)",
  inputBg:      "rgba(255,255,255,0.9)",
  inputBorder:  "rgba(168,85,247,0.25)",
  chipBg:       "rgba(255,255,255,0.7)",
  chipBorder:   "rgba(168,85,247,0.2)",
  statsBg:      "rgba(255,255,255,0.6)",
  statsBorder:  "rgba(168,85,247,0.2)",
  resultBg:     "rgba(255,255,255,0.9)",
  resultBorder: "rgba(168,85,247,0.3)",
  resultBody:   "#2d1b69",
  resultStatBg: "rgba(124,58,237,0.08)",
  sidebarLabel: "#b39ddb",
  fieldLabel:   "#b39ddb",
  selOption:    "#ffffff",
  toggleBg:     "rgba(234,179,8,0.2)",
  footerColor:  "#c4b5fd",
  shadow:       "0 8px 40px rgba(124,58,237,0.12), 0 2px 8px rgba(168,85,247,0.08)",
};

/* ═══════ CSS FUNCTION ═══════ */
const CSS = (dark) => {
  const d = dark ? D : L;
  return `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html{min-height:100%;} body{min-height:100vh;background:${d.pageBg};background-attachment:fixed;transition:background 0.5s;}

.page{min-height:100vh;background:transparent;font-family:'Sora',sans-serif;color:${d.text};position:relative;z-index:1;padding-bottom:80px;transition:color 0.3s;}

/* TOAST */
.toast{position:fixed;bottom:32px;left:50%;transform:translateX(-50%);background:${dark?"rgba(124,58,237,0.95)":"rgba(124,58,237,0.9)"};border:1px solid rgba(167,139,250,0.4);border-radius:100px;padding:12px 28px;font-size:0.85rem;font-weight:700;color:#fff;z-index:999;backdrop-filter:blur(12px);animation:toastIn 0.3s ease;box-shadow:0 8px 32px rgba(124,58,237,0.4);}
@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(20px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}

/* NAV */
.nav{display:flex;align-items:center;justify-content:space-between;padding:18px 32px;border-bottom:1px solid ${d.navBorder};backdrop-filter:blur(12px);background:${d.navBg};position:sticky;top:0;z-index:100;transition:all 0.3s;}
.nav-logo{display:flex;align-items:center;gap:10px;}
.logo-mark{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#7c3aed,#a855f7);display:flex;align-items:center;justify-content:center;font-size:1rem;color:#fff;box-shadow:0 0 16px rgba(124,58,237,0.5);}
.logo-text{font-size:1.1rem;font-weight:800;letter-spacing:-0.02em;color:${d.text};}
.nav-actions{display:flex;align-items:center;gap:10px;}
.nav-btn{background:${d.inputBg};border:1px solid ${d.inputBorder};border-radius:100px;padding:7px 16px;font-family:'Sora',sans-serif;font-size:0.75rem;font-weight:600;color:${d.textMuted};cursor:pointer;transition:all 0.2s;display:flex;align-items:center;gap:6px;}
.nav-btn:hover{color:#a78bfa;border-color:rgba(139,92,246,0.3);}
.nav-btn-on{background:rgba(124,58,237,0.12);border-color:rgba(124,58,237,0.4);color:#a78bfa;}
.nav-badge{background:#7c3aed;color:#fff;font-size:0.6rem;font-weight:800;border-radius:100px;padding:1px 6px;min-width:18px;text-align:center;}

/* THEME TOGGLE */
.theme-toggle{background:none;border:none;cursor:pointer;padding:4px;}
.toggle-track{width:52px;height:28px;border-radius:100px;position:relative;transition:all 0.3s;display:flex;align-items:center;padding:3px;}
.toggle-dark{background:rgba(124,58,237,0.35);border:1px solid rgba(124,58,237,0.4);}
.toggle-light{background:rgba(234,179,8,0.25);border:1px solid rgba(234,179,8,0.4);}
.toggle-thumb{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.8rem;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,0.2);transition:transform 0.3s cubic-bezier(0.34,1.56,0.64,1);}
.toggle-dark .toggle-thumb{transform:translateX(24px);}
.toggle-light .toggle-thumb{transform:translateX(0);}

/* PANELS */
.panel{max-width:1000px;margin:0 auto;padding:0 24px;animation:fadeUp 0.3s ease;}
.panel-header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;background:${d.panelBg};border:1px solid ${d.panelBorder};border-radius:14px 14px 0 0;font-size:0.88rem;font-weight:700;color:#a78bfa;margin-top:16px;}
.panel-close{background:none;border:none;color:${d.textMuted};cursor:pointer;font-size:1rem;transition:color 0.2s;}
.panel-close:hover{color:${d.text};}
.panel-empty{padding:24px;text-align:center;color:${d.textMuted};font-size:0.85rem;border:1px solid ${d.cardBorder};border-top:none;border-radius:0 0 14px 14px;background:${d.cardBg};}
.panel-item{padding:14px 20px;border:1px solid ${d.cardBorder};border-top:none;cursor:pointer;transition:background 0.2s;background:${d.cardBg};}
.panel-item:last-child{border-radius:0 0 14px 14px;}
.panel-item:hover{background:${dark?"rgba(124,58,237,0.06)":"rgba(124,58,237,0.04)"};}
.panel-item-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.75rem;font-weight:700;color:#6366f1;}
.panel-time{color:${d.textFaint};font-weight:500;}
.panel-item-text{font-size:0.8rem;color:${d.textMuted};line-height:1.5;font-family:'JetBrains Mono',monospace;}
.panel-remove{background:none;border:none;color:${d.textFaint};cursor:pointer;font-size:0.8rem;padding:2px 6px;border-radius:4px;transition:all 0.2s;}
.panel-remove:hover{background:rgba(239,68,68,0.1);color:#f87171;}

/* HERO */
.hero{position:relative;text-align:center;padding:80px 24px 64px;display:flex;align-items:center;justify-content:center;overflow:hidden;} .hero::before{content:"";position:absolute;inset:0;background:${dark?"transparent":"radial-gradient(ellipse at 60% 0%,rgba(168,85,247,0.12),transparent 60%),radial-gradient(ellipse at 20% 80%,rgba(99,102,241,0.1),transparent 50%)"}; pointer-events:none;}
.hero-center{position:relative;z-index:2;}
.hero-title{font-size:clamp(1.8rem,4vw,3rem);font-weight:800;line-height:1.05;letter-spacing:-0.03em;color:${dark?"#fff":d.text};margin-bottom:18px;animation:fadeDown 0.7s 0.1s ease both;}
.gradient-text{background:linear-gradient(135deg,#a855f7 0%,#7c3aed 30%,#6366f1 60%,#ec4899 100%);background-size:200% auto;-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:gradShift 4s linear infinite;}
@keyframes gradShift{0%{background-position:0% center;}100%{background-position:200% center;}}
.hero-sub{font-size:0.98rem;color:${d.textMuted};line-height:1.7;max-width:460px;margin:0 auto 32px;font-weight:300;animation:fadeDown 0.8s 0.2s ease both;}
.stats{display:inline-flex;align-items:center;gap:0;background:${d.statsBg};border:1px solid ${d.statsBorder};border-radius:20px;padding:6px;backdrop-filter:blur(10px);animation:fadeDown 0.9s 0.3s ease both;box-shadow:${dark?"0 0 40px rgba(124,58,237,0.15)":"0 4px 24px rgba(124,58,237,0.1)"};}
.stat{display:flex;flex-direction:column;align-items:center;gap:3px;padding:14px 28px;border-radius:14px;transition:background 0.2s;} .stat:hover{background:${dark?"rgba(124,58,237,0.12)":"rgba(124,58,237,0.07)"};}
.stat-icon{font-size:1.3rem;margin-bottom:2px;} .stat-num{font-size:0.9rem;font-weight:800;color:${dark?"#fff":d.text};letter-spacing:-0.02em;}
.stat-lbl{font-size:0.6rem;color:${d.textMuted};font-weight:600;text-transform:uppercase;letter-spacing:0.08em;}
.stat-div{width:1px;height:32px;background:${dark?"rgba(255,255,255,0.08)":"rgba(139,92,246,0.15)"};}
.scroll-cue{margin-top:32px;display:flex;justify-content:center;animation:fadeDown 1s 0.5s ease both;}
.scroll-dot{width:28px;height:44px;border:2px solid rgba(124,58,237,0.35);border-radius:100px;position:relative;}
.scroll-dot::after{content:'';position:absolute;top:6px;left:50%;transform:translateX(-50%);width:4px;height:8px;border-radius:4px;background:#a855f7;animation:scrollBounce 1.8s ease-in-out infinite;}
@keyframes scrollBounce{0%,100%{transform:translateX(-50%) translateY(0);opacity:1;}80%{transform:translateX(-50%) translateY(14px);opacity:0;}}
@keyframes fadeDown{from{opacity:0;transform:translateY(-20px);}to{opacity:1;transform:translateY(0);}}

/* FORM */
.form-wrap{display:flex;gap:20px;align-items:flex-start;max-width:1000px;margin:0 auto;padding:0 24px;animation:fadeUp 0.9s 0.2s ease both;}
.cat-sidebar{width:180px;flex-shrink:0;display:flex;flex-direction:column;gap:8px;}
.sidebar-label{font-size:0.65rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:${d.sidebarLabel};margin-bottom:4px;}
.cat-card{display:flex;align-items:center;gap:10px;background:${d.cardBg};border:1px solid ${d.cardBorder};border-radius:12px;padding:12px 14px;cursor:pointer;font-family:'Sora',sans-serif;font-size:0.78rem;font-weight:600;color:${d.textMuted};transition:all 0.22s cubic-bezier(0.34,1.56,0.64,1);position:relative;overflow:hidden;text-align:left;}
.cat-card:hover{transform:translateX(4px) scale(1.02);color:${dark?"#94a3b8":"#7c3aed"};border-color:rgba(139,92,246,0.3);}
.cat-active{color:${dark?"#e2e8f0":"#7c3aed"};transform:translateX(4px);}
.cat-card-icon{font-size:1.2rem;transition:transform 0.3s cubic-bezier(0.34,1.56,0.64,1);}
.cat-active .cat-card-icon{transform:scale(1.2) rotate(-8deg);}
.cat-card-label{flex:1;}
.cat-active-bar{position:absolute;left:0;top:20%;bottom:20%;width:3px;border-radius:0 3px 3px 0;}
.form-panel{flex:1;background:${d.cardBg};border:1px solid ${d.cardBorder};border-radius:24px;padding:32px;backdrop-filter:blur(20px);box-shadow:${d.shadow};}
.field{margin-bottom:26px;}
.field-label{display:block;font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:${d.fieldLabel};margin-bottom:10px;display:flex;align-items:center;gap:8px;}
.field-label::after{content:'';flex:1;height:1px;background:linear-gradient(to right,${dark?"rgba(51,65,85,0.5)":"rgba(139,92,246,0.15)"},transparent);}
.sel-wrap{position:relative;}
.sel{width:100%;background:${d.inputBg};border:1px solid ${d.inputBorder};border-radius:12px;color:${d.text};padding:13px 44px 13px 16px;font-family:'Sora',sans-serif;font-size:0.9rem;font-weight:500;outline:none;cursor:pointer;appearance:none;transition:all 0.2s;}
.sel:focus{border-color:rgba(139,92,246,0.5);box-shadow:0 0 0 3px rgba(139,92,246,0.1);}
.sel option{background:${d.selOption};}
.sel-icon{position:absolute;right:14px;top:50%;transform:translateY(-50%);color:${d.textMuted};pointer-events:none;}
.chips{display:flex;flex-wrap:wrap;gap:8px;}
.chip{background:${d.chipBg};border:1px solid ${d.chipBorder};border-radius:100px;padding:7px 16px;font-family:'Sora',sans-serif;font-size:0.78rem;font-weight:600;color:${d.textMuted};cursor:pointer;transition:all 0.18s;}
.chip:hover{border-color:rgba(139,92,246,0.35);color:#a78bfa;background:rgba(139,92,246,0.07);transform:translateY(-2px);}
.chip-on{background:rgba(124,58,237,0.18);border-color:rgba(124,58,237,0.5);color:#c4b5fd;box-shadow:0 0 14px rgba(124,58,237,0.2);}
.len-row{display:flex;gap:10px;}
.len-card{flex:1;background:${d.inputBg};border:1px solid ${d.inputBorder};border-radius:14px;padding:13px 8px;font-family:'Sora',sans-serif;color:${d.textMuted};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:all 0.2s;}
.len-card:hover{border-color:rgba(139,92,246,0.3);color:${dark?"#94a3b8":"#7c3aed"};transform:translateY(-3px);}
.len-on{background:rgba(124,58,237,0.12);border-color:rgba(124,58,237,0.45);color:#c4b5fd;box-shadow:0 6px 24px rgba(124,58,237,0.15);}
.len-name{font-size:0.82rem;font-weight:800;}
.len-sub{font-size:0.6rem;opacity:0.6;font-weight:400;}
.textarea-wrap{position:relative;}
.ta{width:100%;background:${d.inputBg};border:1px solid ${d.inputBorder};border-radius:14px;color:${d.text};padding:16px 18px 36px;font-family:'Sora',sans-serif;font-size:0.92rem;outline:none;resize:vertical;min-height:110px;line-height:1.7;transition:all 0.2s;}
.ta:focus{border-color:rgba(124,58,237,0.5);box-shadow:0 0 0 3px rgba(124,58,237,0.1);}
.ta::placeholder{color:${d.textFaint};}
.ta-count{position:absolute;bottom:12px;right:14px;font-size:0.68rem;color:${d.textFaint};font-weight:500;pointer-events:none;}
.clear-btn{background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:8px;padding:5px 12px;font-family:'Sora',sans-serif;font-size:0.72rem;font-weight:700;color:#f87171;cursor:pointer;transition:all 0.2s;}
.clear-btn:hover{background:rgba(239,68,68,0.15);transform:translateY(-1px);}
.cta-btn{width:100%;padding:18px;border:none;border-radius:16px;font-family:'Sora',sans-serif;font-size:1rem;font-weight:800;color:#fff;cursor:pointer;position:relative;overflow:hidden;background:linear-gradient(135deg,#7c3aed 0%,#a855f7 50%,#6366f1 100%);background-size:200% auto;transition:all 0.3s;letter-spacing:0.02em;}
.cta-glow{position:absolute;inset:-2px;background:linear-gradient(135deg,#9f7aea,#c084fc,#818cf8);border-radius:inherit;opacity:0;transition:opacity 0.3s;z-index:0;filter:blur(8px);}
.cta-btn:hover:not(:disabled) .cta-glow{opacity:0.5;}
.cta-btn:hover:not(:disabled){transform:translateY(-3px);box-shadow:0 16px 50px rgba(124,58,237,0.45);}
.cta-btn:disabled{opacity:0.5;cursor:not-allowed;}
.cta-inner{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:10px;}
@keyframes spin{to{transform:rotate(360deg);}}
.spin{width:18px;height:18px;border:2.5px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.7s linear infinite;}
.err-box{margin-top:14px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.22);border-radius:12px;padding:12px 16px;color:#fca5a5;font-size:0.85rem;}

/* RESULT */
.result-wrap{max-width:1000px;margin:32px auto 0;padding:0 24px;animation:fadeUp 0.5s ease both;}
.result-topline{height:2px;border-radius:2px;background:linear-gradient(to right,transparent,#7c3aed,#a855f7,#6366f1,transparent);box-shadow:0 0 20px rgba(124,58,237,0.5);}
.result-card{background:${d.resultBg};border:1px solid ${d.resultBorder};border-top:none;border-radius:0 0 20px 20px;overflow:hidden;box-shadow:0 0 60px rgba(124,58,237,0.08);}
.result-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:14px 22px;background:${dark?"rgba(124,58,237,0.08)":"rgba(124,58,237,0.05)"};border-bottom:1px solid ${dark?"rgba(124,58,237,0.12)":"rgba(124,58,237,0.1)"};}
.result-badge{display:flex;align-items:center;gap:8px;font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#a78bfa;}
.live-dot{width:7px;height:7px;border-radius:50%;background:#a855f7;box-shadow:0 0 8px #a855f7;animation:livePulse 1.5s ease infinite;}
@keyframes livePulse{0%,100%{transform:scale(1);opacity:1;}50%{transform:scale(1.5);opacity:0.5;}}
.result-stats-row{display:flex;gap:8px;flex-wrap:wrap;}
.result-stat{background:${d.resultStatBg};border-radius:6px;padding:3px 10px;font-size:0.68rem;color:${d.textMuted};font-weight:600;}
.result-body{padding:24px;font-family:'JetBrains Mono',monospace;font-size:0.83rem;color:${d.resultBody};line-height:1.9;white-space:pre-wrap;border-bottom:1px solid ${dark?"rgba(255,255,255,0.05)":"rgba(139,92,246,0.08)"};}
.result-actions{padding:14px 22px;display:flex;gap:8px;flex-wrap:wrap;}
.btn-copy{background:rgba(124,58,237,0.12);border:1px solid rgba(124,58,237,0.3);border-radius:10px;padding:9px 18px;font-family:'Sora',sans-serif;font-size:0.8rem;font-weight:700;color:#a78bfa;cursor:pointer;transition:all 0.2s;}
.btn-copy:hover{background:rgba(124,58,237,0.22);transform:translateY(-2px);}
.btn-copied{background:rgba(16,185,129,0.1)!important;border-color:rgba(16,185,129,0.3)!important;color:#34d399!important;}
.btn-action{background:${d.inputBg};border:1px solid ${d.inputBorder};border-radius:10px;padding:9px 18px;font-family:'Sora',sans-serif;font-size:0.8rem;font-weight:700;color:${d.textMuted};cursor:pointer;transition:all 0.2s;}
.btn-action:hover{color:${dark?"#94a3b8":"#7c3aed"};border-color:rgba(139,92,246,0.3);transform:translateY(-2px);}
.btn-faved{background:rgba(234,179,8,0.1)!important;border-color:rgba(234,179,8,0.3)!important;color:#fbbf24!important;}
.btn-danger:hover{background:rgba(239,68,68,0.08)!important;border-color:rgba(239,68,68,0.2)!important;color:#f87171!important;}


@keyframes fadeUp{from{opacity:0;transform:translateY(30px);}to{opacity:1;transform:translateY(0);}}

@media(max-width:700px){
  .form-wrap{flex-direction:column;}
  .cat-sidebar{width:100%;flex-direction:row;flex-wrap:wrap;}
  .cat-card{flex:1;min-width:calc(33% - 8px);flex-direction:column;gap:6px;text-align:center;justify-content:center;}
  .len-row{flex-wrap:wrap;}
  .len-card{min-width:calc(50% - 5px);}
  .nav{padding:14px 16px;flex-wrap:wrap;gap:10px;}
  .nav-actions{flex-wrap:wrap;}
  .result-actions{gap:6px;}
}
`};
