import {handle,Failure} from "@/lib/http";
import {transcribe} from "@/lib/sarvam/transcription";
export async function POST(req:Request){
 return handle(async()=>{
   const size=Number(req.headers.get("content-length"));
   if(!size||size>5*1024*1024+4096)throw new Failure(413,"Use a clip up to 5 MB.");
   const data=await req.formData().catch(()=>null);
   const file=data?.get("file");
   const language=data?.get("language");
   if(!(file instanceof File)||!/^audio\/(webm|wav|x-wav|mpeg|mp3|mp4|ogg|flac|x-m4a)(;|$)/.test(file.type)||typeof language!=="string"||!["mixed","hi","en"].includes(language))
     throw new Failure(400,"Select a supported audio file and language.");
   return transcribe(file,language);
 });
}
