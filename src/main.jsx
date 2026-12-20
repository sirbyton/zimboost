import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { ArrowRight, Zap, ShieldCheck, Headphones, Menu, X, LogIn, LogOut, User, Wallet, Instagram, Youtube, Facebook, Music2, Send, Sparkles } from 'lucide-react';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const services = [
  {category:'TikTok',icon:Music2,color:'#fb7185',name:'TikTok Followers',price:3.00,min:100,unit:'1,000'},
  {category:'TikTok',icon:Music2,color:'#fb7185',name:'TikTok Views',price:1.07,min:50,unit:'1,000'},
  {category:'TikTok',icon:Music2,color:'#fb7185',name:'TikTok Likes',price:2.50,min:50,unit:'1,000'},
  {category:'TikTok',icon:Music2,color:'#fb7185',name:'TikTok Reposts',price:1.50,min:25,unit:'1,000'},
  {category:'TikTok',icon:Music2,color:'#fb7185',name:'TikTok Saves',price:1.03,min:25,unit:'1,000'},
  {category:'TikTok',icon:Music2,color:'#fb7185',name:'TikTok Shares',price:1.05,min:25,unit:'1,000'},
  {category:'Facebook',icon:Facebook,color:'#60a5fa',name:'Facebook Followers',price:3.20,min:100,unit:'1,000'},
  {category:'Facebook',icon:Facebook,color:'#60a5fa',name:'Facebook Likes',price:3.17,min:50,unit:'1,000'},
  {category:'Facebook',icon:Facebook,color:'#60a5fa',name:'Facebook Views',price:0.21,min:50,unit:'1,000'},
  {category:'Facebook',icon:Facebook,color:'#60a5fa',name:'Facebook Reactions',price:0.24,min:50,unit:'1,000'},
  {category:'Facebook',icon:Facebook,color:'#60a5fa',name:'Facebook Shares',price:1.40,min:25,unit:'1,000'},
  {category:'Instagram',icon:Instagram,color:'#f472b6',name:'Instagram Followers',price:3.20,min:100,unit:'1,000'},
  {category:'Instagram',icon:Instagram,color:'#f472b6',name:'Instagram Likes',price:1.30,min:50,unit:'1,000'},
  {category:'Instagram',icon:Instagram,color:'#f472b6',name:'Instagram Views',price:1.29,min:50,unit:'1,000'},
  {category:'Instagram',icon:Instagram,color:'#f472b6',name:'Instagram Comments',price:4.71,min:50,unit:'1,000'},
  {category:'Instagram',icon:Instagram,color:'#f472b6',name:'Instagram Shares',price:1.00,min:25,unit:'1,000'},
  {category:'YouTube',icon:Youtube,color:'#f87171',name:'YouTube Subscribers',price:15.00,min:100,unit:'1,000'},
  {category:'YouTube',icon:Youtube,color:'#f87171',name:'YouTube Likes',price:1.20,min:50,unit:'1,000'},
  {category:'YouTube',icon:Youtube,color:'#f87171',name:'YouTube Views',price:1.20,min:50,unit:'1,000'},
  {category:'YouTube',icon:Youtube,color:'#f87171',name:'YouTube Comments',price:4.30,min:50,unit:'1,000'},
  {category:'YouTube',icon:Youtube,color:'#f87171',name:'YouTube Shares',price:1.60,min:25,unit:'1,000'},
  {category:'Extras',icon:Send,color:'#a78bfa',name:'Telegram Members',price:0.50,min:100,unit:'1,000'},
  {category:'Extras',icon:Send,color:'#a78bfa',name:'Telegram Bot Starts',price:0.20,min:50,unit:'50'}
];

function Logo(){
  return <a className="brand" href="#" aria-label="ZimBoost home">
    <img src="/zimboost-logo.jpg" alt="ZimBoost.shop official logo"
      style={{width:156,height:52,objectFit:'contain',background:'#fff',borderRadius:7,padding:'3px'}}/>
  </a>;
}

