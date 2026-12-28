import { z } from "zod";
import { changeUnit, convertDimensions } from "./units";

const dimension = z.number().positive().max(100000).nullable();
const quantity = z.number().int().positive().max(10000).nullable();
const material = z.string().trim().min(1).max(64).nullable();
const unit = z.enum(["inch","mm","cm","ft"]).nullable();
export const piece = z.strictObject({length:dimension,width:dimension,quantity});
const offcut = piece.extend({thicknessMm:dimension, material:material.optional(),unit:unit.optional()});
export const project = z.strictObject({
  material, thicknessMm:dimension, unit,
  requiredPieces:z.array(piece).max(40),
  availableOffcuts:z.array(offcut).max(40)
});
export type Project = z.infer<typeof project>;
export const empty:Project = {material:null,thicknessMm:null,unit:null,requiredPieces:[],availableOffcuts:[]};
export const request = z.strictObject({text:z.string().trim().min(1).max(3000),previous:project.optional(),followUp:z.boolean().optional()});
export type Input = z.infer<typeof request>;
// A thickness-only correction to existing stock must never resize the order.
export function applyEdit(input:Input,raw:unknown){
  const previous=input.previous??empty;
  const next=merge(previous,raw);
  const stock=/\b(old|offcuts?|scrap|leftover|purana|purane|bacha|bache)\b|पुरान|बचा/i;
  const sizes=[...input.text.matchAll(/(\d+(?:\.\d+)?)\s*(?:mm\b|मिमी)/gi)];
  if(previous.availableOffcuts.length===1 && stock.test(input.text) && sizes.length &&
    !/\b(by|pieces?|required|new|naya|naye)\b|[×x]|टुकड़|नया/i.test(input.text) &&
    /\b(nahi|nahin|actually|instead|correction|galti|wrong)\b|नहीं/i.test(input.text)){
    const thicknessMm=next.availableOffcuts[0]?.thicknessMm;
    if(!thicknessMm || !sizes.some(match=>Number(match[1])===thicknessMm))
      throw new Error("Unconfirmed thickness");
    return merge(previous,{availableOffcuts:[{index:0,thicknessMm}]});
  }
  return next;
}
export const patch = z.strictObject({
  material:material.optional(), thicknessMm:dimension.optional(),unit:unit.optional(),
  requiredPieces:z.array(piece.partial().extend({index:z.int().nonnegative()})).max(40).optional(),
  availableOffcuts:z.array(offcut.partial().extend({index:z.int().nonnegative()})).max(40).optional()
}).refine(v=>Object.keys(v).length>0);
export function merge(previous:Project, raw:unknown){
  const {requiredPieces,availableOffcuts,...fields}=patch.parse(raw);
  // Convert existing values before applying edits expressed in the new unit.
  const result=structuredClone(fields.unit ? changeUnit(previous,fields.unit) : previous);
  Object.assign(result,fields);
  for(const [key,changes] of [["requiredPieces",requiredPieces],["availableOffcuts",availableOffcuts]] as const){
    for(const {index,...values} of changes??[]){
      const rows=result[key];
      if(index>rows.length) throw new Error("Unknown row");
      if(index===rows.length) rows.push({length:null,width:null,quantity:null,thicknessMm:null});
      if(key==="availableOffcuts" && "unit" in values && values.unit){
        const offcut=result.availableOffcuts[index];
        const from=offcut.unit===undefined?result.unit:offcut.unit;
        const to=unit.parse(values.unit);
        if(to) rows[index]=convertDimensions(offcut,from,to);
      }
      Object.assign(rows[index],values);
      if(key==="requiredPieces") Reflect.deleteProperty(rows[index],"thicknessMm");
    }
  }
  return project.parse(result);
}
export function compatibility(p:Project,o:Project["availableOffcuts"][number]){
  if(o.material && p.material && o.material.toLowerCase()!==p.material.toLowerCase()) return "Different material";
  if(o.thicknessMm && p.thicknessMm && o.thicknessMm!==p.thicknessMm) return o.thicknessMm+" mm vs required "+p.thicknessMm+" mm";
  if(!p.material||!p.thicknessMm||!o.thicknessMm||o.material===null)return "Check material";
  return "Compatible";
}
export const decisions=z.enum(["complete","missing","ambiguous","correction","incompatible"]);
export type Decision=z.infer<typeof decisions>;
export function review(p:Project,decision:Decision){
  const questions:string[]=[];
  if(!p.requiredPieces.length) questions.push("What pieces do you need?");
  if(!p.material) questions.push("Which material do you need?");
  if(!p.unit) questions.push("Which unit are the dimensions in?");
  if(!p.thicknessMm) questions.push("What thickness in mm?");
  for(const [kind,rows] of [["Piece",p.requiredPieces],["Offcut",p.availableOffcuts]] as const){
    rows.forEach((row,i)=>{
      const missing=Object.entries(row).filter(([,v])=>v===null).map(([k])=>k);
      if(missing.length) questions.push(kind+" "+(i+1)+" needs "+missing.join(", ")+".");
    });
  }
  if(decision==="ambiguous")questions.push("Please clarify which piece and size you mean.");
  if(decision==="missing"&&!questions.length)questions.push("Please confirm all sizes and counts.");
  if(decision==="incompatible")questions.push("Please confirm the offcut material and thickness.");
  return {requiresClarification:questions.length>0,clarificationQuestions:questions};
}
