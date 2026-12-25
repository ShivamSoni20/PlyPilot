import type {Project} from "@/lib/measurements";

export function Drawing({data}:{data:Project}){
 const rows=data.requiredPieces.filter(r=>r.length&&r.width);
 return <section className="drawing">
 <div className="flex items-center justify-between"><h2>Piece preview</h2><small>Unoptimized</small></div>
 {rows.length?<div className="parts">{rows.map((row,i)=>{
  const l=row.length!,w=row.width!,scale=Math.min(220/l,126/w);
  return <figure key={i}><svg viewBox="0 0 260 160" aria-label={l+" by "+w}><rect x={130-l*scale/2} y={80-w*scale/2} width={l*scale} height={w*scale} stroke="#f6daab" fill="#dab178" /></svg>
  <figcaption>{l} × {w} {data.unit} · Qty {row.quantity??"?"}</figcaption></figure>
 })}</div>:<>
 <svg className="board" viewBox="0 0 440 300" role="img" aria-label="Illustration of three layered plywood sheets">
 <defs>
 <pattern id="wood" width="270" height="80" patternUnits="userSpaceOnUse">
 <rect width="270" height="80" fill="#eaba81"/>
 {Array.from({length:17},(_,i)=><path key={i} d={`M0 ${i*5} q45 ${i%3*7-8} 98 0 t95 0 T270 ${i*5}`} fill="none" stroke="#a56835" opacity=".39" strokeWidth=".9"/>)}
 <ellipse cx="86" cy="38" rx="29" ry="5" stroke="#ad7039" fill="none"/><ellipse cx="86" cy="38" rx="16" ry="2" fill="#bb8652"/>
 </pattern>
 <g id="ply">
 <path d="M45 122L179 199 395 109V121L179 212 45 134Z" fill="#af6e40" stroke="#3b3020"/>
 <path d="M45 125L179 202 395 112M45 130L179 207 395 117" fill="none" stroke="#ffdf9f" strokeWidth="2"/>
 <path d="M179 199V212" stroke="#674526"/>
 <rect width="216" height="134" transform="matrix(1 -.417 1 .575 45 122)" fill="url(#wood)" stroke="#ffdba3" strokeWidth="1.6"/>
 </g>
 </defs>
 <g stroke="#afc3b7" strokeWidth="1" fill="none">
 <path d="M45 136V85M261 43V5M40 99L267 4M41 96l8 6M256 5l9 7M179 209V290M395 118V202M173 282L401 187M175 274l8 9M391 184l8 9" strokeDasharray="4 3"/>
 <path d="M40 101L266 7M173 282L401 187"/>
 </g>
 <use href="#ply" y="48"/><use href="#ply" y="24"/><use href="#ply"/>
 <g fill="#ffb667"><circle cx="45" cy="122" r="4"/><circle cx="395" cy="109" r="4"/><circle cx="179" cy="199" r="4"/></g>
 </svg>
 <p>Your pieces will appear here after extraction.</p></>}
 </section>
}