function App(){
  const [user,setUser]=useState(null),[authOpen,setAuthOpen]=useState(false),[mobile,setMobile]=useState(false);
  const [authMode,setAuthMode]=useState('signin'),[email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [authMessage,setAuthMessage]=useState(''),[busy,setBusy]=useState(false);
  const [category,setCategory]=useState('All'),[query,setQuery]=useState('');
  // Keep the input as text while typing. Convert to a number only for calculations/validation.
  const [selected,setSelected]=useState(null),[quantity,setQuantity]=useState('100'),[link,setLink]=useState('');
  const [notice,setNotice]=useState('');

  useEffect(()=>{
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>setUser(data.session?.user??null));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));
    return ()=>subscription.unsubscribe();
  },[]);

  const categories=['All','TikTok','Instagram','Facebook','YouTube','Extras'];
  const filtered=useMemo(()=>services.filter(s=>(category==='All'||s.category===category)&&s.name.toLowerCase().includes(query.toLowerCase())),[category,query]);
  const quantityNumber=Number(quantity);
  const price=selected&&Number.isFinite(quantityNumber)
    ? (selected.name==='Telegram Bot Starts' ? (quantityNumber/50)*selected.price : (quantityNumber/1000)*selected.price)
    : 0;

  async function signIn(e){
    e.preventDefault();
    if(!supabase){setAuthMessage('Supabase is not configured. Check the Vercel environment variables.');return;}
    setBusy(true);setAuthMessage('');
    try{
      if(authMode==='signup'){
        const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin}});
        if(error)throw error;
        setAuthMessage('Account created. Check your email to confirm your address.');
      }else{
        const {error}=await supabase.auth.signInWithPassword({email,password});
        if(error)throw error;
        setAuthOpen(false);
      }
    }catch(err){setAuthMessage(err.message);}
    finally{setBusy(false);}
  }

  async function google(){
    if(!supabase){setAuthMessage('Supabase is not configured yet.');return;}
    const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin}});
    if(error)setAuthMessage(error.message);
  }

  async function logout(){await supabase?.auth.signOut();setUser(null);}

  function submitOrder(e){
    e.preventDefault();
    const q=Number(quantity);
    if(!Number.isInteger(q)||q<selected.min){
      setNotice(`Enter a whole number of at least ${selected.min}.`);
      return;
    }
    setNotice('Order submission is not enabled yet. Secure wallet and order processing must be installed and tested before customer orders can be accepted.');
  }

  return <div className="app">
    <header className="nav"><div className="navin">
      <Logo/>
      <nav className={mobile?'open':''}>
        <a href="#services" onClick={()=>setMobile(false)}>Services</a>
        <a href="#how" onClick={()=>setMobile(false)}>How it works</a>
        <a href="#support" onClick={()=>setMobile(false)}>Support</a>
      </nav>
      <div className="navactions">
        {user?<><span className="userchip"><User size={15}/>{user.email}</span><button className="btn ghost small" onClick={logout}><LogOut size={15}/> Sign out</button></>:<button className="btn ghost small" onClick={()=>{setAuthOpen(true);setAuthMessage('')}}><LogIn size={15}/> Sign in</button>}
        <button className="btn primary small" onClick={()=>document.getElementById('services').scrollIntoView({behavior:'smooth'})}>Get started <ArrowRight size={15}/></button>
      </div>
      <button className="menubtn" onClick={()=>setMobile(!mobile)} aria-label="Toggle menu">{mobile?<X/>:<Menu/>}</button>
    </div></header>

    <main>
      <section className="hero"><div className="glow one"></div><div className="glow two"></div><div className="hero-inner">
        <div className="pill"><Sparkles size={14}/> Your social growth starts here</div>
        <h1>Make your online<br/><span className="grad">presence bigger.</span></h1>
        <p className="lead">Simple social media services, clear pricing and a dashboard that keeps everything in one place.</p>
        <div className="hero-buttons"><a className="btn primary" href="#services">Explore services <ArrowRight size={17}/></a><button className="btn outline" onClick={()=>setAuthOpen(true)}>Create an account</button></div>
        <div className="hero-proof"><span><ShieldCheck size={16}/> Clear pricing</span><span><Zap size={16}/> Simple ordering</span><span><Headphones size={16}/> Local support</span></div>
      </div><div className="hero-card">
        <div className="mini-top"><span className="dot"></span><span> ZIMBOOST / OVERVIEW</span><span className="live">READY</span></div>
        <div className="mini-title">Your growth dashboard</div>
        <div className="mini-stats"><div><small>Services</small><b>23+</b></div><div><small>Starting from</small><b>$0.20</b></div></div>
        <div className="mini-chart"><div style={{height:'32%'}}/><div style={{height:'45%'}}/><div style={{height:'39%'}}/><div style={{height:'62%'}}/><div style={{height:'55%'}}/><div style={{height:'78%'}}/><div style={{height:'93%'}}/></div>
        <div className="mini-bottom"><span><span className="pulse"></span> Built for easy ordering</span><span>Zimbabwe 🇿🇼</span></div>
      </div></section>

      <section className="trust"><div><ShieldCheck/><b>Transparent pricing</b><span>Know the listed price before ordering.</span></div><div><Wallet/><b>Wallet dashboard</b><span>Track deposits and transactions.</span></div><div><Headphones/><b>Support when needed</b><span>Reach the ZimBoost support team.</span></div></section>

      <section id="services" className="section"><div className="section-head"><div><div className="eyebrow">OUR CATALOGUE</div><h2>Find your next <span className="grad">boost.</span></h2><p>Choose a platform and explore the available services.</p></div><div className="search"><span>⌕</span><input placeholder="Search services..." value={query} onChange={e=>setQuery(e.target.value)}/></div></div>
        <div className="tabs">{categories.map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        <div className="services">{filtered.map(s=>{const I=s.icon;return <article className="service" key={s.name}><div className="service-icon" style={{'--accent':s.color}}><I size={21}/></div><div className="service-info"><small>{s.category}</small><b>{s.name}</b><span>Minimum order: {s.min}</span></div><div className="service-price"><b>${s.price.toFixed(2)}</b><small>per {s.unit}</small><button onClick={()=>{setSelected(s);setQuantity(String(s.min));setLink('');setNotice('')}}>Order <ArrowRight size={14}/></button></div></article>})}</div>
        {filtered.length===0&&<div className="empty">No matching services found.</div>}
      </section>

      <section id="how" className="section how"><div className="eyebrow">SIMPLE BY DESIGN</div><h2>Three steps. <span className="grad">That's it.</span></h2><div className="steps">
        <div><span>01</span><h3>Create your account</h3><p>Sign up using email or Google when authentication is configured.</p></div>
        <div><span>02</span><h3>Choose a service</h3><p>Browse the catalogue and check the minimum quantity and price.</p></div>
        <div><span>03</span><h3>Track your activity</h3><p>Your dashboard will bring wallet activity and order updates together.</p></div>
      </div></section>

      <section id="support" className="support"><div><div className="eyebrow">NEED A HAND?</div><h2>We're here to <span className="grad">help.</span></h2><p>Contact the ZimBoost support team for questions about the platform.</p></div><div className="contact-cards">
        <a href="mailto:zimboosts@gmail.com"><span className="contact-icon"><Headphones/></span><small>EMAIL SUPPORT</small><b>zimboosts@gmail.com</b><span>Send us an email <ArrowRight size={14}/></span></a>
        <a href="https://wa.me/263786443311" target="_blank" rel="noreferrer"><span className="contact-icon whatsapp">◉</span><small>WHATSAPP SUPPORT</small><b>+263 786 443 311</b><span>Chat with support <ArrowRight size={14}/></span></a>
      </div></section>
    </main>

    <footer><Logo/><span>© {new Date().getFullYear()} ZimBoost. All rights reserved.</span><span>Social services, made simple.</span></footer>

    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>setSelected(null)}><X/></button><div className="eyebrow">ORDER PREVIEW</div><h2>{selected.name}</h2>
      <p className="muted">Review your details. Order submission will be enabled after secure wallet and order processing is deployed.</p>
      <form onSubmit={submitOrder}>
        <label>Profile or post URL<input required type="url" placeholder="https://..." value={link} onChange={e=>setLink(e.target.value)}/></label>
        <label>Quantity<input required type="number" min={selected.min} step="1" value={quantity} onChange={e=>setQuantity(e.target.value)} /></label>
        <div className="total"><span>Estimated total</span><b>${price.toFixed(2)}</b></div>
        <button className="btn primary full" type="submit">Continue <ArrowRight size={16}/></button>
        {notice&&<div className="notice">{notice}</div>}
      </form>
    </div></div>}

    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="modal authmodal" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>setAuthOpen(false)}><X/></button><div className="eyebrow">WELCOME TO ZIMBOOST</div><h2>{authMode==='signin'?'Welcome back.':'Create your account.'}</h2><p className="muted">Access your customer account.</p>
      <form onSubmit={signIn}>
        <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
        <button className="btn primary full" disabled={busy}>{busy?'Please wait...':authMode==='signin'?'Sign in':'Create account'}</button>
      </form>
      <button className="btn outline full google" onClick={google}>Continue with Google</button>
      <p className="switch">{authMode==='signin'?"New to ZimBoost?":"Already registered?"} <button onClick={()=>{setAuthMode(authMode==='signin'?'signup':'signin');setAuthMessage('')}}>{authMode==='signin'?'Create account':'Sign in'}</button></p>
      {authMessage&&<div className="notice">{authMessage}</div>}
    </div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
