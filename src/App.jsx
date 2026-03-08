import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { id: "content", label: "Content Writing", icon: "✍️", color: "#7c3aed" },
  { id: "image",   label: "Image Gen",       icon: "🎨", color: "#a855f7" },
  { id: "coding",  label: "Coding & Dev",    icon: "💻", color: "#6366f1" },
  { id: "marketing",label:"Marketing",       icon: "📣", color: "#8b5cf6" },
  { id: "business",label: "Business",        icon: "💡", color: "#7c3aed" },
  { id: "brainstorm",label:"Brainstorm",     icon: "🧠", color: "#a78bfa" },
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
  { id:"short",    label:"Short",    sub:"~4 sentences",    rule:"3-4 sentences MAXIMUM. Be sharp and concise." },
  { id:"medium",   label:"Medium",   sub:"2-3 paragraphs",  rule:"2-3 short paragraphs." },
  { id:"long",     label:"Long",     sub:"4-6 paragraphs",  rule:"4-6 detailed paragraphs." },
  { id:"detailed", label:"Detailed", sub:"Comprehensive",   rule:"Full comprehensive coverage with examples." },
];

function OrbCanvas() {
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
        o.x += o.vx; o.y += o.vy;
        if (o.x < -o.r || o.x > W+o.r) o.vx *= -1;
        if (o.y < -o.r || o.y > H+o.r) o.vy *= -1;
        const g = ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r);
        g.addColorStop(0, `hsla(${o.hue},80%,55%,0.13)`);
        g.addColorStop(1, `hsla(${o.hue},80%,40%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,Math.PI*2); ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    const resize = () => { W=c.width=window.innerWidth; H=c.height=window.innerHeight; };
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:0 }} />;
}

function Grid() {
  return (
    <div style={{
      position:"fixed", inset:0, zIndex:0, pointerEvents:"none",
      backgroundImage:`radial-gradient(circle, rgba(139,92,246,0.18) 1px, transparent 1px)`,
      backgroundSize:"40px 40px",
      maskImage:"radial-gradient(ellipse 80% 80% at 50% 50%, black 40%, transparent 100%)",
    }}/>
  );
}

export default function App() {
  const [cat,    setCat]    = useState("content");
  const [ptype,  setPtype]  = useState("Blog Post");
  const [tone,   setTone]   = useState("Professional");
  const [length, setLength] = useState("short");
  const [topic,  setTopic]  = useState("");
  const [loading,setLoading]= useState(false);
  const [result, setResult] = useState("");
  const [error,  setError]  = useState("");
  const [copied, setCopied] = useState(false);
  const [chars,  setChars]  = useState(0);

  const activeCat = CATEGORIES.find(c=>c.id===cat);
  const activeLen = LENGTHS.find(l=>l.id===length);

  const handleCat = id => { setCat(id); setPtype(PROMPT_TYPES[id][0]); setResult(""); setError(""); };

  const generate = async () => {
    if (!topic.trim()) { setError("Enter a topic to generate a prompt."); return; }
    setLoading(true); setError(""); setResult(""); setChars(0);
    try {
      const res = await fetch("http://localhost:5000/api/generate", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ category:activeCat?.label, promptType:ptype, tone, length, topic, lengthInstruction:activeLen?.rule }),
      });
      const data = await res.json();
      if (data.error) setError(data.error);
      else { setResult(data.result); setChars(data.result.length); }
    } catch { setError("Cannot connect to backend. Run 'node server.js' first."); }
    finally { setLoading(false); }
  };

  const copy = () => { navigator.clipboard.writeText(result).then(() => { setCopied(true); setTimeout(()=>setCopied(false),2000); }); };

  return (
    <>
      <style>{CSS}</style>
      <OrbCanvas />
      <Grid />

      <div className="page">
       
        <nav className="nav">
          <div className="nav-logo">
            <div className="logo-mark">✦</div>
            <span className="logo-text">PromptAI</span>
          </div>
          <div className="nav-pill">Free · Powered by Llama 3</div>
        </nav>

        <section className="hero">
          <div className="hero-eyebrow">
            <div className="pulse-ring" />
            <span>Next-Gen Prompt Generation</span>
          </div>
          <h1 className="hero-title">
            Generate<br/>
            <span className="gradient-text">Without Limits</span>
          </h1>
          <p className="hero-sub">Craft perfectly structured AI prompts for any use case.<br/>Powerful. Instant. Completely free.</p>

          <div className="stats">
            <div className="stat"><span className="stat-num">6</span><span className="stat-lbl">Categories</span></div>
            <div className="stat-div"/>
            <div className="stat"><span className="stat-num">100%</span><span className="stat-lbl">Free Forever</span></div>
            <div className="stat-div"/>
            <div className="stat"><span className="stat-num">AI</span><span className="stat-lbl">Powered</span></div>
          </div>
        </section>

        <div className="form-wrap">

          <aside className="cat-sidebar">
            <p className="sidebar-label">Category</p>
            {CATEGORIES.map(c => (
              <button key={c.id} className={`cat-card ${cat===c.id?"cat-active":""}`}
                onClick={()=>handleCat(c.id)}
                style={cat===c.id?{ borderColor:`${c.color}70`, boxShadow:`0 0 28px ${c.color}30, inset 0 1px 0 rgba(255,255,255,0.06)`, background:`${c.color}18` }:{}}
              >
                <span className="cat-card-icon">{c.icon}</span>
                <span className="cat-card-label">{c.label}</span>
                {cat===c.id && <div className="cat-active-bar" style={{background:c.color}}/>}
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
              <label className="field-label">Topic / Context</label>
              <div className="textarea-wrap">
                <textarea
                  className="ta"
                  placeholder={`Describe your ${activeCat?.label.toLowerCase()} topic in detail...`}
                  value={topic}
                  onChange={e=>setTopic(e.target.value)}
                  rows={4}
                />
                <div className="ta-count">{topic.length} chars</div>
              </div>
            </div>

            <button className="cta-btn" onClick={generate} disabled={loading}>
              <div className="cta-glow"/>
              <span className="cta-inner">
                {loading
                  ? <><div className="spin"/>Generating...</>
                  : <>✦ Generate Prompt</>}
              </span>
            </button>

            {error && <div className="err-box">⚠ {error}</div>}
          </div>
        </div>

        {result && (
          <div className="result-wrap">
            
            <div className="result-topline"/>
            <div className="result-card">
              <div className="result-header">
                <div className="result-badge">
                  <div className="live-dot"/>
                  Prompt Ready
                </div>
                <div className="result-meta">
                  {activeCat?.icon} {activeCat?.label} &nbsp;·&nbsp; {activeLen?.label} &nbsp;·&nbsp; {chars} chars
                </div>
              </div>
              <pre className="result-body">{result}</pre>
              <div className="result-actions">
                <button className={`btn-copy ${copied?"btn-copied":""}`} onClick={copy}>
                  {copied ? "✅ Copied!" : "📋 Copy Prompt"}
                </button>
                <button className="btn-regen" onClick={generate}>↻ Regenerate</button>
              </div>
            </div>
          </div>
        )}

        <footer className="footer">Built for your React internship · Free forever with Ollama + Llama 3</footer>
      </div>
    </>
  );
}


/*CSS*/
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

*, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
body { background:#05030f; }

.page {
  min-height:100vh;
  background: transparent;
  font-family:'Sora',sans-serif;
  color:#e2e8f0;
  position:relative; z-index:1;
  padding-bottom:80px;
}

/* NAV */
.nav {
  display:flex; align-items:center; justify-content:space-between;
  padding:22px 40px;
  border-bottom:1px solid rgba(139,92,246,0.12);
  backdrop-filter:blur(12px);
  background:rgba(5,3,15,0.6);
  position:sticky; top:0; z-index:100;
}
.nav-logo { display:flex; align-items:center; gap:10px; }
.logo-mark {
  width:34px; height:34px; border-radius:10px;
  background:linear-gradient(135deg,#7c3aed,#a855f7);
  display:flex; align-items:center; justify-content:center;
  font-size:1rem; color:#fff; box-shadow:0 0 16px rgba(124,58,237,0.5);
}
.logo-text { font-size:1.1rem; font-weight:800; letter-spacing:-0.02em; color:#fff; }
.nav-pill {
  background:rgba(139,92,246,0.12);
  border:1px solid rgba(139,92,246,0.28);
  border-radius:100px; padding:6px 16px;
  font-size:0.72rem; font-weight:600; color:#a78bfa;
  letter-spacing:0.04em;
}

/* HERO */
.hero {
  text-align:center;
  padding:72px 24px 56px;
  animation: fadeUp 0.8s ease both;
}
.hero-eyebrow {
  display:inline-flex; align-items:center; gap:10px;
  background:rgba(124,58,237,0.1);
  border:1px solid rgba(124,58,237,0.3);
  border-radius:100px; padding:8px 20px;
  font-size:0.75rem; font-weight:600; color:#c4b5fd;
  letter-spacing:0.08em; text-transform:uppercase;
  margin-bottom:28px;
}
.pulse-ring {
  width:8px; height:8px; border-radius:50%;
  background:#a855f7;
  box-shadow:0 0 0 0 rgba(168,85,247,0.5);
  animation:pulseAnim 2s ease infinite;
}
@keyframes pulseAnim {
  0%  { box-shadow:0 0 0 0 rgba(168,85,247,0.5); }
  70% { box-shadow:0 0 0 10px rgba(168,85,247,0); }
  100%{ box-shadow:0 0 0 0 rgba(168,85,247,0); }
}
.hero-title {
  font-size:clamp(3rem,8vw,5.5rem);
  font-weight:800; line-height:1.0;
  letter-spacing:-0.04em; color:#fff;
  margin-bottom:20px;
}
.gradient-text {
  background:linear-gradient(135deg,#a855f7 0%,#7c3aed 30%,#6366f1 60%,#ec4899 100%);
  background-size:200% auto;
  -webkit-background-clip:text; -webkit-text-fill-color:transparent;
  animation:gradShift 4s linear infinite;
}
@keyframes gradShift {
  0%  { background-position:0% center; }
  100%{ background-position:200% center; }
}
.hero-sub {
  font-size:1.05rem; color:#64748b; line-height:1.7;
  max-width:480px; margin:0 auto 36px;
  font-weight:300;
}
.stats {
  display:inline-flex; align-items:center; gap:24px;
  background:rgba(255,255,255,0.03);
  border:1px solid rgba(255,255,255,0.07);
  border-radius:100px; padding:14px 32px;
  backdrop-filter:blur(10px);
}
.stat { display:flex; flex-direction:column; align-items:center; gap:2px; }
.stat-num { font-size:1.1rem; font-weight:800; color:#fff; }
.stat-lbl { font-size:0.65rem; color:#475569; font-weight:500; text-transform:uppercase; letter-spacing:0.08em; }
.stat-div { width:1px; height:32px; background:rgba(255,255,255,0.08); }

/* FORM WRAP */
.form-wrap {
  display:flex; gap:20px; align-items:flex-start;
  max-width:1000px; margin:0 auto;
  padding:0 24px;
  animation: fadeUp 0.9s 0.2s ease both;
}

/* SIDEBAR */
.cat-sidebar {
  width:180px; flex-shrink:0;
  display:flex; flex-direction:column; gap:8px;
}
.sidebar-label {
  font-size:0.65rem; font-weight:700;
  text-transform:uppercase; letter-spacing:0.12em;
  color:#334155; margin-bottom:4px;
}
.cat-card {
  display:flex; align-items:center; gap:10px;
  background:rgba(255,255,255,0.02);
  border:1px solid rgba(255,255,255,0.06);
  border-radius:12px; padding:12px 14px;
  cursor:pointer; font-family:'Sora',sans-serif;
  font-size:0.78rem; font-weight:600; color:#475569;
  transition:all 0.22s cubic-bezier(0.34,1.56,0.64,1);
  position:relative; overflow:hidden;
  text-align:left;
}
.cat-card:hover { transform:translateX(4px) scale(1.02); color:#94a3b8; border-color:rgba(139,92,246,0.2); }
.cat-active { color:#e2e8f0; transform:translateX(4px); }
.cat-card-icon { font-size:1.2rem; transition:transform 0.3s cubic-bezier(0.34,1.56,0.64,1); }
.cat-active .cat-card-icon { transform:scale(1.2) rotate(-8deg); }
.cat-card-label { flex:1; }
.cat-active-bar {
  position:absolute; left:0; top:20%; bottom:20%;
  width:3px; border-radius:0 3px 3px 0;
}

/* FORM PANEL */
.form-panel {
  flex:1;
  background:rgba(255,255,255,0.025);
  border:1px solid rgba(255,255,255,0.07);
  border-radius:24px; padding:32px;
  backdrop-filter:blur(20px);
  box-shadow:0 0 0 1px rgba(139,92,246,0.05), 0 40px 80px rgba(0,0,0,0.4);
}
.field { margin-bottom:26px; }
.field-label {
  display:block; font-size:0.68rem; font-weight:700;
  text-transform:uppercase; letter-spacing:0.12em;
  color:#334155; margin-bottom:10px;
  display:flex; align-items:center; gap:8px;
}
.field-label::after {
  content:''; flex:1; height:1px;
  background:linear-gradient(to right, rgba(51,65,85,0.5), transparent);
}

/* SELECT */
.sel-wrap { position:relative; }
.sel {
  width:100%;
  background:rgba(255,255,255,0.04);
  border:1px solid rgba(255,255,255,0.09);
  border-radius:12px; color:#e2e8f0;
  padding:13px 44px 13px 16px;
  font-family:'Sora',sans-serif; font-size:0.9rem; font-weight:500;
  outline:none; cursor:pointer; appearance:none;
  transition:all 0.2s;
}
.sel:focus { border-color:rgba(139,92,246,0.5); background:rgba(139,92,246,0.06); box-shadow:0 0 0 3px rgba(139,92,246,0.1); }
.sel option { background:#0f0921; }
.sel-icon { position:absolute; right:14px; top:50%; transform:translateY(-50%); color:#475569; pointer-events:none; font-style:normal; }

/* CHIPS */
.chips { display:flex; flex-wrap:wrap; gap:8px; }
.chip {
  background:rgba(255,255,255,0.03);
  border:1px solid rgba(255,255,255,0.08);
  border-radius:100px; padding:7px 16px;
  font-family:'Sora',sans-serif; font-size:0.78rem; font-weight:600; color:#475569;
  cursor:pointer; transition:all 0.18s;
}
.chip:hover { border-color:rgba(139,92,246,0.35); color:#a78bfa; background:rgba(139,92,246,0.07); transform:translateY(-2px); }
.chip-on {
  background:rgba(124,58,237,0.18);
  border-color:rgba(124,58,237,0.5); color:#c4b5fd;
  box-shadow:0 0 14px rgba(124,58,237,0.2);
}

/* LENGTH */
.len-row { display:flex; gap:10px; }
.len-card {
  flex:1;
  background:rgba(255,255,255,0.03);
  border:1px solid rgba(255,255,255,0.07);
  border-radius:14px; padding:13px 8px;
  font-family:'Sora',sans-serif; color:#475569;
  cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:4px;
  transition:all 0.2s;
}
.len-card:hover { border-color:rgba(139,92,246,0.3); color:#94a3b8; transform:translateY(-3px); }
.len-on { background:rgba(124,58,237,0.12); border-color:rgba(124,58,237,0.45); color:#c4b5fd; box-shadow:0 6px 24px rgba(124,58,237,0.15); }
.len-name { font-size:0.82rem; font-weight:800; }
.len-sub  { font-size:0.6rem; opacity:0.6; font-weight:400; }

/* TEXTAREA */
.textarea-wrap { position:relative; }
.ta {
  width:100%;
  background:rgba(255,255,255,0.03);
  border:1px solid rgba(255,255,255,0.08);
  border-radius:14px; color:#e2e8f0;
  padding:16px 18px 36px;
  font-family:'Sora',sans-serif; font-size:0.92rem;
  outline:none; resize:vertical; min-height:110px; line-height:1.7;
  transition:all 0.2s;
}
.ta:focus { border-color:rgba(124,58,237,0.5); background:rgba(124,58,237,0.05); box-shadow:0 0 0 3px rgba(124,58,237,0.1); }
.ta::placeholder { color:#1e293b; }
.ta-count { position:absolute; bottom:12px; right:14px; font-size:0.68rem; color:#334155; font-weight:500; pointer-events:none; }

/* CTA BUTTON */
.cta-btn {
  width:100%; padding:18px;
  border:none; border-radius:16px;
  font-family:'Sora',sans-serif; font-size:1rem; font-weight:800;
  color:#fff; cursor:pointer; position:relative; overflow:hidden;
  background:linear-gradient(135deg,#7c3aed 0%,#a855f7 50%,#6366f1 100%);
  background-size:200% auto;
  transition:all 0.3s;
  letter-spacing:0.02em;
}
.cta-glow {
  position:absolute; inset:-2px;
  background:linear-gradient(135deg,#9f7aea,#c084fc,#818cf8);
  border-radius:inherit; opacity:0;
  transition:opacity 0.3s; z-index:0;
  filter:blur(8px);
}
.cta-btn:hover:not(:disabled) .cta-glow { opacity:0.5; }
.cta-btn:hover:not(:disabled) { transform:translateY(-3px); box-shadow:0 16px 50px rgba(124,58,237,0.45); background-position:right center; }
.cta-btn:active:not(:disabled) { transform:translateY(0); }
.cta-btn:disabled { opacity:0.5; cursor:not-allowed; }
.cta-inner { position:relative; z-index:1; display:flex; align-items:center; justify-content:center; gap:10px; }

@keyframes spin { to { transform:rotate(360deg); } }
.spin { width:18px; height:18px; border:2.5px solid rgba(255,255,255,0.3); border-top-color:#fff; border-radius:50%; animation:spin 0.7s linear infinite; }

/* ERROR */
.err-box { margin-top:14px; background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.22); border-radius:12px; padding:12px 16px; color:#fca5a5; font-size:0.85rem; }

/* RESULT */
.result-wrap {
  max-width:1000px; margin:32px auto 0;
  padding:0 24px;
  animation:fadeUp 0.5s ease both;
}
.result-topline {
  height:2px; border-radius:2px;
  background:linear-gradient(to right, transparent, #7c3aed, #a855f7, #6366f1, transparent);
  margin-bottom:0;
  box-shadow:0 0 20px rgba(124,58,237,0.5);
}
.result-card {
  background:rgba(255,255,255,0.025);
  border:1px solid rgba(139,92,246,0.2);
  border-top:none;
  border-radius:0 0 20px 20px;
  overflow:hidden;
  box-shadow:0 0 60px rgba(124,58,237,0.1);
}
.result-header {
  display:flex; align-items:center; justify-content:space-between;
  padding:14px 22px;
  background:rgba(124,58,237,0.08);
  border-bottom:1px solid rgba(124,58,237,0.12);
}
.result-badge {
  display:flex; align-items:center; gap:8px;
  font-size:0.7rem; font-weight:700;
  text-transform:uppercase; letter-spacing:0.1em; color:#a78bfa;
}
.live-dot {
  width:7px; height:7px; border-radius:50%;
  background:#a855f7; box-shadow:0 0 8px #a855f7;
  animation:livePulse 1.5s ease infinite;
}
@keyframes livePulse {
  0%,100% { transform:scale(1); opacity:1; }
  50%      { transform:scale(1.5); opacity:0.5; }
}
.result-meta { font-size:0.7rem; color:#334155; font-weight:600; }
.result-body {
  padding:24px;
  font-family:'JetBrains Mono',monospace;
  font-size:0.83rem; color:#cbd5e1;
  line-height:1.9; white-space:pre-wrap;
  border-bottom:1px solid rgba(255,255,255,0.05);
}
.result-actions { padding:14px 22px; display:flex; gap:10px; }
.btn-copy {
  background:rgba(124,58,237,0.12);
  border:1px solid rgba(124,58,237,0.3);
  border-radius:10px; padding:9px 22px;
  font-family:'Sora',sans-serif; font-size:0.8rem; font-weight:700;
  color:#a78bfa; cursor:pointer; transition:all 0.2s;
}
.btn-copy:hover { background:rgba(124,58,237,0.22); transform:translateY(-2px); }
.btn-copied { background:rgba(16,185,129,0.1)!important; border-color:rgba(16,185,129,0.3)!important; color:#34d399!important; }
.btn-regen {
  background:rgba(255,255,255,0.03);
  border:1px solid rgba(255,255,255,0.07);
  border-radius:10px; padding:9px 22px;
  font-family:'Sora',sans-serif; font-size:0.8rem; font-weight:700;
  color:#475569; cursor:pointer; transition:all 0.2s;
}
.btn-regen:hover { color:#94a3b8; border-color:rgba(255,255,255,0.15); transform:translateY(-2px); }

/* FOOTER */
.footer { text-align:center; margin-top:60px; font-size:0.72rem; color:#1e293b; }

/* ANIMATIONS */
@keyframes fadeUp {
  from { opacity:0; transform:translateY(30px); }
  to   { opacity:1; transform:translateY(0); }
}

@media(max-width:700px) {
  .form-wrap { flex-direction:column; }
  .cat-sidebar { width:100%; flex-direction:row; flex-wrap:wrap; }
  .cat-card { flex:1; min-width:calc(33% - 8px); flex-direction:column; gap:6px; text-align:center; justify-content:center; }
  .cat-active-bar { top:0; left:20%; right:20%; bottom:auto; height:2px; width:auto; }
  .len-row { flex-wrap:wrap; }
  .len-card { min-width:calc(50% - 5px); }
  .hero-title { font-size:2.8rem; }
  .stats { flex-wrap:wrap; border-radius:20px; }
  .nav { padding:16px 20px; }
}
`;
