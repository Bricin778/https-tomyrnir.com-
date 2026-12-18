'use client';
import{Menu,ChevronDown}from'lucide-react';
const links=[['bracket','Сетка'],['schedule','График'],['rules','Правила'],['rewards','Награды'],['history','История матчей'],['help','Помощь']];
export default function SiteNavigation({active}:{active:string}){return <nav className="site-nav" aria-label="Разделы турнира"><div className="site-nav-wide">{links.map(([key,label])=><a key={key} href={key==='bracket'?'/?bracket=1':'/?section='+key} aria-current={active===key?'page':undefined}>{label}</a>)}</div><details className="site-nav-mobile"><summary aria-label="Разделы турнира"><Menu size={18}/><span>Разделы</span><ChevronDown size={13}/></summary><div>{links.map(([key,label])=><a key={key} href={key==='bracket'?'/?bracket=1':'/?section='+key} aria-current={active===key?'page':undefined}>{label}</a>)}</div></details></nav>}


