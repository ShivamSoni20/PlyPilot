export const maxBytes=5*1024*1024;
export function wav(samples:Float32Array){
 const buffer=new ArrayBuffer(44+samples.length*2);
 const view=new DataView(buffer);
 function tag(i:number,s:string){Array.from(s).forEach((c,n)=>view.setUint8(i+n,c.charCodeAt(0)))}
 tag(0,"RIFF");tag(8,"WAVEfmt ");tag(36,"data");
 for(const [i,n] of [[4,buffer.byteLength-8],[16,16],[24,16000],[28,32000],[40,samples.length*2]])view.setUint32(i,n,true);
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,n,true);
 samples.forEach((s,i)=>view.setInt16(44+2*i,Math.max(-1,Math.min(1,s))*32767,true));
 return buffer;
}
export function validAudio(bytes:Uint8Array){
 if(bytes.length<=44||bytes.length>960044||bytes.length%2)return false;
 const header=new Uint8Array(wav(new Float32Array((bytes.length-44)/2)),0,44);
 return header.every((value,i)=>bytes[i]===value);
}
export async function convert(blob:Blob){
 if(blob.size>maxBytes)throw Error("Choose audio under 5 MB.");
 const context=new AudioContext({sampleRate:16000});
 try{
  const decoded=await context.decodeAudioData(await blob.arrayBuffer());
  if(decoded.duration>30)throw Error("Choose a clip under 30 seconds.");
  const samples=new Float32Array(decoded.length);
  for(let i=0;i<decoded.numberOfChannels;i++){
    const channel=decoded.getChannelData(i);
    for(let j=0;j<samples.length;j++)samples[j]+=channel[j]/decoded.numberOfChannels;
  }
  return new File([wav(samples)],"request.wav",{type:"audio/wav"});
 }finally{await context.close()}
}
