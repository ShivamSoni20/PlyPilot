import {validAudio} from "../audio";
import {z} from "zod";
import {client,options} from "./client";
import {Failure} from "../http";

export async function transcribe(file:File,language:string){
 if(!validAudio(new Uint8Array(await file.arrayBuffer())))throw new Failure(400,"Use a mono 16 kHz PCM WAV up to 30 seconds.");
 const response=await client().speechToText.transcribe({
   file,model:"saaras:v4",mode:language==="mixed"?"codemix":"transcribe",
   language_code:language==="en"?"en-IN":language==="hi"?"hi-IN":"unknown"
 },options);
 return z.object({transcript:z.string().trim().min(1).max(3000)}).parse(response);
}
