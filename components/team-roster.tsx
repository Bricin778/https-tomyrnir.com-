'use client';
import {ChevronDown,Users} from 'lucide-react';
export default function TeamRoster({name,players,reserves,logo,className=''}:{name:string,players?:string[],reserves?:string[],logo?:string,className?:string}){return players?.length?<details className={'team-roster '+className}><summary aria-label={'Состав команды '+name}><strong>{logo&&<img className="team-roster-logo" src={logo} alt="" width={28} height={28}/>} {name}</strong><ChevronDown size={15}/></summary><div className="roster-list"><span><Users size={13}/>Состав команды</span><ol>{players.map((nick,i)=><li key={i}>{nick}</li>)}</ol>{!!reserves?.length&&<><span className="roster-reserve-heading">Запасные</span><ol>{reserves.map((nick,i)=><li key={i}>{nick}</li>)}</ol></>}</div></details>:<strong className={'team-roster-name '+className}>{logo&&<img className="team-roster-logo" src={logo} alt="" width={28} height={28}/>} {name}</strong>}


