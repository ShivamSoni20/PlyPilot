import {describe,it,expect} from "vitest";
import {applyEdit,project,merge,compatibility,review,empty,request,patch} from "../src/lib/measurements";
import {handle,body} from "../src/lib/http";
import {validAudio,wav} from "../src/lib/audio";

const first=merge(empty,{material:"plywood",thicknessMm:18,unit:"inch",requiredPieces:[
 {index:0,length:45,width:22,quantity:4},{index:1,length:22,width:22,quantity:2}
],availableOffcuts:[{index:0,length:48,width:24,quantity:1,thicknessMm:18}]});
describe("requirements",()=>{
 it("protects the order when extraction repeats the corrected offcut thickness at the root",()=>{
   const input={previous:first,text:"Arre purana wala 18 mm nahi, 12 mm ka hai."};
   const result=applyEdit(input,{thicknessMm:12,availableOffcuts:[{index:0,thicknessMm:12}]});
   expect(result.thicknessMm).toBe(18);
   expect(result.requiredPieces).toEqual(first.requiredPieces);
   expect(compatibility(result,result.availableOffcuts[0])).toContain("12 mm");
 });
 it("accepts complete lists",()=>{
  expect(project.parse(first)).toEqual(first);
  expect(review(first,"complete").requiresClarification).toBe(false);
  expect(compatibility(first,first.availableOffcuts[0])).toBe("Compatible");
 });
 it.each([{length:-1},{width:0},{quantity:-1},{quantity:0},{quantity:2.2},{length:"big"},{width:Infinity},{quantity:10001}])("rejects %j",fields=>{
   expect(()=>merge(first,{requiredPieces:[{index:0,...fields}]})).toThrow();
 });
 it("keeps unknown dimensions and asks for units even on a complete decision",()=>{
   const data=merge(empty,{requiredPieces:[{index:0,length:5}]});
   expect(data.requiredPieces[0]).toEqual({length:5,width:null,quantity:null});
   expect(review(data,"complete").clarificationQuestions.join(" ")).toMatch(/unit.*width/);
 });
 it("only changes the offcut after a thickness correction",()=>{
   const result=merge(first,{availableOffcuts:[{index:0,thicknessMm:12}]});
   expect(result).toEqual({...first,availableOffcuts:[{...first.availableOffcuts[0],thicknessMm:12}]});
   expect(compatibility(result,result.availableOffcuts[0])).toContain("12 mm");
   expect(first.availableOffcuts[0].thicknessMm).toBe(18);
 });
 it("checks material and ambiguous intent",()=>{
   expect(compatibility(first,{...first.availableOffcuts[0],material:"mdf"})).toBe("Different material");
   expect(review(first,"ambiguous").requiresClarification).toBe(true);
 });
 it("refuses invalid model data and row references",()=>{
   for(const v of [null,{}, {unit:"yard"},{requiredPieces:[{index:0,fake:1}]}])expect(patch.safeParse(v).success).toBe(false);
   expect(()=>merge(first,{availableOffcuts:[{index:9,length:12}]})).toThrow();
   expect(request.safeParse({text:" "}).success).toBe(false);
 });
});
describe("request handling",()=>{
 it.each([[new DOMException("private","TimeoutError"),504],[Object.assign(new Error("private"),{statusCode:429}),429],[new Error("private"),502]] as const)("maps provider errors",async(err,status)=>{
  const response=await handle(async()=>{throw err});
  expect(response.status).toBe(status);
  expect(await response.text()).not.toContain("private");
 });
 it("rejects malformed JSON",async()=>{
  const req=new Request("http://localhost",{method:"POST",headers:{"Content-Type":"application/json"},body:"{"});
  expect((await handle(()=>body(req))).status).toBe(400);
 });
 it("validates PCM type and duration",()=>{
  const buffer=new Uint8Array(wav(new Float32Array(480000)));
  expect(validAudio(buffer)).toBe(true);
  buffer[0]=0;
  expect(validAudio(buffer)).toBe(false);
  expect(validAudio(new Uint8Array(960046))).toBe(false);
 });
});
